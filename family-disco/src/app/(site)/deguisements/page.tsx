import { Museum } from '@/components/Museum';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getMedia, getPeople, getSession, getTexts } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { VoteCategory } from '@/lib/types';

export default async function Deguisements() {
  const [items, people, events, t, { profile }] = await Promise.all([getMedia({ costumes: true, sources: ['album'] }), getPeople(), getEvents(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const { data: cats } = await sb.from('vote_categories').select('*').eq('scope', 'costume').eq('target', 'media').order('sort');
  return (
    <div className="page">
      <PageHead kicker="Le musée des déguisements" title="Les déguisements" intro={t['deguisements.intro']} />
      {items.length
        ? <Museum items={items} names={Object.fromEntries(people.map((p) => [p.id, p.first_name]))} eventTitles={Object.fromEntries(events.map((e) => [e.id, e.title]))} categories={(cats ?? []) as VoteCategory[]} />
        : <Empty title="Le musée est vide" admin={profile?.role === 'admin' ? '/admin/media' : undefined}>Une photo apparaît ici dès qu’un « déguisement » est renseigné sur ses informations dans l’administration.</Empty>}
    </div>
  );
}
