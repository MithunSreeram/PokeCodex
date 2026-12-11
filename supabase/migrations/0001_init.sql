-- PokeCodex cloud teams — schema + Row Level Security
-- Run this in the Supabase dashboard → SQL Editor (or `supabase db push`).

create extension if not exists "pgcrypto";

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  local_id    text not null,                       -- client-side nanoid, for sync mapping
  name        text not null,
  format      text not null default 'VGC 2025 Series 2',
  data        jsonb not null,                      -- full Team object (incl. members)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, local_id)
);

create index if not exists teams_user_id_idx on public.teams (user_id);

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

drop trigger if exists teams_set_updated_at on public.teams;
create trigger teams_set_updated_at
  before update on public.teams
  for each row execute function public.set_updated_at();

-- ── Row Level Security: a user can only ever see/touch their own rows ──────
alter table public.teams enable row level security;

drop policy if exists "teams_select_own" on public.teams;
create policy "teams_select_own" on public.teams
  for select using (auth.uid() = user_id);

drop policy if exists "teams_insert_own" on public.teams;
create policy "teams_insert_own" on public.teams
  for insert with check (auth.uid() = user_id);

drop policy if exists "teams_update_own" on public.teams;
create policy "teams_update_own" on public.teams
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "teams_delete_own" on public.teams;
create policy "teams_delete_own" on public.teams
  for delete using (auth.uid() = user_id);
