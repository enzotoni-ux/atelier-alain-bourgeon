import { Dossiers } from '@/components/Dossiers';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getMedia, getPeople, getSession, getTexts } from '@/lib/data';

export default async function DossiersPage() {
  const [items, people, events, t, { profile }] = await Promise.all([getMedia({ dossiers: true, sources: ['album'] }), getPeople(), getEvents(), getTexts(), getSession()]);
  return (
    <div className="page">
      <PageHead kicker="Strictement confidentiel" title="Les dossiers compromettants" intro={t['dossiers.intro']} />
      {items.length
        ? <Dossiers items={items} names={Object.fromEntries(people.map((p) => [p.id, p.first_name]))} eventTitles={Object.fromEntries(events.map((e) => [e.id, e.title]))} />
        : <Empty title="Aucun dossier ouvert" admin={profile?.role === 'admin' ? '/admin/media' : undefined}>Un contenu n’apparaît ici que s’il a une catégorie de dossier ET que l’accord des personnes visibles est confirmé dans l’administration.</Empty>}
    </div>
  );
}
