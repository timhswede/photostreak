-- Re-enable Row Level Security
alter table public.profiles enable row level security;
alter table public.prompts enable row level security;
alter table public.streak_entries enable row level security;

-- profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- prompts
drop policy if exists "Prompts are readable" on public.prompts;
create policy "Prompts are readable"
  on public.prompts for select
  to anon, authenticated
  using (true);

-- streak_entries
drop policy if exists "Users insert own entries" on public.streak_entries;
create policy "Users insert own entries"
  on public.streak_entries for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own entries" on public.streak_entries;
create policy "Users update own entries"
  on public.streak_entries for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete own entries" on public.streak_entries;
create policy "Users delete own entries"
  on public.streak_entries for delete
  to authenticated
  using ((select auth.uid()) = user_id);
