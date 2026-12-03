import 'server-only';
import { cache } from 'react';
import { isConfigured } from './env';
import { supabaseServer } from './supabase/server';
import { DEFAULT_TEXTS } from './texts';
import type { Event, Media, Person, Profile } from './types';

export const getSession = cache(async (): Promise<{ profile: Profile | null; configured: boolean }> => {
  if (!isConfigured) return { profile: null, configured: false };
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { profile: null, configured: true };
  const { data } = await sb.from('profiles').select('id,email,display_name,role,can_upload').eq('id', user.id).maybeSingle();
  return { profile: (data as Profile) ?? null, configured: true };
});

export const getTexts = cache(async (): Promise<Record<string, string>> => {
  if (!isConfigured) return DEFAULT_TEXTS;
  const sb = await supabaseServer();
  const { data } = await sb.from('site_texts').select('key,value');
  const out = { ...DEFAULT_TEXTS };
  for (const r of data ?? []) if (r.value) out[r.key] = r.value;
  return out;
});

/** Ajoute des liens temporaires (1 h) aux médias. Les fichiers restent dans un bucket privé. */
export async function signMedia(rows: Media[]): Promise<Media[]> {
  if (!rows.length) return rows;
  const sb = await supabaseServer();
  const paths = new Set<string>();
  rows.forEach((m) => [m.path, m.display_path, m.thumb_path].forEach((p) => p && paths.add(p)));
  const { data } = await sb.storage.from('media').createSignedUrls([...paths], 3600);
  const map = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return rows.map((m) => ({
    ...m,
    url: map.get(m.path) ?? undefined,
    displayUrl: (m.display_path && map.get(m.display_path)) || map.get(m.path) || undefined,
    thumbUrl: (m.thumb_path && map.get(m.thumb_path)) || (m.kind === 'photo' ? map.get(m.path) : undefined) || undefined,
  }));
}

export async function getPeople(): Promise<Person[]> {
  if (!isConfigured) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from('people').select('*').order('sort').order('first_name');
  return (data as Person[]) ?? [];
}

export async function getEvents(): Promise<Event[]> {
  if (!isConfigured) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from('events').select('*').order('event_date', { ascending: false });
  return (data as Event[]) ?? [];
}

type MediaQuery = { eventId?: string; kind?: 'photo' | 'video'; limit?: number; dossiers?: boolean; costumes?: boolean; sources?: string[] };
/** Médias visibles par le membre (la RLS filtre déjà les retraits et le photobooth non partagé). */
export async function getMedia(q: MediaQuery = {}): Promise<Media[]> {
  if (!isConfigured) return [];
  const sb = await supabaseServer();
  let query = sb.from('media').select('*, media_people(person_id)').order('created_at', { ascending: false });
  if (q.eventId) query = query.eq('event_id', q.eventId);
  if (q.kind) query = query.eq('kind', q.kind);
  if (q.dossiers) query = query.not('dossier_category', 'is', null).eq('consent_confirmed', true);
  if (q.costumes) query = query.eq('kind', 'photo').not('costume_label', 'is', null);
  if (q.sources) query = query.in('source', q.sources);
  if (q.limit) query = query.limit(q.limit);
  const { data } = await query;
  const rows = ((data ?? []) as (Media & { media_people: { person_id: string }[] })[]).map(({ media_people, ...m }) => ({
    ...m, people: media_people.map((x) => x.person_id),
  }));
  return signMedia(rows);
}

export async function mediaCounts(): Promise<Record<string, { photos: number; videos: number }>> {
  if (!isConfigured) return {};
  const sb = await supabaseServer();
  const { data } = await sb.from('media').select('event_id,kind').not('event_id', 'is', null).eq('source', 'album');
  const out: Record<string, { photos: number; videos: number }> = {};
  for (const r of data ?? []) {
    const c = (out[r.event_id] ??= { photos: 0, videos: 0 });
    if (r.kind === 'video') c.videos++; else c.photos++;
  }
  return out;
}
