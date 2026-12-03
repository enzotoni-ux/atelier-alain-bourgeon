import { Quiz, type Q } from '@/components/Quiz';
import { Empty, PageHead } from '@/components/ui';
import { getSession, getTexts, signMedia } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Media } from '@/lib/types';

export default async function QuizPage() {
  const [t, { profile }] = await Promise.all([getTexts(), getSession()]);
  const sb = await supabaseServer();
  const [{ data: qs }, { data: board }] = await Promise.all([sb.from('quiz_questions').select('id,prompt,options,answer_index,media(*)'), sb.rpc('quiz_leaderboard')]);
  type Row = { id: string; prompt: string; options: string[]; answer_index: number; media: Media | Media[] | null };
  const rows = (qs ?? []) as unknown as Row[];
  const signed = await signMedia(rows.map((r) => (Array.isArray(r.media) ? r.media[0] : r.media)).filter((m): m is Media => !!m && m.kind === 'photo'));
  const byId = new Map(signed.map((m) => [m.id, m]));
  const questions: Q[] = rows.map((r) => { const m = Array.isArray(r.media) ? r.media[0] : r.media; return { id: r.id, prompt: r.prompt, options: r.options, answer: r.answer_index, image: m ? byId.get(m.id)?.displayUrl : undefined }; });
  return (
    <div className="page">
      <PageHead kicker="Le jeu" title="Le quiz familial" intro={t['quiz.intro']} />
      {questions.length ? <Quiz questions={questions} board={board ?? []} />
        : <Empty title="Aucune question" admin={profile?.role === 'admin' ? '/admin/quiz' : undefined}>Les questions sont créées par l’administrateur à partir des vrais souvenirs de la famille.</Empty>}
    </div>
  );
}
