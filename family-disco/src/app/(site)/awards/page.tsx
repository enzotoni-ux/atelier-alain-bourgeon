import { Awards, type Cand } from '@/components/Awards';
import { Empty, PageHead } from '@/components/ui';
import { getMedia, getPeople, getSession, getTexts } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { VoteCategory } from '@/lib/types';

export default async function AwardsPage() {
  const [people, t, { profile }] = await Promise.all([getPeople(), getTexts(), getSession()]);
  const sb = await supabaseServer();
  const [{ data: cats }, { data: mine }] = await Promise.all([sb.from('vote_categories').select('*').eq('scope', 'award').order('sort'), sb.from('votes').select('category_id,media_id,person_id')]);
  const categories = (cats ?? []) as VoteCategory[];
  const photos = categories.some((c) => c.target === 'media') ? await getMedia({ kind: 'photo', sources: ['album'], limit: 300 }) : [];
  const own = Object.fromEntries((mine ?? []).map((v: { category_id: string; media_id: string | null; person_id: string | null }) => [v.category_id, (v.media_id ?? v.person_id) as string]));
  const pCand: Cand[] = people.map((p) => ({ id: p.id, label: p.first_name }));
  const mCand: Cand[] = photos.map((m) => ({ id: m.id, label: m.costume_label ?? m.title ?? 'Photo', img: m.thumbUrl }));
  return (
    <div className="page">
      <PageHead kicker="La cérémonie" title="Disco Awards" intro={t['awards.intro']} />
      {categories.length ? <Awards categories={categories} people={pCand} photos={mCand} mine={own} />
        : <Empty title="Aucune catégorie" admin={profile?.role === 'admin' ? '/admin/votes' : undefined}>L’administrateur crée les catégories (Roi du dancefloor, Reine du disco…) et ouvre les votes.</Empty>}
    </div>
  );
}
