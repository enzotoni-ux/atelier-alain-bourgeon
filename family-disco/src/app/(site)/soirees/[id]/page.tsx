import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Gallery } from '@/components/Gallery';
import { Empty } from '@/components/ui';
import { getMedia, getPeople, getSession } from '@/lib/data';
import { supabaseServer } from '@/lib/supabase/server';
import type { Event } from '@/lib/types';

export default async function Album({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sb = await supabaseServer();
  const { data: ev } = await sb.from('events').select('*').eq('id', id).maybeSingle();
  if (!ev) notFound();
  const e = ev as Event;
  const [media, people, { data: parts }, { profile }] = await Promise.all([
    getMedia({ eventId: id, sources: ['album'] }), getPeople(), sb.from('event_participants').select('person_id').eq('event_id', id), getSession(),
  ]);
  const names = Object.fromEntries(people.map((p) => [p.id, p.first_name]));
  const who = (parts ?? []).map((p) => names[p.person_id]).filter(Boolean);
  const photos = media.filter((m) => m.kind === 'photo'); const videos = media.filter((m) => m.kind === 'video');
  return (
    <div className="page">
      <Link href="/soirees" className="btn small">← Toutes les soirées</Link>
      <header className="album-hero" style={{ marginTop: 16 }}>
        <div className="sub" style={{ color: 'var(--gold)' }}>{new Date(e.event_date).toLocaleDateString('fr-FR', { dateStyle: 'long' })}{e.theme ? ` · ${e.theme}` : ''}</div>
        <h1 className="neon">{e.title}</h1>
        {e.location && <p className="muted">{e.location}</p>}
        {e.description && <p>{e.description}</p>}
        {who.length > 0 && <div className="chips">{who.map((w) => <span key={w} className="chip">{w}</span>)}</div>}
        {e.playlist_url && <p style={{ marginTop: 14 }}><Link className="btn small" href={`/jukebox?event=${e.id}`}>♫ Playlist de la soirée</Link></p>}
      </header>
      {!media.length && <Empty title="Album vide" admin={profile?.role === 'admin' ? '/admin/media' : undefined}>Aucune photo ni vidéo n’a encore été ajoutée à cette soirée.</Empty>}
      {photos.length > 0 && <section><h2>Photos ({photos.length})</h2><Gallery items={photos} names={names} eventTitles={{ [e.id]: e.title }} /></section>}
      {videos.length > 0 && <section style={{ marginTop: 32 }}><h2>Vidéos ({videos.length})</h2><Gallery items={videos} names={names} eventTitles={{ [e.id]: e.title }} /></section>}
    </div>
  );
}
