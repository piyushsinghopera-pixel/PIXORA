import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * PIXORA BACKEND LAYER
 * --------------------
 * Modes:
 *  - "local"    (default): auth + projects stored in browser localStorage. Works offline, zero setup.
 *  - "supabase" (cloud):   set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY and the app
 *                          automatically switches to real cloud auth + Postgres + storage.
 *
 * How to connect (2 minutes):
 *  1. Create a free project at https://supabase.com
 *  2. Copy Project URL + anon public key (Project Settings → API)
 *  3. Create a `.env` file in project root:
 *       VITE_SUPABASE_URL=https://xyzcompany.supabase.co
 *       VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
 *  4. In Supabase SQL editor, run the schema from `SUPABASE_SCHEMA` below (or BACKEND_GUIDE.md)
 *  5. Restart `npm run dev` / rebuild. The header badge flips from "Local" to "Cloud".
 */

function env(key: string): string {
  try {
    // Vite exposes import.meta.env
    const v = (import.meta as unknown as { env?: Record<string, string> }).env?.[key];
    return (v || '').trim();
  } catch {
    return '';
  }
}

export const SUPABASE_URL = env('VITE_SUPABASE_URL');
export const SUPABASE_ANON_KEY = env('VITE_SUPABASE_ANON_KEY');

export const BACKEND_MODE: 'local' | 'supabase' =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20 ? 'supabase' : 'local';

export const IS_CLOUD = BACKEND_MODE === 'supabase';

let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!IS_CLOUD) return null;
  if (_client) return _client;
  try {
    _client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    return _client;
  } catch {
    return null;
  }
}

export const ENV_TEMPLATE = `# Pixora cloud backend (.env in project root)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`;

export const SUPABASE_SCHEMA = `-- ============================================================
-- PIXORA schema — run once in Supabase SQL Editor
-- ============================================================

-- 1) Profiles (1 row per auth user)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Artist',
  email text,
  avatar int not null default 0,
  plan text not null default 'free',
  exports int not null default 0,
  projects int not null default 0,
  created_at timestamptz not null default now(),
  last_login timestamptz default now()
);

-- 2) Projects (saved edit stacks)
create table if not exists public.projects (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  image_name text not null default 'untitled',
  image_src text not null default '',
  thumb text not null default '',
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_user_updated_idx
  on public.projects (user_id, updated_at desc);

-- 3) Row Level Security
alter table public.profiles enable row level security;
alter table public.projects enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own projects" on public.projects;
create policy "own projects" on public.projects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4) Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, email, avatar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'Artist'),
    new.email,
    coalesce((new.raw_user_meta_data->>'avatar')::int, 0)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();`;

export const BACKEND_STEPS = [
  {
    title: 'Create a free Supabase project',
    desc: 'Go to supabase.com → New project → pick a name + password. Free tier is enough for thousands of users.',
    action: 'https://supabase.com',
    actionLabel: 'Open Supabase',
  },
  {
    title: 'Copy your API keys',
    desc: 'Project Settings → API → copy the Project URL and the anon / public key (never the service_role key).',
    action: '',
    actionLabel: '',
  },
  {
    title: 'Add a .env file',
    desc: 'Create `.env` in the project root with VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart dev / rebuild.',
    action: '',
    actionLabel: '',
  },
  {
    title: 'Run the SQL schema',
    desc: 'Supabase → SQL Editor → paste the Pixora schema (button below) → Run. This creates profiles + projects tables with secure RLS.',
    action: '',
    actionLabel: '',
  },
  {
    title: 'Done — app auto-connects',
    desc: 'Reload the app. The header badge flips from Local to Cloud, and signup/login/projects use Postgres + Supabase Auth.',
    action: '',
    actionLabel: '',
  },
];
