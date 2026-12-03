'use client';
import { useState } from 'react';
import type { Media } from '@/lib/types';
import { Lightbox } from './Lightbox';

export type CastCard = { id: string; name: string; nickname: string | null; costume: string | null; anecdote: string | null; portrait?: string; gallery: Media[]; events: string[] };

export function Casting({ cards, names, eventTitles }: { cards: CastCard[]; names: Record<string, string>; eventTitles: Record<string, string> }) {
  const [flipped, setFlipped] = useState<string | null>(null);
  const [lb, setLb] = useState<{ items: Media[]; i: number } | null>(null);
  return (
    <>
      <ul className="cast">
        {cards.map((c) => {
          const on = flipped === c.id;
          return (
            <li key={c.id} className={`flip${on ? ' on' : ''}`}>
              <div className="flip-inner">
                <div className="face front" aria-hidden={on}>
                  <button className="face-btn" onClick={() => setFlipped(c.id)} aria-label={`Retourner la carte de ${c.name}`} tabIndex={on ? -1 : 0}>
                    <span className="poster" style={c.portrait ? { backgroundImage: `url(${c.portrait})` } : undefined}>{!c.portrait && <b>{c.name.slice(0, 1)}</b>}</span>
                    <span className="poster-title"><small>FAMILY DISCO CLUB présente</small><strong>{c.name}</strong>{c.nickname && <em>« {c.nickname} »</em>}</span>
                  </button>
                </div>
                <div className="face back" aria-hidden={!on}>
                  <button className="btn small" onClick={() => setFlipped(null)} tabIndex={on ? 0 : -1}>↺ Retourner</button>
                  <h2>{c.name}</h2>
                  <dl>
                    <dt>Surnom</dt><dd>{c.nickname ?? <span className="muted">Non renseigné</span>}</dd>
                    <dt>Déguisement emblématique</dt><dd>{c.costume ?? <span className="muted">Non renseigné</span>}</dd>
                    <dt>Anecdote</dt><dd>{c.anecdote ?? <span className="muted">Non renseignée</span>}</dd>
                    <dt>Soirées</dt><dd>{c.events.length ? c.events.join(' · ') : <span className="muted">Aucune associée</span>}</dd>
                  </dl>
                  {c.gallery.length > 0 && (
                    <div className="mini">{c.gallery.map((m, i) => (
                      <button key={m.id} onClick={() => setLb({ items: c.gallery, i })} aria-label={`Agrandir : ${m.title ?? 'photographie'}`} tabIndex={on ? 0 : -1}>
                        {m.thumbUrl && <img src={m.thumbUrl} alt="" loading="lazy" decoding="async" />}
                      </button>))}</div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {lb && <Lightbox items={lb.items} index={lb.i} onIndex={(i) => setLb({ ...lb, i })} onClose={() => setLb(null)} names={names} eventTitles={eventTitles} />}
    </>
  );
}
