import type { ReactNode } from 'react';
import { Dock } from '@/components/Dock';
import { getSession } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const { profile, configured } = await getSession();
  if (!configured) {
    return (
      <main id="main" className="page">
        <div className="card">
          <h1>Configuration requise</h1>
          <p>Le site n’est pas encore relié à Supabase. Aucune donnée n’est affichée tant que la configuration n’est pas faite.</p>
          <ol>
            <li>Créer un projet Supabase et exécuter <code>supabase/migrations/001_init.sql</code>.</li>
            <li>Renseigner <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>NEXT_PUBLIC_SITE_URL</code> (voir <code>README.md</code>).</li>
          </ol>
        </div>
      </main>
    );
  }
  if (!profile) {
    return (
      <main id="main" className="auth"><div className="card">
        <h1>Accès non autorisé</h1>
        <p>Ce compte n’a pas été invité à l’espace familial. Demandez une invitation à l’administrateur.</p>
        <form action="/auth/signout" method="post"><button className="btn" type="submit">Se déconnecter</button></form>
      </div></main>
    );
  }
  return (<><main id="main">{children}</main><Dock admin={profile.role === 'admin'} /></>);
}
