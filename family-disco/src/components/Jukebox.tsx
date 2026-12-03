'use client';
import { useMemo, useRef, useState } from 'react';
import { toEmbed } from '@/lib/embed';
import type { Track } from '@/lib/types';

const DEC = ['70s', '80s', '90s', 'autre'] as const;

export function Jukebox({ tracks, events, initialEvent }: { tracks: Track[]; events: { id: string; title: string }[]; initialEvent: string }) {
  const [dec, setDec] = useState<string>(''); const [ev, setEv] = useState(initialEvent); const [cur, setCur] = useState<Track | null>(null);
  const [vol, setVol] = useState(70); const [mute, setMute] = useState(false); const [playing, setPlaying] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const list = useMemo(() => tracks.filter((t) => (!dec || t.decade === dec) && (!ev || t.event_id === ev)), [tracks, dec, ev]);
  const embed = cur ? toEmbed(cur.url) : null;
  const yt = embed?.provider === 'youtube';
  const cmd = (func: string, args: unknown[] = []) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), 'https://www.youtube-nocookie.com');

  return (
    <div className="juke">
      <div className="jb card" aria-label="Jukebox">
        <div className="jb-top"><span className={`disc${playing ? ' spin' : ''}`} aria-hidden="true" /><div><div className="sub" style={{ color: 'var(--gold)' }}>Lecture</div><strong>{cur ? `${cur.title}${cur.artist ? ` — ${cur.artist}` : ''}` : 'Aucun titre sélectionné'}</strong></div></div>
        {embed ? (
          <iframe ref={frame} key={cur!.id} title={cur!.title} src={embed.src} className={`jb-frame ${embed.provider}`} allow="encrypted-media; fullscreen" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
        ) : <p className="muted">Choisissez un titre : rien ne démarre tout seul.</p>}
        {yt ? (
          <div className="row" style={{ marginTop: 10 }}>
            <button className="btn small primary" onClick={() => { cmd('playVideo'); setPlaying(true); }}>▶ Lecture</button>
            <button className="btn small" onClick={() => { cmd('pauseVideo'); setPlaying(false); }}>❚❚ Pause</button>
            <label htmlFor="jv" style={{ margin: 0 }}>Volume</label>
            <input id="jv" type="range" min={0} max={100} value={vol} onChange={(e) => { setVol(+e.target.value); cmd('setVolume', [+e.target.value]); }} style={{ width: 140, minHeight: 0 }} />
            <button className="btn small" aria-pressed={mute} onClick={() => { cmd(mute ? 'unMute' : 'mute'); setMute(!mute); }}>{mute ? 'Son coupé' : 'Mode silencieux'}</button>
          </div>
        ) : embed ? <p className="muted" style={{ fontSize: '.85rem' }}>Lecture, pause et volume : utilisez les commandes du lecteur {embed.provider === 'spotify' ? 'Spotify' : 'Deezer'} (l’intégration ne permet pas de les piloter d’ici).</p> : null}
      </div>
      <div>
        <div className="filters">
          <div className="field"><label htmlFor="jd">Décennie</label><select id="jd" value={dec} onChange={(e) => setDec(e.target.value)}><option value="">Toutes</option>{DEC.map((d) => <option key={d}>{d}</option>)}</select></div>
          <div className="field"><label htmlFor="je">Playlist d’une soirée</label><select id="je" value={ev} onChange={(e) => setEv(e.target.value)}><option value="">Toutes</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></div>
        </div>
        <ul className="tracks">{list.map((t) => (
          <li key={t.id}><button className="trk" onClick={() => { setCur(t); setPlaying(false); setMute(false); }} aria-current={cur?.id === t.id}>
            <span className="chip">{t.decade}</span><strong>{t.title}</strong>{t.artist && <span className="muted">{t.artist}</span>}</button></li>))}
          {!list.length && <li className="muted">Aucun titre pour ce filtre.</li>}</ul>
      </div>
    </div>
  );
}
