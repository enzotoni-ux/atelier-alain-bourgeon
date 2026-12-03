'use client';
import { useEffect, useRef, useState } from 'react';
import type { Media, VoteCategory } from '@/lib/types';
import { supabaseBrowser } from '@/lib/supabase/client';
import { Lightbox } from './Lightbox';

type Mode = 'bento' | 'coverflow' | 'tunnel' | 'fullscreen' | 'polaroid';
const MODES: [Mode, string][] = [['bento', 'Bento'], ['coverflow', 'Coverflow 3D'], ['tunnel', 'Tunnel'], ['fullscreen', 'Plein écran'], ['polaroid', 'Polaroids']];
type Result = { media_id: string | null; person_id: string | null; votes: number };

export function Museum({ items, names, eventTitles, categories }: { items: Media[]; names: Record<string, string>; eventTitles: Record<string, string>; categories: VoteCategory[] }) {
  const [mode, setMode] = useState<Mode>('bento');
  const [open, setOpen] = useState<number | null>(null);
  const [cur, setCur] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const [results, setResults] = useState<Record<string, Result[]>>({});

  useEffect(() => {
    const sb = supabaseBrowser();
    categories.forEach(async (c) => {
      const { data } = await sb.rpc('vote_results', { cat: c.id });
      setResults((r) => ({ ...r, [c.id]: (data ?? []) as Result[] }));
    });
  }, [categories]);

  useEffect(() => { // clavier pour coverflow / tunnel / plein écran
    if (open !== null || !['coverflow', 'tunnel', 'fullscreen'].includes(mode)) return;
    const k = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setCur((c) => Math.min(items.length - 1, c + 1));
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setCur((c) => Math.max(0, c - 1));
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [mode, open, items.length]);

  const touch = useRef(0);
  const swipe = { onTouchStart: (e: React.TouchEvent) => { touch.current = e.touches[0].clientX; },
    onTouchEnd: (e: React.TouchEvent) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 40) setCur((c) => Math.max(0, Math.min(items.length - 1, c + (d < 0 ? 1 : -1)))); } };
  const label = (m: Media) => m.costume_label ?? m.title ?? '';
  const img = (m: Media, big = false) => <img src={big ? m.displayUrl : m.thumbUrl} alt={label(m) || 'Déguisement'} loading="lazy" decoding="async" />;
  const byId = new Map(items.map((m) => [m.id, m]));

  function fullscreen() { void stage.current?.requestFullscreen?.(); }

  return (
    <>
      <div className="row" role="group" aria-label="Mode de visualisation" style={{ marginBottom: 22 }}>
        {MODES.map(([k, l]) => <button key={k} className="btn small" aria-pressed={mode === k} onClick={() => setMode(k)}>{l}</button>)}
      </div>

      {mode === 'bento' && (
        <div className="bento">{items.map((m, i) => (
          <button key={m.id} className={`bento-i b${i % 7}`} onClick={() => setOpen(i)} aria-label={`Agrandir : ${label(m)}`}>{img(m)}<span>{label(m)}</span></button>
        ))}</div>
      )}

      {mode === 'polaroid' && (
        <div className="polas">{items.map((m, i) => (
          <button key={m.id} className="pola" style={{ ['--r' as string]: `${((i * 37) % 13) - 6}deg` }} onClick={() => setOpen(i)} aria-label={`Agrandir : ${label(m)}`}>{img(m)}<span>{label(m)}</span></button>
        ))}</div>
      )}

      {mode === 'coverflow' && (
        <div className="cf" {...swipe} role="group" aria-roledescription="carrousel" aria-label="Coverflow des déguisements">
          {items.map((m, i) => { const d = i - cur; if (Math.abs(d) > 4) return null;
            return (<button key={m.id} className="cf-i" tabIndex={d === 0 ? 0 : -1} onClick={() => (d === 0 ? setOpen(i) : setCur(i))} aria-label={label(m) || `Image ${i + 1}`}
              style={{ transform: `translateX(${d * 48}%) translateZ(${-Math.abs(d) * 140}px) rotateY(${-Math.sign(d) * 42}deg)`, zIndex: 10 - Math.abs(d), opacity: 1 - Math.abs(d) * .18 }}>{img(m, d === 0)}</button>);
          })}
          <p className="cf-cap" aria-live="polite">{label(items[cur])} <span className="muted">({cur + 1}/{items.length})</span></p>
        </div>
      )}

      {mode === 'tunnel' && (
        <div className="tun" {...swipe} onWheel={(e) => setCur((c) => Math.max(0, Math.min(items.length - 1, c + (e.deltaY > 0 ? 1 : -1))))}>
          {items.map((m, i) => { const d = i - cur; if (d < -1 || d > 7) return null;
            return (<button key={m.id} className="tun-i" tabIndex={d === 0 ? 0 : -1} onClick={() => (d === 0 ? setOpen(i) : setCur(i))} aria-label={label(m) || `Image ${i + 1}`}
              style={{ transform: `rotateZ(${i * 52}deg) translateY(-${d === 0 ? 0 : 200}px) translateZ(${-d * 220}px) rotateZ(${-i * 52}deg)`, opacity: d < 0 ? 0 : 1 - d * .12 }}>{img(m, d === 0)}</button>);
          })}
          <input className="tun-r" type="range" min={0} max={items.length - 1} value={cur} onChange={(e) => setCur(+e.target.value)} aria-label="Avancer dans le tunnel" />
        </div>
      )}

      {mode === 'fullscreen' && (
        <div ref={stage} className="fs" {...swipe}>
          {items[cur] && <img src={items[cur].displayUrl} alt={label(items[cur]) || 'Déguisement'} />}
          <div className="fs-bar">
            <button className="btn small" onClick={() => setCur(Math.max(0, cur - 1))} aria-label="Précédent">‹</button>
            <span>{label(items[cur])} ({cur + 1}/{items.length})</span>
            <button className="btn small" onClick={() => setCur(Math.min(items.length - 1, cur + 1))} aria-label="Suivant">›</button>
            <button className="btn small" onClick={fullscreen}>Plein écran</button>
            <button className="btn small" onClick={() => setOpen(cur)}>Infos / voter</button>
          </div>
        </div>
      )}

      {categories.length > 0 && (
        <section style={{ marginTop: 48 }} aria-labelledby="votes-h">
          <h2 id="votes-h">Le vote familial</h2>
          <p className="muted">Ouvrez un déguisement puis votez dans la catégorie de votre choix. Un seul vote par catégorie, modifiable tant qu’elle est ouverte.</p>
          <div className="grid">{categories.map((c) => (
            <div key={c.id} className="card">
              <h3>{c.label} {!c.is_open && <span className="chip">Clos</span>}</h3>
              {(results[c.id] ?? []).slice(0, 3).map((r, i) => { const m = r.media_id ? byId.get(r.media_id) : null; return (
                <div key={i} className="res"><b>{i + 1}</b>{m?.thumbUrl && <img src={m.thumbUrl} alt="" />}<span>{m ? label(m) || 'Photo' : '—'}</span><em>{r.votes} voix</em></div>); })}
              {!(results[c.id] ?? []).length && <p className="muted">Aucun vote pour le moment.</p>}
            </div>))}</div>
        </section>
      )}
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} names={names} eventTitles={eventTitles} votes={categories} />}
    </>
  );
}
