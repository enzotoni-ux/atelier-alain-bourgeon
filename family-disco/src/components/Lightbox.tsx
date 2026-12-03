'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Media, VoteCategory } from '@/lib/types';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useApp } from './Providers';

type Props = {
  items: Media[]; index: number; onClose: () => void; onIndex: (i: number) => void;
  names?: Record<string, string>; eventTitles?: Record<string, string>; votes?: VoteCategory[];
};

/** Visionneuse accessible : Échap pour fermer, flèches pour naviguer, focus piégé. */
export function Lightbox({ items, index, onClose, onIndex, names = {}, eventTitles = {}, votes = [] }: Props) {
  const m = items[index];
  const { confetti } = useApp();
  const [fav, setFav] = useState(false); const [msg, setMsg] = useState(''); const box = useRef<HTMLDivElement>(null);
  const prev = useCallback(() => onIndex((index - 1 + items.length) % items.length), [index, items.length, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % items.length), [index, items.length, onIndex]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; opener?.focus?.(); };
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowLeft') prev(); else if (e.key === 'ArrowRight') next();
      else if (e.key === 'Tab' && box.current) { // piège à focus
        const f = box.current.querySelectorAll<HTMLElement>('button,a[href],select,video,[tabindex="0"]');
        if (!f.length) return; const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [onClose, prev, next]);

  useEffect(() => {
    setMsg(''); if (!m) return;
    supabaseBrowser().from('favorites').select('media_id').eq('media_id', m.id).maybeSingle().then(({ data }: { data: unknown }) => setFav(!!data));
  }, [m]);

  if (!m) return null;
  const sb = supabaseBrowser();
  async function toggleFav() {
    const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    if (fav) await sb.from('favorites').delete().eq('media_id', m.id).eq('profile_id', user.id);
    else await sb.from('favorites').insert({ media_id: m.id, profile_id: user.id });
    setFav(!fav);
  }
  async function vote(c: VoteCategory) {
    const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    const { error } = await sb.from('votes').upsert({ category_id: c.id, voter_id: user.id, media_id: m.id, person_id: null });
    setMsg(error ? 'Vote impossible (catégorie fermée ?).' : `Vote enregistré : « ${c.label} »`);
    if (!error) confetti(undefined, undefined, 60);
  }
  async function requestRemoval() {
    const note = window.prompt('Pourquoi souhaitez-vous le retrait de ce contenu ? (facultatif)');
    if (note === null) return;
    const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    const { error } = await sb.from('removal_requests').insert({ media_id: m.id, requested_by: user.id, note: note || null });
    setMsg(error ? 'Demande impossible, réessayez.' : 'Demande de retrait transmise à l’administrateur.');
  }

  return (
    <div className="lb" role="dialog" aria-modal="true" aria-label={m.title ?? 'Média'} ref={box} tabIndex={-1} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button className="btn small lb-close" onClick={onClose} aria-label="Fermer">Fermer ✕</button>
      {items.length > 1 && <><button className="lb-nav l" onClick={prev} aria-label="Précédent">‹</button><button className="lb-nav r" onClick={next} aria-label="Suivant">›</button></>}
      <figure className="lb-fig">
        {m.kind === 'video'
          ? <video key={m.id} src={m.url} poster={m.thumbUrl} controls playsInline preload="metadata" />
          : <img key={m.id} src={m.displayUrl} alt={m.title ?? m.caption ?? 'Photographie de soirée'} />}
        <figcaption>
          <strong>{m.title ?? ''}</strong>
          {m.costume_label && <div>Déguisement : {m.costume_label}</div>}
          {m.caption && <div className="muted">{m.caption}</div>}
          <div className="muted">
            {m.event_id && eventTitles[m.event_id] && <span>{eventTitles[m.event_id]} · </span>}
            {m.people?.length ? <span>{m.people.map((p) => names[p]).filter(Boolean).join(', ')}</span> : null}
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn small" aria-pressed={fav} onClick={toggleFav}>{fav ? '♥ Favori' : '♡ Ajouter aux favoris'}</button>
            {votes.filter((c) => c.is_open && c.target === 'media').map((c) => <button key={c.id} className="btn small gold" onClick={() => vote(c)}>Voter : {c.label}</button>)}
            <button className="btn small" onClick={requestRemoval}>Demander le retrait</button>
          </div>
          {msg && <p role="status" className="ok" style={{ margin: '8px 0 0' }}>{msg}</p>}
        </figcaption>
      </figure>
    </div>
  );
}
