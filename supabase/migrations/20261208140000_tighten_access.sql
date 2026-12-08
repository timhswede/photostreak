-- 1. Photos are never overwritten (uploads use upsert: false), so users don't
--    need UPDATE on storage objects.
drop policy "Users manage own photos" on storage.objects;

-- 2. The app is invite-only: prompts are for signed-in users.
alter policy "Prompts are readable" on public.prompts to authenticated;

-- 3. Same empty search_path as every other function. The body already uses
--    schema-qualified names.
alter function public.handle_new_user() set search_path = '';

-- 4. Captions are edited directly, like usernames: users may update only the
--    caption column of their own entries. Everything else on an entry is
--    still written only through submit_entry.
drop function public.set_caption(uuid, text);

revoke update on public.streak_entries from anon, authenticated;
grant update (caption) on public.streak_entries to authenticated;

create policy "Users update own captions" on public.streak_entries
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
