'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from './Providers';

export type Card = { id: string; title: string; date: string; theme: string | null; description: string | null; cover?: string; photos: number; videos: number; people: string[] };

export function Timeline({ cards, people }: { cards: Card[]; people: { id: string; name: string }[] }) {
  const router = useRouter(); const { lite } = useApp();
  const [year, setYear] = useState(''); const [theme, setTheme] = useState(''); const [who, setWho] = useState(''); const [out, setOut] = useState('');
  const years = [...new Set(cards.map((c) => c.date.slice(0, 4)))];
  const themes = [...new Set(cards.map((c) => c.theme).filter(Boolean))] as string[];
  const filtered = useMemo(() => cards.filter((c) => (!year || c.date.startsWith(year)) && (!theme || c.theme === theme) && (!who || c.people.includes(who))), [cards, year, theme, who]);
  const byYear = useMemo(() => { const m = new Map<string, Card[]>(); filtered.forEach((c) => { const y = c.date.slice(0, 4); m.set(y, [...(m.get(y) ?? []), c]); }); return [...m]; }, [filtered]);

  function open(id: string) { // le vinyle sort de sa pochette, puis l'album s'ouvre
    if (lite) return router.push(`/soirees/${id}`);
    setOut(id); setTimeout(() => router.push(`/soirees/${id}`), 900);
  }
  return (
    <>
      <div className="filters" role="search">
        <div className="field"><label htmlFor="fy">Année</label><select id="fy" value={year} onChange={(e) => setYear(e.target.value)}><option value="">Toutes</option>{years.map((y) => <option key={y}>{y}</option>)}</select></div>
        <div className="field"><label htmlFor="ft">Thème</label><select id="ft" value={theme} onChange={(e) => setTheme(e.target.value)}><option value="">Tous</option>{themes.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="field"><label htmlFor="fw">Participant</label><select id="fw" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Tous</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      </div>
      {!filtered.length && <p className="muted" role="status">Aucune soirée ne correspond à ces filtres.</p>}
      {byYear.map(([y, list], yi) => (
        <section key={y} aria-labelledby={`y${y}`}>
          <h2 className="year" id={`y${y}`}>{y}</h2>
          <div className="sleeves">
            {list.map((c, i) => (
              <button key={c.id} className={`sleeve${out === c.id ? ' out' : ''}`} style={{ ['--i' as string]: i + yi }} onClick={() => open(c.id)} aria-label={`Ouvrir l’album : ${c.title}`}>
                <span className="sleeve-vinyl" aria-hidden="true" />
                <span className="sleeve-cover" style={{ display: 'block' }}>
                  <span className="sleeve-img" style={{ display: 'grid' }}>{c.cover ? <img src={c.cover} alt="" loading="lazy" decoding="async" /> : '♫'}</span>
                  <span className="sleeve-body" style={{ display: 'block' }}>
                    <h3>{c.title}</h3>
                    <span className="meta" style={{ display: 'block' }}>{new Date(c.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}{c.theme ? ` · ${c.theme}` : ''}</span>
                    <span className="meta" style={{ display: 'block' }}>{c.photos} photo{c.photos > 1 ? 's' : ''} · {c.videos} vidéo{c.videos > 1 ? 's' : ''}</span>
                    {c.description && <span className="meta" style={{ display: 'block', marginTop: 6, color: 'var(--warm)' }}>{c.description}</span>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
