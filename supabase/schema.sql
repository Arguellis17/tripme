-- TripMe — Supabase schema
-- Run this once in the Supabase SQL Editor (Dashboard → SQL → New query).
-- Safe to re-run: every object is created with IF NOT EXISTS / DROP … IF EXISTS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- A diary is the shared notebook. Both sisters are members of the same diary,
-- so everything one writes is visible to the other.
create table if not exists public.diaries (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.diary_members (
  diary_id uuid not null references public.diaries (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (diary_id, user_id)
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  diary_id uuid not null references public.diaries (id) on delete cascade,
  title text not null,
  location text not null,
  notes text not null default '',
  best_season text not null default '',
  status text not null default 'Pendiente' check (status in ('Pendiente', 'Cumplido')),
  completed_at timestamptz,
  photo_url text,
  photo_note text not null default '',
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists trips_diary_created_idx
  on public.trips (diary_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Realtime: publica los cambios de `trips` (INSERT / UPDATE / DELETE) para
-- que todos los dispositivos abiertos se actualicen sin recargar.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'trips'
  ) then
    alter publication supabase_realtime add table public.trips;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Membership helper (security definer avoids recursive RLS lookups)
-- ---------------------------------------------------------------------------

create or replace function public.is_diary_member(target_diary uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.diary_members
    where diary_id = target_diary
      and user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.diaries enable row level security;
alter table public.diary_members enable row level security;
alter table public.trips enable row level security;

drop policy if exists "members read their diaries" on public.diaries;
create policy "members read their diaries"
  on public.diaries for select to authenticated
  using (public.is_diary_member(id));

drop policy if exists "users read their own membership" on public.diary_members;
create policy "users read their own membership"
  on public.diary_members for select to authenticated
  using (user_id = auth.uid() or public.is_diary_member(diary_id));

drop policy if exists "members read trips" on public.trips;
create policy "members read trips"
  on public.trips for select to authenticated
  using (public.is_diary_member(diary_id));

drop policy if exists "members create trips" on public.trips;
create policy "members create trips"
  on public.trips for insert to authenticated
  with check (public.is_diary_member(diary_id));

drop policy if exists "members update trips" on public.trips;
create policy "members update trips"
  on public.trips for update to authenticated
  using (public.is_diary_member(diary_id))
  with check (public.is_diary_member(diary_id));

drop policy if exists "members delete trips" on public.trips;
create policy "members delete trips"
  on public.trips for delete to authenticated
  using (public.is_diary_member(diary_id));

-- ---------------------------------------------------------------------------
-- Default diary + auto-join on signup
-- ---------------------------------------------------------------------------

insert into public.diaries (slug, name)
values ('nuestro-diario', 'Nuestro diario de viajes')
on conflict (slug) do nothing;

create or replace function public.add_user_to_default_diary()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.diary_members (diary_id, user_id)
  select d.id, new.id
  from public.diaries d
  where d.slug = 'nuestro-diario'
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.add_user_to_default_diary();

-- ---------------------------------------------------------------------------
-- Photo storage
-- ---------------------------------------------------------------------------

-- Public bucket: files are served by unguessable URL. Writes stay authenticated.
insert into storage.buckets (id, name, public)
values ('trip-photos', 'trip-photos', true)
on conflict (id) do nothing;

drop policy if exists "authenticated upload trip photos" on storage.objects;
create policy "authenticated upload trip photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'trip-photos');

drop policy if exists "authenticated update trip photos" on storage.objects;
create policy "authenticated update trip photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'trip-photos');

drop policy if exists "authenticated delete trip photos" on storage.objects;
create policy "authenticated delete trip photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'trip-photos');

-- ---------------------------------------------------------------------------
-- Optional: seed the five starter trips into the default diary
-- (only runs when the diary still has no trips)
-- ---------------------------------------------------------------------------

insert into public.trips
  (diary_id, title, location, notes, best_season, status, completed_at, created_at)
select
  d.id,
  v.title,
  v.location,
  v.notes,
  v.best_season,
  v.status,
  v.completed_at,
  v.created_at
from public.diaries d
cross join (values
  (
    'Ruta por Baviera y Neuschwanstein',
    'Alemania',
    'Recorrer Füssen, subir al mirador Marienbrücke y brindar con pretzels recién horneados y Käsespätzle casero.',
    'Septiembre – Octubre',
    'Pendiente',
    null::timestamptz,
    '2026-12-01T10:00:00Z'::timestamptz
  ),
  (
    'Canales de Speicherstadt y Elbphilharmonie',
    'Alemania',
    'Pasear al atardecer entre ladrillos rojos junto al Elba, probar Franzbrötchen de canela y escuchar música en la plaza panorámica.',
    'Mayo – Septiembre',
    'Pendiente',
    null::timestamptz,
    '2026-12-02T10:00:00Z'::timestamptz
  ),
  (
    'Tranvía por Alfama y atardecer en Lisboa',
    'Europa',
    'Subir a los miradores de Santa Luzia, escuchar fado en una taberna pequeña y desayunar pastéis de nata tibios en Belém.',
    'Abril – Junio',
    'Pendiente',
    null::timestamptz,
    '2026-12-03T10:00:00Z'::timestamptz
  ),
  (
    'Valle del Cocora y pueblos del Quindío',
    'Colombia',
    'Caminar entre palmas de cera en Salento, hacer cata de café de origen en una finca familiar y almorzar trucha con patacón.',
    'Enero – Marzo',
    'Pendiente',
    null::timestamptz,
    '2026-12-04T10:00:00Z'::timestamptz
  ),
  (
    'Murallas, ceviche y brisa en Cartagena',
    'Colombia',
    'Caminar por las calles coloridas de Getsemaní, probar ceviche de mango y ver caer el sol desde las murallas frente al Caribe.',
    'Diciembre – Abril',
    'Cumplido',
    '2026-08-18T18:30:00Z'::timestamptz,
    '2026-12-05T10:00:00Z'::timestamptz
  )
) as v (title, location, notes, best_season, status, completed_at, created_at)
where d.slug = 'nuestro-diario'
  and not exists (
    select 1 from public.trips t where t.diary_id = d.id
  );
