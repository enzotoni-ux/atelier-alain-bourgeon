import { Parties, type PartyView } from '@/components/Parties';
import { Empty, PageHead } from '@/components/ui';
import { getSession, getTexts } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Party } from '@/lib/types';

export default async function Fetes() {
  const [t, { profile }] = await Promise.all([getTexts(), getSession()]);
  const sb = await supabaseServer();
  const since = new Date(Date.now() - 86400000).toISOString();
  const { data: ps } = await sb.from('parties').select('*').gte('starts_at', since).order('starts_at');
  const parties = (ps ?? []) as Party[]; const ids = parties.map((p) => p.id);
  const none = Promise.resolve({ data: [] as never[] });
  const [rs, os, vs, is, ts, pr] = await Promise.all([
    ids.length ? sb.from('party_rsvps').select('party_id,profile_id,status') : none, ids.length ? sb.from('party_theme_options').select('id,party_id,label') : none,
    ids.length ? sb.from('party_theme_votes').select('party_id,voter_id,option_id') : none, ids.length ? sb.from('party_ideas').select('id,party_id,body') : none,
    ids.length ? sb.from('party_tracks').select('id,party_id,title,url') : none, sb.from('profiles').select('id,display_name'),
  ]);
  const name = new Map((pr.data ?? []).map((p: { id: string; display_name: string | null }) => [p.id, p.display_name ?? 'Un membre']));
  const me = profile!.id;
  const views: PartyView[] = parties.map((p) => {
    const r = (rs.data ?? []).filter((x: { party_id: string }) => x.party_id === p.id) as { profile_id: string; status: string }[];
    const votes = (vs.data ?? []).filter((x: { party_id: string }) => x.party_id === p.id) as { voter_id: string; option_id: string }[];
    return {
      ...p, rsvp: { yes: r.filter((x) => x.status === 'yes').map((x) => name.get(x.profile_id)!), maybe: r.filter((x) => x.status === 'maybe').length, no: r.filter((x) => x.status === 'no').length, mine: r.find((x) => x.profile_id === me)?.status ?? null },
      options: (os.data ?? []).filter((o: { party_id: string }) => o.party_id === p.id).map((o: { id: string; label: string }) => ({ id: o.id, label: o.label, votes: votes.filter((v) => v.option_id === o.id).length })),
      myVote: votes.find((v) => v.voter_id === me)?.option_id ?? null,
      ideas: (is.data ?? []).filter((x: { party_id: string }) => x.party_id === p.id), tracks: (ts.data ?? []).filter((x: { party_id: string }) => x.party_id === p.id),
    };
  });
  return (
    <div className="page">
      <PageHead kicker="Invitations" title="Les prochaines fêtes" intro={t['fetes.intro']} />
      {views.length ? <Parties parties={views} /> : <Empty title="Aucune fête annoncée" admin={profile?.role === 'admin' ? '/admin/parties' : undefined}>Date, lieu et thème sont publiés par l’administrateur.</Empty>}
    </div>
  );
}
