import { Casting, type CastCard } from '@/components/Casting';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getPeople, getSession, getTexts, signMedia } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Media } from '@/lib/types';

export default async function Famille() {
  const [people, events, t, { profile }] = await Promise.all([getPeople(), getEvents(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const [{ data: tags }, { data: parts }] = await Promise.all([
    sb.from('media_people').select('person_id, media(*)').limit(600),
    sb.from('event_participants').select('event_id,person_id'),
  ]);
  const portraitIds = people.map((p) => p.portrait_media_id).filter(Boolean) as string[];
  const { data: portraits } = portraitIds.length ? await sb.from('media').select('*').in('id', portraitIds) : { data: [] as Media[] };
  type Row = { person_id: string; media: Media | Media[] | null };
  const rows = ((tags ?? []) as unknown as Row[]).map((r) => ({ pid: r.person_id, m: Array.isArray(r.media) ? r.media[0] : r.media })).filter((r) => r.m && r.m.kind === 'photo' && !r.m.removed);
  const signed = await signMedia([...new Map([...rows.map((r) => r.m!), ...((portraits ?? []) as Media[])].map((m) => [m.id, m])).values()]);
  const byId = new Map(signed.map((m) => [m.id, m]));
  const evTitle = Object.fromEntries(events.map((e) => [e.id, e.title]));
  const cards: CastCard[] = people.map((p) => ({
    id: p.id, name: p.first_name, nickname: p.nickname, costume: p.signature_costume, anecdote: p.anecdote,
    portrait: p.portrait_media_id ? byId.get(p.portrait_media_id)?.displayUrl : undefined,
    gallery: rows.filter((r) => r.pid === p.id).slice(0, 8).map((r) => byId.get(r.m!.id)!).filter(Boolean),
    events: (parts ?? []).filter((x) => x.person_id === p.id).map((x) => evTitle[x.event_id]).filter(Boolean),
  }));
  const names = Object.fromEntries(people.map((p) => [p.id, p.first_name]));
  return (
    <div className="page">
      <PageHead kicker="Le casting officiel" title="La famille" intro={t['famille.intro']} />
      {cards.length ? <Casting cards={cards} names={names} eventTitles={evTitle} />
        : <Empty title="Le casting est vide" admin={profile?.role === 'admin' ? '/admin/people' : undefined}>Prénoms, surnoms et anecdotes sont saisis par l’administrateur : rien n’est inventé.</Empty>}
    </div>
  );
}
