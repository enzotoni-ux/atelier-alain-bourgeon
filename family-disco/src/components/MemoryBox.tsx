'use client';
import { useState, type FormEvent } from 'react';
import type { Media } from '@/lib/types';
import { supabaseBrowser } from '@/lib/supabase/client';
import { uploadMedia } from '@/lib/upload';
import { useApp } from './Providers';

export type Mem = { id: string; kind: 'souvenir' | 'anecdote' | 'message'; body: string; author: string; date: string; media?: Media };
const KIND = { souvenir: 'Souvenir', anecdote: 'Anecdote', message: 'Message' };

export function MemoryBox({ memories, canPost, uid }: { memories: Mem[]; canPost: boolean; uid: string }) {
  const { confetti } = useApp();
  const [open, setOpen] = useState(false); const [pick, setPick] = useState<Mem | null>(null);
  const [kind, setKind] = useState<'souvenir' | 'anecdote' | 'message'>('souvenir'); const [body, setBody] = useState(''); const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'err'>('idle'); const [err, setErr] = useState('');

  function random() { if (!memories.length) return; setOpen(true); setPick(memories[Math.floor(Math.random() * memories.length)]); confetti(undefined, undefined, 30); }
  async function submit(e: FormEvent) {
    e.preventDefault(); setState('busy'); setErr('');
    try {
      const sb = supabaseBrowser(); let media_id: string | null = null;
      if (file) {
        const up = await uploadMedia(file, `u/${uid}/memory`);
        const { data, error } = await sb.from('media').insert({ ...up, source: 'memory', created_by: uid, title: null }).select('id').single();
        if (error) throw error; media_id = data.id;
      }
      const { error } = await sb.from('memories').insert({ kind, body, media_id, author_id: uid });
      if (error) throw error;
      setBody(''); setFile(null); setState('done'); confetti(undefined, undefined, 80);
      setTimeout(() => location.reload(), 900);
    } catch (x) { setErr((x as Error).message); setState('err'); }
  }
  return (
    <>
      <div className="box-scene">
        <div className={`gbox${open ? ' open' : ''}`}>
          <i className="gf bk" /><i className="gf lf" /><i className="gf rt" /><i className="gf bt" /><i className="gf fr" /><div className="gbox-glow" /><div className="gbox-hinge"><div className="gbox-lid" /></div>
        </div>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn gold" onClick={() => setOpen(!open)} aria-pressed={open}>{open ? 'Refermer la boîte' : 'Ouvrir la boîte'}</button>
          <button className="btn" onClick={random} disabled={!memories.length}>✨ Un souvenir au hasard</button>
        </div>
      </div>
      {pick && <article className="card memory pick" aria-live="polite"><div className="chip">{KIND[pick.kind]}</div>{pick.media?.thumbUrl && <img src={pick.media.displayUrl} alt="" />}<p>{pick.body}</p><small className="muted">{pick.author} · {new Date(pick.date).toLocaleDateString('fr-FR')}</small></article>}
      {open && (
        <div className="memories">
          {memories.map((m) => (
            <article key={m.id} className="card memory">
              <div className="chip">{KIND[m.kind]}</div>
              {m.media && (m.media.kind === 'video' ? <video src={m.media.url} poster={m.media.thumbUrl} controls preload="none" playsInline /> : <img src={m.media.displayUrl ?? m.media.thumbUrl} alt="" loading="lazy" decoding="async" />)}
              <p>{m.body}</p><small className="muted">{m.author} · {new Date(m.date).toLocaleDateString('fr-FR')}</small>
            </article>
          ))}
          {!memories.length && <p className="muted">La boîte est encore vide.</p>}
        </div>
      )}
      {canPost ? (
        <form className="card" onSubmit={submit} style={{ marginTop: 32, maxWidth: 640 }}>
          <h2>Déposer dans la boîte</h2>
          <div className="field"><label htmlFor="mk">Type</label><select id="mk" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="field"><label htmlFor="mb">Votre texte</label><textarea id="mb" required maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <div className="field"><label htmlFor="mf">Photo ou vidéo (facultatif)</label><input id="mf" type="file" accept="image/*,video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
          <p className="muted" style={{ fontSize: '.85rem' }}>Ne déposez que des contenus pour lesquels les personnes visibles sont d’accord.</p>
          {err && <p role="alert" className="error">{err}</p>}{state === 'done' && <p role="status" className="ok">Souvenir déposé.</p>}
          <button className="btn primary" disabled={state === 'busy'}>{state === 'busy' ? 'Dépôt…' : 'Déposer'}</button>
        </form>
      ) : <p className="muted" style={{ marginTop: 32 }}>Le dépôt est réservé aux membres autorisés par l’administrateur.</p>}
    </>
  );
}
