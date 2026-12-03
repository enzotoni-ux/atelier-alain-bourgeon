'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

type Req = { id: string; note: string | null; status: string; created_at: string; media: { id: string; title: string | null; path: string; display_path: string | null; thumb_path: string | null; removed: boolean } | null; thumb?: string };

export function Removals() {
  const sb = supabaseBrowser(); const [rows, setRows] = useState<Req[]>([]); const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const { data } = await sb.from('removal_requests').select('id,note,status,created_at,media(id,title,path,display_path,thumb_path,removed)').order('created_at', { ascending: false });
    const list = ((data ?? []) as unknown as (Omit<Req, 'media'> & { media: Req['media'] | Req['media'][] })[]).map((r) => ({ ...r, media: Array.isArray(r.media) ? r.media[0] ?? null : r.media })) as Req[];
    for (const r of list) { const p = r.media?.thumb_path ?? r.media?.display_path; if (p) r.thumb = (await sb.storage.from('media').createSignedUrl(p, 3600)).data?.signedUrl; }
    setRows(list);
  }, [sb]);
  useEffect(() => { void load(); }, [load]);
  async function hide(r: Req) { if (!r.media) return; await sb.from('media').update({ removed: true }).eq('id', r.media.id); await sb.from('removal_requests').update({ status: 'done' }).eq('id', r.id); setMsg('Contenu retiré (masqué pour les membres).'); await load(); }
  async function reject(r: Req) { await sb.from('removal_requests').update({ status: 'rejected' }).eq('id', r.id); await load(); }
  async function purge(r: Req) {
    if (!r.media || !window.confirm(`Supprimer définitivement « ${r.media.title ?? 'ce média'} » et ses fichiers ? Irréversible.`)) return;
    await sb.storage.from('media').remove([...new Set([r.media.path, r.media.display_path, r.media.thumb_path].filter(Boolean) as string[])]);
    await sb.from('media').delete().eq('id', r.media.id); setMsg('Contenu supprimé définitivement.'); await load();
  }
  return (
    <section className="adm-sec"><h2>Demandes de retrait</h2>{msg && <p role="status" className="ok">{msg}</p>}
      <p className="muted">Une demande de retrait doit être traitée rapidement. « Retirer » masque le contenu sans le détruire ; « Supprimer » l’efface pour de bon.</p>
      {rows.map((r) => (
        <div key={r.id} className="card" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          {r.thumb && <img src={r.thumb} alt="" width={72} height={72} style={{ objectFit: 'cover', borderRadius: 8 }} />}
          <div style={{ flex: 1, minWidth: 200 }}><strong>{r.media?.title ?? '(média supprimé)'}</strong> <span className="chip">{r.status === 'open' ? 'À traiter' : r.status === 'done' ? 'Traitée' : 'Refusée'}</span>
            <div className="muted">{r.note || 'Aucune précision'} · {new Date(r.created_at).toLocaleDateString('fr-FR')}</div></div>
          {r.status === 'open' && r.media && <div className="row"><button className="btn small primary" onClick={() => hide(r)}>Retirer</button><button className="btn small" onClick={() => reject(r)}>Refuser</button><button className="btn small danger" onClick={() => purge(r)}>Supprimer définitivement</button></div>}
        </div>))}
      {!rows.length && <p className="muted">Aucune demande.</p>}
    </section>
  );
}
