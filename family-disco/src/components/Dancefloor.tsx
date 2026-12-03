import Link from 'next/link';
import { Icon } from './Icons';

const TILES = [
  { href: '/soirees', label: 'Nos soirées', icon: 'soirees', fx: 'spin', c: '#ff007f' },
  { href: '/famille', label: 'La famille', icon: 'famille', fx: 'bounce', c: '#00d9ff' },
  { href: '/deguisements', label: 'Les déguisements', icon: 'deguisements', fx: 'wiggle', c: '#ffd700' },
  { href: '/cinema', label: 'Le cinéma familial', icon: 'cinema', fx: 'flicker', c: '#7928ca' },
  { href: '/dossiers', label: 'Les dossiers compromettants', icon: 'dossiers', fx: 'stamp', c: '#ff007f' },
  { href: '/souvenirs', label: 'Le musée des souvenirs', icon: 'souvenirs', fx: 'pulse', c: '#ffd700' },
  { href: '/quiz', label: 'Le quiz familial', icon: 'quiz', fx: 'shake', c: '#00d9ff' },
  { href: '/fetes', label: 'Les prochaines fêtes', icon: 'fetes', fx: 'pop', c: '#7928ca' },
];
const MORE = [
  { href: '/awards', label: 'Disco Awards', icon: 'awards' },
  { href: '/photobooth', label: 'Photobooth', icon: 'photobooth' },
  { href: '/jukebox', label: 'Jukebox', icon: 'jukebox' },
];

export function Dancefloor({ subtitle }: { subtitle: string }) {
  return (
    <section className="floor-wrap" aria-labelledby="floor-title">
      <h1 id="floor-title" className="neon">Le Dancefloor</h1>
      <p className="muted">{subtitle}</p>
      <nav className="floor" aria-label="Espaces du site">
        <ul className="floor-grid">
          {TILES.map((t, i) => (
            <li key={t.href} style={{ ['--c' as string]: t.c, ['--d' as string]: `${(i % 4) * .4 + Math.floor(i / 4) * .8}s` }}>
              <Link href={t.href} className={`tile fx-${t.fx}`}>
                <span className="tile-ico"><Icon name={t.icon} /></span>
                <span className="tile-label">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="more">
        {MORE.map((m) => <Link key={m.href} href={m.href} className="btn"><span style={{ width: 20, height: 20, display: 'inline-flex' }}><Icon name={m.icon} /></span>{m.label}</Link>)}
      </div>
    </section>
  );
}
