-- ============================================================
-- MUSUBI 結び Hackathon — registrations schema
-- Run once in Supabase SQL Editor (or via a migration).
-- Registrations are the only public write: RLS lets anyone
-- INSERT a row (the form), but nobody can SELECT rows with the
-- anon key — organisers read them in the Supabase dashboard.
-- ============================================================

create table public.musubi_registrations (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  full_name text not null check (char_length(btrim(full_name)) >= 2),
  email text not null unique check (email like '%@%.%'),
  phone text default '',
  track text not null,
  team_size text not null check (
    team_size in (
      'Solo — match me into a team',
      'Team of 2',
      'Team of 3',
      'Team of 4'
    )
  ),
  team_name text default '',
  dietary_preference text not null default 'Vegetarian'
    check (dietary_preference in ('Vegetarian', 'Non-vegetarian', 'Vegan')),
  why text default '',
  confirmation_email_sent_at timestamptz default null,
  created_at timestamptz not null default now()
);

alter table public.musubi_registrations enable row level security;

create policy "Anyone can register" on public.musubi_registrations
  for insert to anon with check (true);

create policy "Anyone can register (auth)" on public.musubi_registrations
  for insert to authenticated with check (true);

create index musubi_registrations_email_idx
  on public.musubi_registrations (email);
create index musubi_registrations_created_idx
  on public.musubi_registrations (created_at desc);

-- Safe public counter for the "N hackers registered" badge.
-- Security definer: counts rows without exposing any personal data.
create or replace function public.registration_count()
returns bigint
language sql
security definer
set search_path = public
as $$
  select count(*) from public.musubi_registrations;
$$;
