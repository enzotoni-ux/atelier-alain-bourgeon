-- AB NOVA — Family Disco Club : schéma, RLS, stockage privé.
-- À exécuter dans Supabase > SQL Editor (ou `supabase db push`).
-- Pré-requis dashboard : Authentication > Providers > Email : désactiver "Allow new users to sign up".

create extension if not exists "pgcrypto";

-- ───────── Profils (un par compte invité) ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'member' check (role in ('admin','member')),
  can_upload boolean not null default false,
  created_at timestamptz not null default now()
);

-- Seuls les comptes INVITÉS (invited_at renseigné) obtiennent un profil. Même si les inscriptions
-- publiques étaient ouvertes par erreur, un inconnu n'aurait aucun profil donc aucun accès (RLS).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.invited_at is not null then
    insert into public.profiles (id, email, display_name)
    values (new.id, new.email, split_part(new.email,'@',1))
    on conflict (id) do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid()) $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;
create function public.can_upload() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid() and (can_upload or role = 'admin')) $$;

-- ───────── Contenu ─────────
create table public.site_texts (key text primary key, value text not null default '');

create table public.people (            -- le casting : saisi par l'admin, rien n'est pré-rempli
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  nickname text,
  signature_costume text,
  anecdote text,
  portrait_media_id uuid,
  profile_id uuid references public.profiles(id) on delete set null,
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.events (            -- les soirées passées
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  theme text,
  description text,
  location text,
  cover_media_id uuid,
  playlist_url text,
  created_at timestamptz not null default now()
);
create table public.event_participants (
  event_id uuid references public.events(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  primary key (event_id, person_id)
);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo','video')),
  source text not null default 'album' check (source in ('album','photobooth','memory')),
  event_id uuid references public.events(id) on delete set null,
  path text not null,
  display_path text,
  thumb_path text,
  title text,
  caption text,
  costume_label text,
  dossier_category text check (dossier_category in ('fous-rires','choregraphies','poses','deguisements-inattendus','moments-cultes')),
  consent_confirmed boolean not null default false,   -- obligatoire pour apparaître dans les Dossiers
  shared boolean not null default true,               -- photobooth : partagé dans l'espace familial
  removed boolean not null default false,             -- retrait sur demande (masqué des membres)
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.media (event_id);
create table public.media_people (
  media_id uuid references public.media(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  primary key (media_id, person_id)
);
alter table public.people add constraint people_portrait_fk foreign key (portrait_media_id) references public.media(id) on delete set null;
alter table public.events add constraint events_cover_fk foreign key (cover_media_id) references public.media(id) on delete set null;

create table public.favorites (
  profile_id uuid references public.profiles(id) on delete cascade,
  media_id uuid references public.media(id) on delete cascade,
  primary key (profile_id, media_id)
);
create table public.removal_requests (
  id uuid primary key default gen_random_uuid(),
  media_id uuid references public.media(id) on delete cascade,
  requested_by uuid references public.profiles(id) on delete set null default auth.uid(),
  note text,
  status text not null default 'open' check (status in ('open','done','rejected')),
  created_at timestamptz not null default now()
);

-- Votes (déguisements & awards)
create table public.vote_categories (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('costume','award')),
  target text not null default 'media' check (target in ('media','person')),
  label text not null,
  is_open boolean not null default true,
  sort int not null default 0
);
create table public.votes (
  category_id uuid references public.vote_categories(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  media_id uuid references public.media(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (category_id, voter_id),
  check ((media_id is not null) <> (person_id is not null))
);
create function public.vote_results(cat uuid)
returns table (media_id uuid, person_id uuid, votes bigint)
language sql stable security definer set search_path = public as $$
  select v.media_id, v.person_id, count(*) from public.votes v
  where v.category_id = cat and public.is_member() group by 1,2 order by 3 desc
$$;

-- Quiz
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  prompt text not null,
  media_id uuid references public.media(id) on delete set null,
  options jsonb not null check (jsonb_typeof(options) = 'array'),
  answer_index int not null,
  created_at timestamptz not null default now()
);
create table public.quiz_scores (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  score int not null, correct int not null, total int not null,
  created_at timestamptz not null default now()
);
-- Score calculé côté serveur à partir des réponses : le client ne peut pas inventer son score.
create function public.submit_quiz(answers jsonb)   -- [{"q":"<uuid>","a":<int>,"ms":<int>}]
returns table (score int, correct int, total int)
language plpgsql security definer set search_path = public as $$
declare r record; s int := 0; c int := 0; t int := 0; qa int; qms int;
begin
  if not public.is_member() then raise exception 'forbidden'; end if;
  for r in select * from jsonb_to_recordset(answers) as x(q uuid, a int, ms int) loop
    select answer_index into qa from public.quiz_questions where id = r.q;
    if found then
      t := t + 1;
      if r.a = qa then
        c := c + 1; qms := greatest(0, least(coalesce(r.ms, 20000), 20000));
        s := s + 100 + ((20000 - qms) / 400);
      end if;
    end if;
  end loop;
  insert into public.quiz_scores (profile_id, score, correct, total) values (auth.uid(), s, c, t);
  return query select s, c, t;
end $$;
create function public.quiz_leaderboard()
returns table (display_name text, best int, plays bigint)
language sql stable security definer set search_path = public as $$
  select p.display_name, max(q.score), count(*) from public.quiz_scores q
  join public.profiles p on p.id = q.profile_id where public.is_member()
  group by p.display_name order by 2 desc limit 20
$$;

-- Boîte à souvenirs
create table public.memories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  kind text not null default 'souvenir' check (kind in ('souvenir','anecdote','message')),
  body text not null,
  media_id uuid references public.media(id) on delete set null,
  removed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Prochaines fêtes
create table public.parties (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  location text,
  theme text,
  info text,
  created_at timestamptz not null default now()
);
create table public.party_rsvps (
  party_id uuid references public.parties(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  status text not null check (status in ('yes','maybe','no')),
  primary key (party_id, profile_id)
);
create table public.party_theme_options (
  id uuid primary key default gen_random_uuid(),
  party_id uuid references public.parties(id) on delete cascade,
  label text not null,
  proposed_by uuid references public.profiles(id) on delete set null default auth.uid()
);
create table public.party_theme_votes (
  party_id uuid references public.parties(id) on delete cascade,
  voter_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  option_id uuid references public.party_theme_options(id) on delete cascade,
  primary key (party_id, voter_id)
);
create table public.party_ideas (        -- suggestions de déguisements
  id uuid primary key default gen_random_uuid(),
  party_id uuid references public.parties(id) on delete cascade,
  body text not null,
  author_id uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.party_tracks (       -- playlist collaborative (liens autorisés uniquement)
  id uuid primary key default gen_random_uuid(),
  party_id uuid references public.parties(id) on delete cascade,
  title text not null,
  url text not null,
  added_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- Jukebox
create table public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text,
  decade text not null default 'autre' check (decade in ('70s','80s','90s','autre')),
  url text not null,
  event_id uuid references public.events(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────── RLS ─────────
do $$ declare t text; begin
  foreach t in array array['profiles','site_texts','people','events','event_participants','media','media_people','favorites',
    'removal_requests','vote_categories','votes','quiz_questions','quiz_scores','memories','parties','party_rsvps',
    'party_theme_options','party_theme_votes','party_ideas','party_tracks','tracks'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop; end $$;

-- Lecture membre + écriture admin pour le contenu éditorial
do $$ declare t text; begin
  foreach t in array array['site_texts','people','events','event_participants','media_people','vote_categories',
    'quiz_questions','parties','tracks'] loop
    execute format('create policy "member read" on public.%I for select using (public.is_member())', t);
    execute format('create policy "admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop; end $$;

create policy "profiles read" on public.profiles for select using (public.is_member());
create policy "profiles admin" on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy "profiles self name" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid())
              and can_upload = (select can_upload from public.profiles where id = auth.uid()));

create policy "media read" on public.media for select using (
  public.is_admin() or (public.is_member() and not removed and (source <> 'photobooth' or shared or created_by = auth.uid())));
create policy "media admin" on public.media for all using (public.is_admin()) with check (public.is_admin());
create policy "media upload" on public.media for insert with check (
  public.can_upload() and created_by = auth.uid() and path like ('u/' || auth.uid()::text || '/%') and source in ('photobooth','memory'));
create policy "media own update" on public.media for update using (created_by = auth.uid() and source = 'photobooth')
  with check (created_by = auth.uid() and source = 'photobooth');

create policy "favorites own" on public.favorites for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "removal create" on public.removal_requests for insert with check (public.is_member() and requested_by = auth.uid());
create policy "removal read own" on public.removal_requests for select using (requested_by = auth.uid() or public.is_admin());
create policy "removal admin" on public.removal_requests for update using (public.is_admin()) with check (public.is_admin());
create policy "removal admin del" on public.removal_requests for delete using (public.is_admin());

create policy "votes own" on public.votes for select using (voter_id = auth.uid() or public.is_admin());
create policy "votes insert" on public.votes for insert with check (voter_id = auth.uid() and
  exists (select 1 from public.vote_categories c where c.id = category_id and c.is_open));
create policy "votes update" on public.votes for update using (voter_id = auth.uid()) with check (voter_id = auth.uid() and
  exists (select 1 from public.vote_categories c where c.id = category_id and c.is_open));
create policy "votes delete" on public.votes for delete using (voter_id = auth.uid() or public.is_admin());

create policy "scores own" on public.quiz_scores for select using (profile_id = auth.uid() or public.is_admin());
create policy "scores admin del" on public.quiz_scores for delete using (public.is_admin());

create policy "memories read" on public.memories for select using (public.is_admin() or (public.is_member() and not removed));
create policy "memories insert" on public.memories for insert with check (public.can_upload() and author_id = auth.uid());
create policy "memories admin" on public.memories for all using (public.is_admin()) with check (public.is_admin());

create policy "rsvp read" on public.party_rsvps for select using (public.is_member());
create policy "rsvp own" on public.party_rsvps for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "options read" on public.party_theme_options for select using (public.is_member());
create policy "options insert" on public.party_theme_options for insert with check (public.is_member() and proposed_by = auth.uid());
create policy "options admin" on public.party_theme_options for all using (public.is_admin()) with check (public.is_admin());
create policy "tvotes read" on public.party_theme_votes for select using (public.is_member());
create policy "tvotes own" on public.party_theme_votes for all using (voter_id = auth.uid()) with check (voter_id = auth.uid());
create policy "ideas read" on public.party_ideas for select using (public.is_member());
create policy "ideas insert" on public.party_ideas for insert with check (public.is_member() and author_id = auth.uid());
create policy "ideas admin" on public.party_ideas for delete using (public.is_admin());
create policy "ptracks read" on public.party_tracks for select using (public.is_member());
create policy "ptracks insert" on public.party_tracks for insert with check (public.is_member() and added_by = auth.uid());
create policy "ptracks admin" on public.party_tracks for delete using (public.is_admin());

-- ───────── Stockage privé ─────────
insert into storage.buckets (id, name, public, file_size_limit)
values ('media', 'media', false, 52428800) on conflict (id) do update set public = false;

create policy "media bucket read" on storage.objects for select using (bucket_id = 'media' and public.is_member());
create policy "media bucket admin" on storage.objects for all using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());
create policy "media bucket own upload" on storage.objects for insert with check (
  bucket_id = 'media' and public.can_upload() and name like ('u/' || auth.uid()::text || '/%'));
create policy "media bucket own delete" on storage.objects for delete using (
  bucket_id = 'media' and name like ('u/' || auth.uid()::text || '/%'));

-- Favoris : compteurs agrégés (sans révéler qui a aimé quoi) → rubrique « Les meilleurs moments »
create function public.favorite_counts() returns table (media_id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select f.media_id, count(*) from public.favorites f
  join public.media m on m.id = f.media_id and not m.removed
  where public.is_member() group by 1
$$;
