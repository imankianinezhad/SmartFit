-- SmartFit Nutrition – initial schema
-- Every private table has Row Level Security: a signed-in user can only read and write rows
-- where user_id = auth.uid(). Reference data (foods, recipes, supplements) is public read-only.


-- ───────────────────────── Profiles (one row per user)
create table if not exists public.profiles (
  user_id        uuid primary key references auth.users (id) on delete cascade,
  profile        jsonb,
  settings       jsonb not null default '{}'::jsonb,
  favorites      text[] not null default '{}',
  active_plan_id text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint profiles_profile_size check (pg_column_size(profile) < 65536)
);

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

alter table public.profiles enable row level security;
drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
drop policy if exists "own profile delete" on public.profiles;
create policy "own profile select" on public.profiles for select to authenticated using (user_id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (user_id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own profile delete" on public.profiles for delete to authenticated using (user_id = auth.uid());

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

-- ───────────────────────── Public reference data (optional; the app ships the same data in its bundle)
create table if not exists public.foods (
  id       text primary key,
  name_en  text not null,
  name_fa  text not null,
  category text not null,
  per100   jsonb not null,
  units    jsonb not null default '{}'::jsonb,
  allergens text[] not null default '{}',
  source   text
);
create table if not exists public.recipes (
  id          text primary key,
  name_en     text not null,
  name_fa     text not null,
  cuisine     text not null,
  servings    int not null check (servings > 0),
  prep_min    int not null,
  cook_min    int not null,
  ingredients jsonb not null,
  steps       jsonb not null
);
create table if not exists public.supplements (
  id       text primary key,
  name_en  text not null,
  name_fa  text not null,
  evidence text not null,
  info     jsonb not null
);
alter table public.foods enable row level security;
alter table public.recipes enable row level security;
alter table public.supplements enable row level security;
drop policy if exists "public read" on public.foods;
drop policy if exists "public read" on public.recipes;
drop policy if exists "public read" on public.supplements;
create policy "public read" on public.foods for select using (true);
create policy "public read" on public.recipes for select using (true);
create policy "public read" on public.supplements for select using (true);
-- No insert/update/delete policies: reference data is only changed via migrations/seed (service role).

-- Keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
