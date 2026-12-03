'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { startAmbience, stopAmbience, blip } from '@/lib/audio';

type Ctx = {
  lite: boolean; setLite: (v: boolean) => void;
  confetti: (x?: number, y?: number, count?: number) => void;
  music: boolean; setMusic: (v: boolean) => void;
  sfx: boolean; setSfx: (v: boolean) => void; play: (kind: 'good' | 'bad' | 'win' | 'tick') => void;
};
const C = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(C); if (!c) throw new Error('Providers manquants'); return c; };

const COLORS = ['#ff007f', '#00d9ff', '#ffd700', '#7928ca', '#f5f1ea'];
type Piece = { x: number; y: number; vx: number; vy: number; r: number; w: number; h: number; c: string; vr: number };

export function Providers({ children }: { children: ReactNode }) {
  const [lite, setLiteState] = useState(false);
  const [music, setMusicState] = useState(false);
  const [sfx, setSfxState] = useState(false);
  const halo = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pieces = useRef<Piece[]>([]);
  const raf = useRef(0);

  // Détection initiale : préférence système, économie de données, appareil modeste. Le choix manuel prime.
  useEffect(() => {
    const saved = localStorage.getItem('fd.lite');
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 2 || nav.connection?.saveData === true;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setLiteState(saved !== null ? saved === '1' : reduced || weak);
    setSfxState(localStorage.getItem('fd.sfx') === '1');
  }, []);
  useEffect(() => { document.documentElement.dataset.motion = lite ? 'lite' : 'full'; }, [lite]);

  const setLite = useCallback((v: boolean) => { setLiteState(v); localStorage.setItem('fd.lite', v ? '1' : '0'); }, []);
  const setSfx = useCallback((v: boolean) => { setSfxState(v); localStorage.setItem('fd.sfx', v ? '1' : '0'); }, []);
  const setMusic = useCallback((v: boolean) => { setMusicState(v); if (v) startAmbience(); else stopAmbience(); }, []);
  const play = useCallback((k: 'good' | 'bad' | 'win' | 'tick') => { if (sfx) blip(k); }, [sfx]);

  // Halo disco qui suit le curseur
  useEffect(() => {
    if (lite) return;
    const el = halo.current; if (!el) return;
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; el.classList.add('on'); el.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; };
    const leave = () => el.classList.remove('on');
    addEventListener('pointermove', move, { passive: true }); document.addEventListener('pointerleave', leave);
    return () => { removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); };
  }, [lite]);

  const tick = useCallback(() => {
    const cv = canvas.current; if (!cv) return;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, cv.width, cv.height);
    pieces.current = pieces.current.filter((p) => p.y < cv.height + 30);
    for (const p of pieces.current) {
      p.vy += 0.18; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.995;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    raf.current = pieces.current.length ? requestAnimationFrame(tick) : 0;
  }, []);

  const confetti = useCallback((x?: number, y?: number, count = 140) => {
    if (lite) return; // mode allégé : aucun effet
    const cv = canvas.current; if (!cv) return;
    cv.width = innerWidth; cv.height = innerHeight;
    const ox = x ?? innerWidth / 2, oy = y ?? innerHeight * 0.4;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
      pieces.current.push({ x: ox, y: oy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5, c: COLORS[i % COLORS.length] });
    }
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  }, [lite, tick]);

  const value = useMemo(() => ({ lite, setLite, confetti, music, setMusic, sfx, setSfx, play }), [lite, setLite, confetti, music, setMusic, sfx, setSfx, play]);
  return (
    <C.Provider value={value}>
      {children}
      <div ref={halo} className="halo" aria-hidden="true" />
      <canvas ref={canvas} className="confetti" aria-hidden="true" />
    </C.Provider>
  );
}
