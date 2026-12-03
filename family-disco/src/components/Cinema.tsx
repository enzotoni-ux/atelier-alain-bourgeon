'use client';
import { useEffect, useRef, useState } from 'react';
import type { Media } from '@/lib/types';
import { supabaseBrowser } from '@/lib/supabase/client';

type Group = { id: string; title: string; videos: Media[] };

export function Cinema({ groups, counts, favs: initialFavs }: { groups: Group[]; counts: Record<string, number>; favs: string[] }) {
  const all = groups.flatMap((g) => g.videos);
  const [cur, setCur] = useState<Media | null>(null);
  const [favs, setFavs] = useState(new Set(initialFavs));
  const [open, setOpen] = useState(false);
  const [vol, setVol] = useState(0.8);
  const video = useRef<HTMLVideoElement>(null); const screen = useRef<HTMLDivElement>(null);

  useEffect(() => { const t = setTimeout(() => setOpen(true), 300); return () => clearTimeout(t); }, []); // ouverture des rideaux
  useEffect(() => { if (video.current) video.current.volume = vol; }, [vol, cur]);

  async function toggleFav(m: Media) {
    const sb = supabaseBrowser(); const { data: { user } } = await sb.auth.getUser(); if (!user) return;
    const next = new Set(favs);
    if (favs.has(m.id)) { await sb.from('favorites').delete().eq('media_id', m.id).eq('profile_id', user.id); next.delete(m.id); }
    else { await sb.from('favorites').insert({ media_id: m.id, profile_id: user.id }); next.add(m.id); }
    setFavs(next);
  }
  const best = all.filter((m) => (counts[m.id] ?? 0) + (favs.has(m.id) ? 0 : 0) > 0).sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0)).slice(0, 8);
  const poster = (m: Media) => (
    <li key={m.id} className="film">
      <button className="film-btn" onClick={() => { setCur(m); screen.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} aria-label={`Lire : ${m.title ?? 'vidéo'}`}>
        <span className="film-img">{m.thumbUrl ? <img src={m.thumbUrl} alt="" loading="lazy" decoding="async" /> : <b>🎬</b>}<i className="film-play">▶</i></span>
        <span className="film-t">{m.title ?? 'Sans titre'}</span>
      </button>
      <button className="fav" aria-pressed={favs.has(m.id)} onClick={() => toggleFav(m)} aria-label={favs.has(m.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}>{favs.has(m.id) ? '♥' : '♡'}</button>
    </li>
  );
  return (
    <>
      <div className={`theater${open ? ' open' : ''}`} ref={screen}>
        <div className="curtain l" aria-hidden="true" /><div className="curtain r" aria-hidden="true" />
        <div className="beam" aria-hidden="true" />
        <div className="screen">
          {cur
            ? <video ref={video} key={cur.id} src={cur.url} poster={cur.thumbUrl} controls playsInline preload="none" aria-label={cur.title ?? 'Vidéo'} />
            : <p className="muted" style={{ margin: 'auto', textAlign: 'center', padding: 20 }}>Choisissez une affiche pour lancer la projection.</p>}
        </div>
      </div>
      <div className="row cin-ctl">
        <label htmlFor="vol" style={{ margin: 0 }}>Volume</label>
        <input id="vol" type="range" min={0} max={1} step={0.05} value={vol} onChange={(e) => setVol(+e.target.value)} style={{ width: 160, minHeight: 0 }} />
        <button className="btn small" onClick={() => video.current?.requestFullscreen?.()} disabled={!cur}>Plein écran</button>
        {cur && <strong>{cur.title}</strong>}
      </div>
      {best.length > 0 && <section><h2>Les meilleurs moments</h2><p className="muted">Les vidéos préférées de la famille.</p><ul className="films">{best.map(poster)}</ul></section>}
      {groups.map((g) => <section key={g.id} style={{ marginTop: 32 }}><h2>{g.title}</h2><ul className="films">{g.videos.map(poster)}</ul></section>)}
      {all.some((m) => favs.has(m.id)) && <section style={{ marginTop: 32 }}><h2>Mes favoris</h2><ul className="films">{all.filter((m) => favs.has(m.id)).map(poster)}</ul></section>}
    </>
  );
}
