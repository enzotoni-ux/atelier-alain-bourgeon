'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { resizeImage } from '@/lib/upload';
import { useApp } from './Providers';

const W = 960, H = 1200;
type Item = { id: number; kind: 'sticker' | 'text'; glyph: string; x: number; y: number; s: number; r: number };
const FRAMES = [['none', 'Sans cadre'], ['70s', 'Années 70'], ['80s', 'Années 80'], ['90s', 'Années 90']] as const;
const STICKERS = ['🕶️', '🥸', '🎩', '👑', '🪩', '🎤', '💃', '🕺', '⭐', '🌈', '🧢', 'moustache'];
const LINES = ['Légende vivante', 'Disco Inferno', 'Tenue de soirée obligatoire', 'Interdit de rester sérieux', 'Star du dancefloor'];

function drawFrame(c: CanvasRenderingContext2D, id: string) {
  if (id === 'none') return;
  c.save();
  if (id === '70s') {
    ['#8a3b12', '#d9731b', '#f2b134', '#f5e6b8'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 22; c.strokeRect(11 + i * 22, 11 + i * 22, W - 22 - i * 44, H - 22 - i * 44); });
    c.fillStyle = '#f2b134'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(60 + i * 76, H - 40, 14, 0, 7); c.fill(); }
  } else if (id === '80s') {
    c.shadowBlur = 28; c.shadowColor = '#ff007f'; c.strokeStyle = '#ff007f'; c.lineWidth = 14; c.strokeRect(24, 24, W - 48, H - 48);
    c.shadowColor = '#00d9ff'; c.strokeStyle = '#00d9ff'; c.lineWidth = 6; c.strokeRect(46, 46, W - 92, H - 92);
    c.shadowBlur = 0; c.strokeStyle = 'rgba(0,217,255,.55)'; c.lineWidth = 2;
    for (let i = 0; i <= 12; i++) { c.beginPath(); c.moveTo(W / 2, H - 230); c.lineTo(i * (W / 12), H - 46); c.stroke(); }
    for (let j = 1; j < 5; j++) { const y = H - 230 + j * j * 10 + j * 4; c.beginPath(); c.moveTo(46, y); c.lineTo(W - 46, y); c.stroke(); }
  } else {
    const cols = ['#ff4fa3', '#25d6ff', '#ffe14a', '#8f5bff', '#4dff9a'];
    for (let i = 0; i < 70; i++) { const side = i % 4; const t = (i * 137) % 100 / 100; const x = side < 2 ? t * W : (side === 2 ? 20 : W - 20); const y = side < 2 ? (side === 0 ? 20 : H - 20) : t * H;
      c.fillStyle = cols[i % 5]; c.strokeStyle = cols[(i + 2) % 5]; c.lineWidth = 6;
      if (i % 3 === 0) { c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); } else if (i % 3 === 1) { c.fillRect(x - 14, y - 14, 28, 28); } else { c.beginPath(); c.moveTo(x - 22, y); c.quadraticCurveTo(x - 11, y - 18, x, y); c.quadraticCurveTo(x + 11, y + 18, x + 22, y); c.stroke(); } }
    c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
  }
  c.restore();
}
function drawItem(c: CanvasRenderingContext2D, it: Item) {
  c.save(); c.translate(it.x, it.y); c.rotate((it.r * Math.PI) / 180); c.textAlign = 'center'; c.textBaseline = 'middle';
  if (it.glyph === 'moustache') {
    c.fillStyle = '#2a1608'; const k = it.s / 100; c.scale(k, k); c.beginPath();
    c.moveTo(0, -4); c.bezierCurveTo(-20, -30, -70, -20, -90, 8); c.bezierCurveTo(-60, 0, -30, 20, 0, 14); c.bezierCurveTo(30, 20, 60, 0, 90, 8); c.bezierCurveTo(70, -20, 20, -30, 0, -4); c.fill();
  } else if (it.kind === 'text') {
    c.font = `400 ${it.s * 0.5}px Audiowide, sans-serif`; c.lineWidth = 8; c.strokeStyle = '#10091c'; c.strokeText(it.glyph, 0, 0); c.fillStyle = '#ffd700'; c.shadowColor = '#ff007f'; c.shadowBlur = 16; c.fillText(it.glyph, 0, 0);
  } else { c.font = `${it.s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.fillText(it.glyph, 0, 0); }
  c.restore();
}

export type Creation = { id: string; url?: string; title: string | null; mine: boolean; shared: boolean };

export function Photobooth({ uid, canSave, creations }: { uid: string; canSave: boolean; creations: Creation[] }) {
  const router = useRouter(); const { confetti } = useApp();
  const cv = useRef<HTMLCanvasElement>(null); const base = useRef<ImageBitmap | HTMLVideoElement | null>(null);
  const items = useRef<Item[]>([]); const [sel, setSel] = useState<number | null>(null); const [, bump] = useState(0);
  const [frame, setFrame] = useState<(typeof FRAMES)[number][0]>('80s'); const [cam, setCam] = useState(false);
  const video = useRef<HTMLVideoElement>(null); const stream = useRef<MediaStream | null>(null);
  const [text, setText] = useState(''); const [share, setShare] = useState(false); const [status, setStatus] = useState(''); const [consent, setConsent] = useState(false);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);

  const draw = useCallback(() => {
    const c = cv.current?.getContext('2d'); if (!c) return;
    c.fillStyle = '#10091c'; c.fillRect(0, 0, W, H);
    const b = base.current;
    if (b) { const bw = 'videoWidth' in b ? b.videoWidth : b.width; const bh = 'videoHeight' in b ? b.videoHeight : b.height; const s = Math.max(W / bw, H / bh); c.drawImage(b, (W - bw * s) / 2, (H - bh * s) / 2, bw * s, bh * s); }
    else { c.fillStyle = 'rgba(245,241,234,.7)'; c.font = '44px DM Sans, sans-serif'; c.textAlign = 'center'; c.fillText('Importez une photo', W / 2, H / 2 - 24); c.fillText('ou activez la caméra', W / 2, H / 2 + 34); }
    drawFrame(c, frame); items.current.forEach((it) => drawItem(c, it));
    const s = items.current.find((i) => i.id === sel); if (s) { c.strokeStyle = '#00d9ff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.strokeRect(s.x - s.s / 1.6, s.y - s.s / 1.6, s.s * 1.25, s.s * 1.25); c.setLineDash([]); }
  }, [frame, sel]);
  useEffect(draw, [draw]);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  async function load(f: File | undefined) { if (!f) return; base.current = await createImageBitmap(f); draw(); }
  async function startCam() {
    try { stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 1280, height: 1600 }, audio: false }); setCam(true);
      setTimeout(() => { if (video.current) { video.current.srcObject = stream.current; void video.current.play(); } }, 0);
    } catch { setStatus('Caméra refusée ou indisponible : importez plutôt une photo.'); }
  }
  async function snap() {
    const v = video.current; if (!v) return; const tmp = document.createElement('canvas'); tmp.width = v.videoWidth; tmp.height = v.videoHeight; tmp.getContext('2d')!.drawImage(v, 0, 0);
    base.current = await createImageBitmap(tmp); stream.current?.getTracks().forEach((t) => t.stop()); setCam(false); draw();
  }
  function add(glyph: string, kind: Item['kind'] = 'sticker') { const it: Item = { id: Date.now() + Math.random(), kind, glyph, x: W / 2, y: H / 2, s: kind === 'text' ? 90 : 220, r: 0 }; items.current.push(it); setSel(it.id); bump((n) => n + 1); }
  const selected = items.current.find((i) => i.id === sel);
  function pt(e: React.PointerEvent) { const r = cv.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; }
  function down(e: React.PointerEvent) {
    const p = pt(e); const hit = [...items.current].reverse().find((i) => Math.hypot(i.x - p.x, i.y - p.y) < (i.kind === 'text' ? i.s * 2.2 : i.s * 0.7));
    if (hit) { setSel(hit.id); drag.current = { id: hit.id, dx: hit.x - p.x, dy: hit.y - p.y }; (e.target as Element).setPointerCapture(e.pointerId); } else setSel(null);
  }
  function move(e: React.PointerEvent) { const d = drag.current; if (!d) return; const it = items.current.find((i) => i.id === d.id); if (!it) return; const p = pt(e); it.x = p.x + d.dx; it.y = p.y + d.dy; draw(); }
  function patch(k: 'x' | 's' | 'r', v: number) { if (selected) { selected[k] = v; draw(); bump((n) => n + 1); } }
  function remove() { items.current = items.current.filter((i) => i.id !== sel); setSel(null); bump((n) => n + 1); }

  const blob = () => new Promise<Blob>((res, rej) => cv.current!.toBlob((b) => (b ? res(b) : rej(new Error('export impossible'))), 'image/jpeg', 0.92));
  async function download() { setSel(null); setTimeout(async () => { const b = await blob(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'photobooth-disco.jpg'; a.click(); URL.revokeObjectURL(a.href); }, 30); }
  async function save() {
    if (!base.current) { setStatus('Ajoutez d’abord une photo.'); return; }
    setSel(null); setStatus('Enregistrement…');
    setTimeout(async () => { try {
      const sb = supabaseBrowser(); const full = await blob(); const id = crypto.randomUUID(); const dir = `u/${uid}/photobooth/${id}`;
      const up = async (p: string, b: Blob, t: string) => { const { error } = await sb.storage.from('media').upload(p, b, { contentType: t }); if (error) throw error; return p; };
      const path = await up(`${dir}.jpg`, full, 'image/jpeg'); const thumb = await up(`${dir}-thumb.webp`, await resizeImage(full, 480, 0.78), 'image/webp');
      const { error } = await sb.from('media').insert({ kind: 'photo', source: 'photobooth', path, display_path: path, thumb_path: thumb, created_by: uid, shared: share, title: text || 'Création photobooth' });
      if (error) throw error;
      setStatus(share ? 'Enregistré et partagé avec la famille !' : 'Enregistré dans vos créations.'); confetti(undefined, undefined, 100); router.refresh();
    } catch (x) { setStatus(`Échec : ${(x as Error).message}`); } }, 30);
  }

  return (
    <div className="booth">
      <div>
        <canvas ref={cv} width={W} height={H} className="booth-cv" onPointerDown={down} onPointerMove={move} onPointerUp={() => (drag.current = null)} aria-label="Zone de création : glissez les accessoires" />
        {cam && <div className="cam"><video ref={video} playsInline muted /><button className="btn primary" onClick={snap}>📸 Prendre la photo</button></div>}
      </div>
      <div className="booth-ctl">
        <section><h3>1 · Photo</h3>
          <div className="field"><label htmlFor="pf">Importer une photo</label><input id="pf" type="file" accept="image/*" onChange={(e) => load(e.target.files?.[0])} /></div>
          <button className="btn small" onClick={startCam}>Utiliser ma caméra</button> <span className="muted" style={{ fontSize: '.85rem' }}>(demande votre autorisation)</span>
        </section>
        <section><h3>2 · Cadre</h3><div className="row">{FRAMES.map(([k, l]) => <button key={k} className="btn small" aria-pressed={frame === k} onClick={() => setFrame(k)}>{l}</button>)}</div></section>
        <section><h3>3 · Accessoires</h3><div className="stk">{STICKERS.map((s) => <button key={s} className="btn small" onClick={() => add(s)} aria-label={s === 'moustache' ? 'Moustache' : `Ajouter ${s}`}>{s === 'moustache' ? '👨‍🦰' : s}</button>)}</div></section>
        <section><h3>4 · Texte</h3>
          <div className="row"><input value={text} onChange={(e) => setText(e.target.value)} maxLength={28} placeholder="Votre légende" aria-label="Texte" style={{ flex: 1 }} /><button className="btn small" onClick={() => text && add(text, 'text')}>Ajouter</button></div>
          <div className="row" style={{ marginTop: 8 }}>{LINES.map((l) => <button key={l} className="btn small" onClick={() => add(l, 'text')}>{l}</button>)}</div>
        </section>
        {selected && <section className="card"><h3>Élément sélectionné</h3>
          <label htmlFor="sz">Taille</label><input id="sz" type="range" min={40} max={500} value={selected.s} onChange={(e) => patch('s', +e.target.value)} />
          <label htmlFor="ro">Rotation</label><input id="ro" type="range" min={-180} max={180} value={selected.r} onChange={(e) => patch('r', +e.target.value)} />
          <button className="btn small danger" onClick={remove}>Supprimer cet élément</button></section>}
        <section><h3>5 · Enregistrer</h3>
          <button className="btn" onClick={download}>Télécharger</button>
          {canSave ? <>
            <div className="check" style={{ margin: '10px 0' }}><input id="sh" type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} /><label htmlFor="sh">Partager dans l’espace familial</label></div>
            <div className="check" style={{ margin: '10px 0' }}><input id="cs" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><label htmlFor="cs">Les personnes visibles sont d’accord</label></div>
            <button className="btn primary" onClick={save} disabled={!consent}>Enregistrer ma création</button></>
            : <p className="muted">L’enregistrement dans l’espace familial est réservé aux membres autorisés. Le téléchargement reste possible.</p>}
          {status && <p role="status" className={status.startsWith('Échec') ? 'error' : 'ok'}>{status}</p>}
        </section>
      </div>
      {creations.length > 0 && <section style={{ gridColumn: '1 / -1' }}><h2>Créations de la famille</h2>
        <div className="thumbs">{creations.map((c) => <figure key={c.id} style={{ margin: 0 }}>{c.url && <img src={c.url} alt={c.title ?? 'Création photobooth'} loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 12 }} />}
          <figcaption className="muted" style={{ fontSize: '.8rem' }}>{c.mine ? (c.shared ? 'Partagée' : 'Privée (vous)') : ''}</figcaption></figure>)}</div></section>}
    </div>
  );
}
