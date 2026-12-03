'use client';
import { useState } from 'react';
import type { Media, VoteCategory } from '@/lib/types';
import { Lightbox } from './Lightbox';

/** Grille de miniatures chargées à la demande (lazy) ; l'original n'est chargé que dans la visionneuse. */
export function Gallery({ items, names, eventTitles, votes }: { items: Media[]; names?: Record<string, string>; eventTitles?: Record<string, string>; votes?: VoteCategory[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="thumbs">
        {items.map((m, i) => (
          <button key={m.id} className="thumb" onClick={() => setOpen(i)} aria-label={`Agrandir : ${m.title ?? m.caption ?? 'média'}`}>
            {m.thumbUrl ? <img src={m.thumbUrl} alt={m.title ?? m.caption ?? ''} loading="lazy" decoding="async" /> : null}
            {m.kind === 'video' && <span className="play" aria-hidden="true">▶</span>}
          </button>
        ))}
      </div>
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} names={names} eventTitles={eventTitles} votes={votes} />}
    </>
  );
}
