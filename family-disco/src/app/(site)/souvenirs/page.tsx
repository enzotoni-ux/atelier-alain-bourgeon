import { MemoryBox, type Mem } from '@/components/MemoryBox';
import { PageHead } from '@/components/ui';
import { getSession, getTexts, signMedia } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Media } from '@/lib/types';

export default async function Souvenirs() {
  const [{ profile }, t] = await Promise.all([getSession(), getTexts()]);
  const sb = await supabaseServer();
  const { data } = await sb.from('memories').select('id,kind,body,created_at,media(*),profiles(display_name)').eq('removed', false).order('created_at', { ascending: false }).limit(200);
  type Row = { id: string; kind: Mem['kind']; body: string; created_at: string; media: Media | Media[] | null; profiles: { display_name: string | null } | { display_name: string | null }[] | null };
  const rows = (data ?? []) as unknown as Row[];
  const medias = await signMedia(rows.map((r) => (Array.isArray(r.media) ? r.media[0] : r.media)).filter(Boolean) as Media[]);
  const byId = new Map(medias.map((m) => [m.id, m]));
  const memories: Mem[] = rows.map((r) => {
    const m = Array.isArray(r.media) ? r.media[0] : r.media; const p = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
    return { id: r.id, kind: r.kind, body: r.body, date: r.created_at, author: p?.display_name ?? 'Un membre', media: m ? byId.get(m.id) : undefined };
  });
  return (
    <div className="page warm">
      <PageHead kicker="Plus intime" title="La boîte à souvenirs" intro={t['souvenirs.intro']} />
      <MemoryBox memories={memories} canPost={!!profile?.can_upload || profile?.role === 'admin'} uid={profile!.id} />
    </div>
  );
}
