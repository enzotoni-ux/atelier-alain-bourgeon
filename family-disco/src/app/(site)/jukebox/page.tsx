import { Jukebox } from '@/components/Jukebox';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getSession, getTexts } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Track } from '@/lib/types';

export default async function JukeboxPage({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  const [events, t, { profile }] = await Promise.all([getEvents(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const { data } = await sb.from('tracks').select('*').order('decade').order('title');
  const tracks = (data ?? []) as Track[];
  return (
    <div className="page">
      <PageHead kicker="Rétro" title="Le jukebox familial" intro={t['jukebox.intro']} />
      {tracks.length ? <Jukebox tracks={tracks} events={events.map((e) => ({ id: e.id, title: e.title }))} initialEvent={event && events.some((e) => e.id === event) ? event : ''} />
        : <Empty title="Le jukebox est vide" admin={profile?.role === 'admin' ? '/admin/tracks' : undefined}>Seuls des liens YouTube, Spotify ou Deezer (intégrations officielles) peuvent être ajoutés. Aucune lecture automatique.</Empty>}
    </div>
  );
}
