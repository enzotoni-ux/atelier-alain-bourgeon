import { Cinema } from '@/components/Cinema';
import { Empty, PageHead } from '@/components/ui';
import { getEvents, getMedia, getSession, getTexts } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';

export default async function CinemaPage() {
  const [videos, events, t, { profile }] = await Promise.all([getMedia({ kind: 'video', sources: ['album'] }), getEvents(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const [{ data: counts }, { data: mine }] = await Promise.all([sb.rpc('favorite_counts'), sb.from('favorites').select('media_id')]);
  const groups = events.map((e) => ({ id: e.id, title: e.title, videos: videos.filter((v) => v.event_id === e.id) })).filter((g) => g.videos.length);
  const loose = videos.filter((v) => !v.event_id);
  if (loose.length) groups.push({ id: 'none', title: 'Hors soirée', videos: loose });
  return (
    <div className="page">
      <PageHead kicker="Salle de projection" title="Le cinéma familial" intro={t['cinema.intro']} />
      {videos.length
        ? <Cinema groups={groups} counts={Object.fromEntries((counts ?? []).map((c: { media_id: string; n: number }) => [c.media_id, Number(c.n)]))} favs={(mine ?? []).map((f: { media_id: string }) => f.media_id)} />
        : <Empty title="Aucune vidéo en salle" admin={profile?.role === 'admin' ? '/admin/media' : undefined}>Les vidéos importées dans l’administration apparaissent ici sous forme d’affiches.</Empty>}
    </div>
  );
}
