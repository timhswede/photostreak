drop policy if exists "Users insert own entries" on public.streak_entries;
drop policy if exists "Users update own entries" on public.streak_entries;

alter function public.submit_entry(text, text, uuid) security definer;
