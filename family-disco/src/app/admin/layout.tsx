import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getSession } from '@/lib/data';

export const dynamic = 'force-dynamic';
const NAV = [['/admin', 'Accueil'], ['/admin/events', 'Soirées'], ['/admin/media', 'Photos & vidéos'], ['/admin/people', 'Membres du casting'], ['/admin/members', 'Comptes & autorisations'],
  ['/admin/quiz', 'Quiz'], ['/admin/votes', 'Votes & awards'], ['/admin/parties', 'Prochaines fêtes'], ['/admin/tracks', 'Jukebox'], ['/admin/texts', 'Textes'], ['/admin/removals', 'Retraits'], ['/admin/backup', 'Sauvegarde']];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { profile } = await getSession();
  if (profile?.role !== 'admin') redirect('/'); // contrôle serveur ; la RLS refuse de toute façon les écritures
  return (
    <div className="page">
      <Link href="/" className="btn small">← Retour au site</Link>
      <h1 className="neon" style={{ marginTop: 16 }}>Administration</h1>
      <nav aria-label="Administration" className="adm-nav">{NAV.map(([h, l]) => <Link key={h} href={h} className="btn small">{l}</Link>)}</nav>
      {children}
    </div>
  );
}
