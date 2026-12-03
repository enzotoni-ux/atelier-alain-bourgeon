import Link from 'next/link';
import { supabaseServer } from '@/lib/supabase/server';

export default async function AdminHome() {
  const sb = await supabaseServer();
  const count = async (t: string, f?: (q: ReturnType<typeof sb.from>) => unknown) => { const { count } = await sb.from(t).select('*', { count: 'exact', head: true }); return count ?? 0; };
  const [ev, med, ppl, mem, rem] = await Promise.all([count('events'), count('media'), count('people'), count('profiles'), sb.from('removal_requests').select('*', { count: 'exact', head: true }).eq('status', 'open').then((r) => r.count ?? 0)]);
  const cards: [string, number, string][] = [['Soirées', ev, '/admin/events'], ['Photos & vidéos', med, '/admin/media'], ['Membres du casting', ppl, '/admin/people'], ['Comptes', mem, '/admin/members'], ['Retraits à traiter', rem, '/admin/removals']];
  return (
    <>
      <p className="muted">Tout ce que vous ajoutez ici apparaît immédiatement sur le site, sans toucher au code.</p>
      <div className="grid">{cards.map(([l, n, h]) => <Link key={h} href={h} className="card" style={{ textDecoration: 'none', color: 'inherit' }}><div className="sub" style={{ color: 'var(--cyan)' }}>{l}</div><div style={{ font: '400 2.4rem var(--f-title)' }}>{n}</div></Link>)}</div>
      <h2 style={{ marginTop: 32 }}>Par où commencer ?</h2>
      <ol><li>Ajouter les membres du casting (prénoms, surnoms…).</li><li>Créer une soirée et cocher ses participants.</li><li>Importer les photos et vidéos de cette soirée.</li><li>Inviter les proches par e-mail.</li></ol>
    </>
  );
}
