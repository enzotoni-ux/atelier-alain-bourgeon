'use client';
import { useState } from 'react';
import { DOSSIER_CATEGORIES, type Media } from '@/lib/types';
import { Lightbox } from './Lightbox';
import { useApp } from './Providers';

export function Dossiers({ items, names, eventTitles }: { items: Media[]; names: Record<string, string>; eventTitles: Record<string, string> }) {
  const { confetti } = useApp();
  const [cat, setCat] = useState<string>('');
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [lb, setLb] = useState<number | null>(null);
  const shown = items.filter((m) => !cat || m.dossier_category === cat);
  function openOne(m: Media) { setOpened(new Set(opened).add(m.id)); }
  function random() {
    const pool = shown.length ? shown : items; const m = pool[Math.floor(Math.random() * pool.length)];
    openOne(m); document.getElementById(`d-${m.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); confetti(undefined, undefined, 50);
  }
  return (
    <>
      <div className="row" style={{ marginBottom: 22 }} role="group" aria-label="Catégories">
        <button className="btn small" aria-pressed={!cat} onClick={() => setCat('')}>Tous</button>
        {Object.entries(DOSSIER_CATEGORIES).map(([k, l]) => <button key={k} className="btn small" aria-pressed={cat === k} onClick={() => setCat(k)}>{l} ({items.filter((m) => m.dossier_category === k).length})</button>)}
        <button className="btn gold small" onClick={random}>🎲 Ouvrir un dossier au hasard</button>
      </div>
      <div className="dossiers">
        {shown.map((m) => {
          const on = opened.has(m.id);
          return (
            <article key={m.id} id={`d-${m.id}`} className={`env${on ? ' on' : ''}`}>
              <button className="env-btn" onClick={() => (on ? setLb(items.indexOf(m)) : openOne(m))} aria-label={on ? `Agrandir le dossier : ${m.title ?? ''}` : `Ouvrir le dossier ${DOSSIER_CATEGORIES[m.dossier_category ?? ''] ?? ''}`}>
                <span className="env-photo">{m.thumbUrl && on ? <img src={m.thumbUrl} alt={m.title ?? m.caption ?? ''} loading="lazy" decoding="async" /> : null}</span>
                <span className="env-body"><span className="env-flap" /><span className="stamp">CONFIDENTIEL</span></span>
                <span className="env-lab"><small>{DOSSIER_CATEGORIES[m.dossier_category ?? '']}</small>{on && <strong>{m.title ?? m.caption}</strong>}</span>
              </button>
            </article>
          );
        })}
      </div>
      {lb !== null && <Lightbox items={items} index={lb} onIndex={setLb} onClose={() => setLb(null)} names={names} eventTitles={eventTitles} />}
    </>
  );
}
