import { Timeline, type Card } from '@/components/Timeline';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getPeople, getSession, getTexts, mediaCounts, signMedia } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Media } from '@/lib/types';

export default async function Soirees() {
  const [events, people, counts, t, { profile }] = await Promise.all([getEvents(), getPeople(), mediaCounts(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const coverIds = events.map((e) => e.cover_media_id).filter(Boolean) as string[];
  const [{ data: covers }, { data: parts }] = await Promise.all([
    coverIds.length ? sb.from('media').select('*').in('id', coverIds) : Promise.resolve({ data: [] as Media[] }),
    sb.from('event_participants').select('event_id,person_id'),
  ]);
  const signed = await signMedia((covers ?? []) as Media[]);
  const coverUrl = new Map(signed.map((m) => [m.id, m.thumbUrl]));
  const cards: Card[] = events.map((e) => ({
    id: e.id, title: e.title, date: e.event_date, theme: e.theme, description: e.description,
    cover: e.cover_media_id ? coverUrl.get(e.cover_media_id) : undefined,
    photos: counts[e.id]?.photos ?? 0, videos: counts[e.id]?.videos ?? 0,
    people: (parts ?? []).filter((p) => p.event_id === e.id).map((p) => p.person_id),
  }));
  return (
    <div className="page">
      <PageHead kicker="Machine à remonter le temps" title="Nos soirées" intro={t['soirees.intro']} />
      {cards.length ? <Timeline cards={cards} people={people.map((p) => ({ id: p.id, name: p.first_name }))} />
        : <Empty title="Aucune soirée pour l’instant" admin={profile?.role === 'admin' ? '/admin/events' : undefined}>Les soirées sont ajoutées par l’administrateur : date, thème, participants, photos et vidéos.</Empty>}
    </div>
  );
}
