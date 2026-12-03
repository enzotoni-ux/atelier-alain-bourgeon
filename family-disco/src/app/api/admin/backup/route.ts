import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const TABLES = ['profiles', 'people', 'events', 'event_participants', 'media', 'media_people', 'favorites', 'removal_requests', 'vote_categories', 'votes', 'quiz_questions', 'quiz_scores',
  'memories', 'parties', 'party_rsvps', 'party_theme_options', 'party_theme_votes', 'party_ideas', 'party_tracks', 'tracks', 'site_texts'];

/** Sauvegarde JSON de tous les contenus + liens temporaires (24 h) vers les fichiers. Réservé aux administrateurs. */
export async function GET() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new NextResponse('Non connecté', { status: 401 });
  const { data: me } = await sb.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (me?.role !== 'admin') return new NextResponse('Réservé aux administrateurs', { status: 403 });

  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), version: 1 };
  for (const t of TABLES) {
    const { data, error } = await sb.from(t).select('*').limit(50000);
    out[t] = error ? { error: error.message } : data;
  }
  const media = (out.media as { id: string; path: string; display_path: string | null; thumb_path: string | null }[]) ?? [];
  const paths = [...new Set(media.flatMap((m) => [m.path, m.display_path, m.thumb_path]).filter(Boolean) as string[])];
  const files: { path: string; url: string }[] = [];
  for (let i = 0; i < paths.length; i += 500) {
    const { data } = await sb.storage.from('media').createSignedUrls(paths.slice(i, i + 500), 86400);
    (data ?? []).forEach((d) => d.signedUrl && files.push({ path: d.path ?? '', url: d.signedUrl }));
  }
  out.files_expire_in = '24 heures : téléchargez les fichiers listés ci-dessous (clé `files`) avant expiration.';
  out.files = files;
  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(out, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="family-disco-sauvegarde-${stamp}.json"`, 'Cache-Control': 'no-store' } });
}
