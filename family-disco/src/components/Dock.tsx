'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon } from './Icons';
import { useApp } from './Providers';

const ITEMS = [
  ['/', 'Dancefloor', 'home'], ['/soirees', 'Nos soirées', 'soirees'], ['/famille', 'La famille', 'famille'], ['/deguisements', 'Déguisements', 'deguisements'],
  ['/cinema', 'Cinéma', 'cinema'], ['/dossiers', 'Dossiers', 'dossiers'], ['/souvenirs', 'Souvenirs', 'souvenirs'], ['/quiz', 'Quiz', 'quiz'],
  ['/fetes', 'Prochaines fêtes', 'fetes'], ['/awards', 'Awards', 'awards'], ['/photobooth', 'Photobooth', 'photobooth'], ['/jukebox', 'Jukebox', 'jukebox'],
] as const;

export function Dock({ admin }: { admin: boolean }) {
  const path = usePathname();
  const { lite, setLite } = useApp();
  const cur = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  return (
    <nav className="dock" aria-label="Navigation principale">
      {ITEMS.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-label={label} aria-current={cur(href) ? 'page' : undefined}><Icon name={icon} /><span className="tip">{label}</span></Link>
      ))}
      {admin && <Link href="/admin" aria-label="Administration" aria-current={cur('/admin') ? 'page' : undefined}><Icon name="admin" /><span className="tip">Administration</span></Link>}
      <span className="sep" />
      <button onClick={() => setLite(!lite)} aria-pressed={lite} aria-label="Mode allégé (moins d’animations)"><Icon name="motion" /><span className="tip">{lite ? 'Mode allégé : activé' : 'Mode allégé'}</span></button>
      <form action="/auth/signout" method="post" style={{ display: 'contents' }}>
        <button type="submit" aria-label="Se déconnecter"><Icon name="out" /><span className="tip">Déconnexion</span></button>
      </form>
    </nav>
  );
}
