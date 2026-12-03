'use client';
import { useEffect, useRef, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { resizeImage, uploadMedia } from '@/lib/upload';
import { AdminTable } from './AdminTable';
import { MEDIA } from './configs';

type Ev = { id: string; title: string };

export function MediaAdmin() {
  const sb = supabaseBrowser();
  const [events, setEvents] = useState<Ev[]>([]); const [people, setPeople] = useState<Ev[]>([]);
  const [eventId, setEventId] = useState(''); const [log, setLog] = useState<{ n: string; s: string }[]>([]); const [busy, setBusy] = useState(false);
  const [nonce, setNonce] = useState(0); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { sb.from('events').select('id,title').order('event_date', { ascending: false }).then(({ data }: { data: Ev[] | null }) => setEvents(data ?? []));
    sb.from('people').select('id,first_name').then(({ data }: { data: { id: string; first_name: string }[] | null }) => setPeople((data ?? []).map((p) => ({ id: p.id, title: p.first_name })))); }, [sb]);

  async function upload(files: FileList | null) {
    if (!files?.length) return; setBusy(true); setLog([]);
    const { data: { user } } = await sb.auth.getUser();
    for (const f of Array.from(files)) {
      setLog((l) => [...l, { n: f.name, s: 'envoi…' }]);
      try {
        const up = await uploadMedia(f, `a/${eventId || 'divers'}`);
        const { error } = await sb.from('media').insert({ ...up, source: 'album', event_id: eventId || null, created_by: user!.id, title: f.name.replace(/\.[^.]+$/, '') });
        if (error) throw error;
        setLog((l) => l.map((x) => (x.n === f.name ? { n: f.name, s: '✓ ajouté' } : x)));
      } catch (e) { setLog((l) => l.map((x) => (x.n === f.name ? { n: f.name, s: `✗ ${(e as Error).message}` } : x))); }
    }
    setBusy(false); setNonce((n) => n + 1); if (input.current) input.current.value = '';
  }
  async function setThumb(id: string, file: File | undefined, reload: () => void) {
    if (!file) return;
    const path = `a/thumbs/${crypto.randomUUID()}-thumb.webp`;
    const { error } = await sb.storage.from('media').upload(path, await resizeImage(file, 480, 0.8), { contentType: 'image/webp' });
    if (!error) await sb.from('media').update({ thumb_path: path }).eq('id', id);
    reload();
  }
  async function useAs(id: string, eventIdOfMedia: string | null, v: string, reload: () => void) {
    if (v === 'cover' && eventIdOfMedia) await sb.from('events').update({ cover_media_id: id }).eq('id', eventIdOfMedia);
    else if (v.startsWith('p:')) await sb.from('people').update({ portrait_media_id: id }).eq('id', v.slice(2));
    reload();
  }
  return (
    <>
      <section className="card adm-sec">
        <h2>Importer des photos et vidéos</h2>
        <p className="muted">Sélection multiple possible. Les miniatures sont créées automatiquement. Limite par fichier : 50 Mo (plan gratuit Supabase).</p>
        <div className="field"><label htmlFor="ue">Soirée (facultatif)</label>
          <select id="ue" value={eventId} onChange={(e) => setEventId(e.target.value)}><option value="">— aucune —</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></div>
        <div className="field"><label htmlFor="uf">Fichiers</label><input ref={input} id="uf" type="file" multiple accept="image/*,video/*" disabled={busy} onChange={(e) => upload(e.target.files)} /></div>
        <ul aria-live="polite">{log.map((l) => <li key={l.n} className={l.s.startsWith('✗') ? 'error' : ''}>{l.n} — {l.s}</li>)}</ul>
        <p className="muted" style={{ fontSize: '.85rem' }}>Rappel : ne publiez que des contenus dont les personnes visibles sont d’accord ; cochez l’accord avant d’utiliser un contenu dans « Dossiers ».</p>
      </section>
      <AdminTable key={nonce} cfg={MEDIA} title="Médias" extra={(r, reload) => (<>
        <label className="btn small" style={{ margin: 0 }}>Miniature<input type="file" accept="image/*" hidden onChange={(e) => setThumb(r.id, e.target.files?.[0], reload)} /></label>
        <select aria-label="Utiliser ce média comme…" defaultValue="" onChange={(e) => { void useAs(r.id, r.event_id as string | null, e.target.value, reload); e.target.value = ''; }} style={{ width: 'auto', minHeight: 36, padding: '4px 8px' }}>
          <option value="">Utiliser comme…</option>{!!r.event_id && <option value="cover">Couverture de sa soirée</option>}{people.map((p) => <option key={p.id} value={`p:${p.id}`}>Portrait de {p.title}</option>)}</select>
      </>)} />
    </>
  );
}
