'use client';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useApp } from './Providers';

const DiscoBall = dynamic(() => import('./DiscoBall').then((m) => m.DiscoBall), { ssr: false });

type Props = { title: string; tagline: string; cta: string };

export function Intro({ title, tagline, cta }: Props) {
  const { lite, setMusic } = useApp();
  const [phase, setPhase] = useState<'init' | 'play' | 'ready' | 'opening' | 'gone'>('init');
  const [withSound, setWithSound] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem('fd.intro') === '1') { setPhase('gone'); return; }
    setPhase('play');
  }, []);

  // Séquence GSAP : faisceau → boule → porte → traveling → titre → phrase → bouton
  useEffect(() => {
    if (phase !== 'play') return;
    if (lite) { setPhase('ready'); return; }
    let tl: ReturnType<typeof import('gsap').gsap.timeline> | undefined; let dead = false;
    (async () => {
      const { gsap } = await import('gsap');
      if (dead || !root.current) return;
      const q = (s: string) => root.current!.querySelector(s);
      tl = gsap.timeline({ onComplete: () => setPhase('ready') });
      tl.fromTo(q('.i-beam'), { opacity: 0, scaleY: 0 }, { opacity: 1, scaleY: 1, duration: 1.4, ease: 'power2.out', transformOrigin: 'top' })
        .fromTo(q('.i-ball'), { y: '-70vh', opacity: 0 }, { y: 0, opacity: 1, duration: 2, ease: 'power3.out' }, '-=.4')
        .fromTo(q('.i-sparks'), { opacity: 0 }, { opacity: 1, duration: 1 }, '-=.8')
        .fromTo(q('.i-door'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.2 }, '-=.2')
        .to(q('.i-ball'), { scale: .6, y: '4vh', opacity: .85, duration: 2.2, ease: 'power1.inOut' }, '<')
        .to(q('.i-stage'), { scale: 1.15, duration: 2.4, ease: 'power1.inOut' }, '<')   // traveling vers l'entrée
        .fromTo(q('.i-title'), { opacity: 0, letterSpacing: '.6em' }, { opacity: 1, letterSpacing: '.08em', duration: 1.2 }, '-=.6')
        .fromTo(q('.i-tag'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1 }, '-=.2')
        .fromTo(q('.i-cta'), { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .8, ease: 'back.out(2)' });
    })();
    return () => { dead = true; tl?.kill(); };
  }, [phase, lite]);

  function finish() { sessionStorage.setItem('fd.intro', '1'); setPhase('gone'); }
  function enter() {
    if (withSound) setMusic(true);          // son uniquement après consentement explicite
    setPhase('opening');
    setTimeout(finish, lite ? 0 : 1700);
  }
  function skip() { finish(); }

  if (phase === 'init' || phase === 'gone') return null;
  const shown = phase === 'ready' || phase === 'opening' || lite;
  return (
    <div ref={root} className={`intro ${phase}`} role="dialog" aria-modal="true" aria-label="Introduction">
      <div className="i-door-l" /><div className="i-door-r" />
      <div className="i-stage">
        <div className="i-beam" />
        <div className="i-ball">{!lite && <DiscoBall />}</div>
        <div className="i-sparks" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `${(i % 9) * .35}s` }} />)}</div>
        <div className="i-door" aria-hidden="true"><span>ENTRÉE</span></div>
      </div>
      <div className="i-copy">
        <h1 className="i-title neon" style={shown ? { opacity: 1 } : undefined}>{title}</h1>
        <p className="i-tag" style={shown ? { opacity: 1 } : undefined}>{tagline}</p>
        <div className="i-cta" style={shown ? { opacity: 1 } : undefined}>
          <button className="btn primary i-enter" onClick={enter} disabled={phase === 'opening'}>{cta}</button>
          <div className="check">
            <input id="snd" type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
            <label htmlFor="snd">Avec l’ambiance sonore (facultatif)</label>
          </div>
        </div>
      </div>
      <button className="btn small i-skip" onClick={skip}>Passer l’introduction</button>
    </div>
  );
}
