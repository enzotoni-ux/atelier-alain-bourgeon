'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { toEmbed } from '@/lib/embed';

type Choice = { table: string; value: string; label: string; filter?: [string, string]; limit?: number };
export type Field = {
  key: string; label: string; help?: string; required?: boolean; list?: boolean;
  type: 'text' | 'textarea' | 'date' | 'datetime' | 'select' | 'checkbox' | 'number' | 'url' | 'lines' | 'index1' | 'multi';
  options?: [string, string][];                       // select statique
  choice?: Choice;                                    // select / multi alimenté par une autre table
  join?: { table: string; self: string; other: string }; // multi : table de jointure
  embed?: boolean;                                    // url : doit être YouTube/Spotify/Deezer
};
type Row = Record<string, unknown> & { id: string };
export type TableConfig = { table: string; singular: string; fields: Field[]; order?: [string, boolean]; canCreate?: boolean; canEdit?: boolean; defaults?: Record<string, unknown>; media?: boolean };

const toLocal = (iso: unknown) => { if (!iso) return ''; const d = new Date(String(iso)); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

export function AdminTable({ cfg, title, extra }: { cfg: TableConfig; title: string; extra?: (row: Row, reload: () => void) => React.ReactNode }) {
  const sb = supabaseBrowser();
  const [rows, setRows] = useState<Row[]>([]); const [choices, setChoices] = useState<Record<string, [string, string][]>>({});
  const [multi, setMulti] = useState<Record<string, Record<string, string[]>>>({});
  const [editing, setEditing] = useState<Row | 'new' | null>(null); const [msg, setMsg] = useState<{ ok: boolean; s: string } | null>(null); const [busy, setBusy] = useState(false);
  const canCreate = cfg.canCreate !== false; const canEdit = cfg.canEdit !== false;

  const load = useCallback(async () => {
    const [ok, asc] = cfg.order ?? ['created_at', false];
    const { data, error } = await sb.from(cfg.table).select('*').order(ok, { ascending: asc }).limit(1000);
    if (error) { setMsg({ ok: false, s: error.message }); return; }
    setRows((data ?? []) as Row[]);
    const ch: Record<string, [string, string][]> = {};
    for (const f of cfg.fields) if (f.choice) {
      let q = sb.from(f.choice.table).select(`${f.choice.value},${f.choice.label}`).limit(f.choice.limit ?? 500);
      if (f.choice.filter) q = q.eq(f.choice.filter[0], f.choice.filter[1]);
      const { data: d } = await q; ch[f.key] = ((d ?? []) as unknown as Record<string, string>[]).map((r) => [String(r[f.choice!.value]), String(r[f.choice!.label] ?? '(sans nom)')]);
    }
    setChoices(ch);
    const mm: Record<string, Record<string, string[]>> = {};
    for (const f of cfg.fields) if (f.type === 'multi' && f.join) {
      const { data: j } = await sb.from(f.join.table).select('*'); mm[f.key] = {};
      ((j ?? []) as Record<string, string>[]).forEach((r) => { (mm[f.key][r[f.join!.self]] ??= []).push(r[f.join!.other]); });
    }
    setMulti(mm);
  }, [cfg, sb]);
  useEffect(() => { void load(); }, [load]);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const fd = new FormData(e.currentTarget); const payload: Record<string, unknown> = { ...(editing === 'new' ? cfg.defaults : {}) };
    for (const f of cfg.fields) {
      if (f.type === 'multi') continue;
      const raw = fd.get(f.key);
      if (f.type === 'checkbox') payload[f.key] = raw === 'on';
      else if (f.type === 'number') payload[f.key] = raw === '' || raw === null ? null : Number(raw);
      else if (f.type === 'index1') payload[f.key] = Number(raw) - 1;
      else if (f.type === 'lines') payload[f.key] = String(raw ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'datetime') payload[f.key] = raw ? new Date(String(raw)).toISOString() : null;
      else payload[f.key] = raw === '' || raw === null ? null : String(raw);
      if (f.embed && payload[f.key] && !toEmbed(String(payload[f.key]))) { setMsg({ ok: false, s: 'Lien refusé : seuls YouTube, Spotify et Deezer sont autorisés.' }); setBusy(false); return; }
    }
    const isNew = editing === 'new';
    const res = isNew ? await sb.from(cfg.table).insert(payload).select('id').single() : await sb.from(cfg.table).update(payload).eq('id', (editing as Row).id).select('id').single();
    if (res.error) { setMsg({ ok: false, s: res.error.message }); setBusy(false); return; }
    const id = (res.data as { id: string }).id;
    for (const f of cfg.fields) if (f.type === 'multi' && f.join) { // synchronise la table de jointure
      const picked = fd.getAll(f.key).map(String);
      await sb.from(f.join.table).delete().eq(f.join.self, id);
      if (picked.length) await sb.from(f.join.table).insert(picked.map((o) => ({ [f.join!.self]: id, [f.join!.other]: o })));
    }
    setEditing(null); setBusy(false); setMsg({ ok: true, s: isNew ? `${cfg.singular} ajouté(e).` : 'Modifications enregistrées.' }); await load();
  }
  async function del(r: Row) {
    const name = String(r[cfg.fields[0].key] ?? r.id);
    if (!window.confirm(`Supprimer définitivement « ${name} » ? Cette action est irréversible.`)) return;
    if (cfg.media) { const paths = [r.path, r.display_path, r.thumb_path].filter(Boolean) as string[]; if (paths.length) await sb.storage.from('media').remove([...new Set(paths)]); }
    const { error } = await sb.from(cfg.table).delete().eq('id', r.id);
    setMsg(error ? { ok: false, s: error.message } : { ok: true, s: 'Supprimé.' }); await load();
  }
  const show = (f: Field, r: Row) => {
    const v = r[f.key];
    if (f.type === 'checkbox') return v ? '✓' : '—'; if (f.type === 'lines') return (v as string[] | null)?.join(' / ') ?? '';
    if (f.type === 'index1') return String(Number(v) + 1); if (f.type === 'datetime') return v ? new Date(String(v)).toLocaleString('fr-FR') : '';
    if (f.type === 'select') return (f.options ?? choices[f.key] ?? []).find(([k]) => k === v)?.[1] ?? '';
    if (f.type === 'multi') return (multi[f.key]?.[r.id] ?? []).map((o) => choices[f.key]?.find(([k]) => k === o)?.[1]).filter(Boolean).join(', ');
    return String(v ?? '').slice(0, 80);
  };
  const listFields = cfg.fields.filter((f) => f.list !== false).slice(0, 5);
  const cur = editing && editing !== 'new' ? editing : null;

  return (
    <section className="adm-sec" aria-labelledby={`h-${cfg.table}`}>
      <div className="row" style={{ justifyContent: 'space-between' }}><h2 id={`h-${cfg.table}`}>{title}</h2>
        {canCreate && !editing && <button className="btn primary small" onClick={() => setEditing('new')}>+ Ajouter</button>}</div>
      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'ok' : 'error'}>{msg.s}</p>}
      {editing && (
        <form className="card adm-form" onSubmit={save} key={cur?.id ?? 'new'}>
          <h3>{cur ? `Modifier ${cfg.singular}` : `Nouveau / nouvelle ${cfg.singular}`}</h3>
          {cfg.fields.map((f) => {
            const id = `f-${cfg.table}-${f.key}`; const v = cur?.[f.key]; const opts = f.options ?? choices[f.key] ?? [];
            return (
              <div className={f.type === 'checkbox' ? 'field check' : 'field'} key={f.key}>
                {f.type === 'checkbox' ? <><input id={id} name={f.key} type="checkbox" defaultChecked={cur ? !!v : !!cfg.defaults?.[f.key]} /><label htmlFor={id}>{f.label}</label></> : <label htmlFor={id}>{f.label}{f.required ? ' *' : ''}</label>}
                {f.type === 'textarea' && <textarea id={id} name={f.key} required={f.required} defaultValue={String(v ?? '')} />}
                {f.type === 'lines' && <textarea id={id} name={f.key} required={f.required} defaultValue={((v as string[] | undefined) ?? []).join('\n')} />}
                {f.type === 'select' && <select id={id} name={f.key} required={f.required} defaultValue={String(v ?? '')}><option value="">—</option>{opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}
                {f.type === 'multi' && <div className="multi" id={id} role="group" aria-label={f.label}>{opts.map(([k, l]) => (
                  <label key={k} className="check"><input type="checkbox" name={f.key} value={k} defaultChecked={cur ? (multi[f.key]?.[cur.id] ?? []).includes(k) : false} />{l}</label>))}{!opts.length && <span className="muted">Rien à associer pour l’instant.</span>}</div>}
                {['text', 'url', 'number', 'date'].includes(f.type) && <input id={id} name={f.key} type={f.type === 'text' ? 'text' : f.type} required={f.required} defaultValue={String(v ?? '')} />}
                {f.type === 'index1' && <input id={id} name={f.key} type="number" min={1} required defaultValue={cur ? Number(v) + 1 : 1} />}
                {f.type === 'datetime' && <input id={id} name={f.key} type="datetime-local" required={f.required} defaultValue={toLocal(v)} />}
                {f.help && <small className="muted">{f.help}</small>}
              </div>);
          })}
          <div className="row"><button className="btn primary" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button><button type="button" className="btn" onClick={() => setEditing(null)}>Annuler</button></div>
        </form>)}
      <div className="adm-wrap"><table className="adm">
        <thead><tr>{listFields.map((f) => <th key={f.key} scope="col">{f.label}</th>)}<th scope="col">Actions</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}>{listFields.map((f) => <td key={f.key}>{show(f, r)}</td>)}
            <td><div className="row" style={{ gap: 6 }}>{canEdit && <button className="btn small" onClick={() => { setEditing(r); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Modifier</button>}
              {extra?.(r, load)}<button className="btn small danger" onClick={() => del(r)}>Supprimer</button></div></td></tr>))}
          {!rows.length && <tr><td colSpan={listFields.length + 1} className="muted">Rien pour l’instant.</td></tr>}</tbody></table></div>
    </section>
  );
}
