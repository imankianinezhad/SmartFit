-- Workout + SmartFit Nutrition: one Supabase project, one account for both apps.
-- Safe to run more than once. It never deletes data.

-- Profile row shared by both apps
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  weight_kg numeric not null default 64
);
alter table public.profiles
  add column if not exists weight_kg      numeric not null default 64,
  add column if not exists profile        jsonb,
  add column if not exists settings       jsonb not null default '{}'::jsonb,
  add column if not exists favorites      text[] not null default '{}',
  add column if not exists active_plan_id text,
  add column if not exists created_at     timestamptz not null default now(),
  add column if not exists updated_at     timestamptz not null default now();
alter table public.profiles enable row level security;
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Workout sessions (days 1-4)
create table if not exists public.sessions (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  day smallint not null,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, date, day)
);
alter table public.sessions drop constraint if exists sessions_day_check;
alter table public.sessions add constraint sessions_day_check check (day between 0 and 3);
alter table public.sessions enable row level security;
drop policy if exists "own sessions" on public.sessions;
create policy "own sessions" on public.sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ───────────────────────── Per-user collections (app objects stored as jsonb, keyed by client id)
do $$
declare t text;
begin
  foreach t in array array[
    'food_log_entries', 'water_logs', 'meal_plans', 'supplement_schedules',
    'supplement_logs', 'workouts', 'progress_entries', 'custom_foods'
  ] loop
    execute format($f$
      create table if not exists public.%1$I (
        user_id    uuid not null references auth.users (id) on delete cascade,
        id         text not null check (char_length(id) between 1 and 64),
        date       date,
        data       jsonb not null check (pg_column_size(data) < 524288),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        primary key (user_id, id)
      );
      create index if not exists %1$I_user_date on public.%1$I (user_id, date);
      alter table public.%1$I enable row level security;
      drop policy if exists "own rows select" on public.%1$I;
      drop policy if exists "own rows insert" on public.%1$I;
      drop policy if exists "own rows update" on public.%1$I;
      drop policy if exists "own rows delete" on public.%1$I;
      create policy "own rows select" on public.%1$I for select to authenticated using (user_id = auth.uid());
      create policy "own rows insert" on public.%1$I for insert to authenticated with check (user_id = auth.uid());
      create policy "own rows update" on public.%1$I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
      create policy "own rows delete" on public.%1$I for delete to authenticated using (user_id = auth.uid());
    $f$, t);
  end loop;
end $$;

-- ───────────────────────── Share links (opt-in, read-only, expiring, revocable)
create table if not exists public.shared_links (
  token      text primary key check (token ~ '^[0-9a-f]{48}$'),   -- 192-bit random token
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('plan', 'recipe', 'grocery', 'report')),
  payload    jsonb not null check (pg_column_size(payload) < 1048576),
  expires_at timestamptz not null check (expires_at <= now() + interval '31 days'),
  created_at timestamptz not null default now()
);
create index if not exists shared_links_user on public.shared_links (user_id);
alter table public.shared_links enable row level security;
drop policy if exists "own links select" on public.shared_links;
drop policy if exists "own links insert" on public.shared_links;
drop policy if exists "own links delete" on public.shared_links;
create policy "own links select" on public.shared_links for select to authenticated using (user_id = auth.uid());
-- A link can only be created when the owner has enabled sharing in their settings.
create policy "own links insert" on public.shared_links for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.profiles p where p.user_id = auth.uid() and coalesce((p.settings ->> 'allowShareLinks')::boolean, false))
);
create policy "own links delete" on public.shared_links for delete to authenticated using (user_id = auth.uid());

-- Anonymous readers never get table access; they can only fetch one non-expired link by its exact token.
create or replace function public.get_shared_link(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select payload from public.shared_links
  where token = p_token and expires_at > now()
  limit 1;
$$;
revoke all on function public.get_shared_link(text) from public;
grant execute on function public.get_shared_link(text) to anon, authenticated;

-- Signed-in users may use these tables; the policies above limit them to their own rows.
grant select, insert, update, delete on
  public.profiles, public.sessions, public.food_log_entries, public.water_logs, public.meal_plans,
  public.supplement_schedules, public.supplement_logs, public.workouts, public.progress_entries,
  public.custom_foods, public.shared_links
to authenticated;

notify pgrst, 'reload schema';
