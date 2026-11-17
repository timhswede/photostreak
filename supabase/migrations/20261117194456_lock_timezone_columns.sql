revoke update on public.profiles from anon, authenticated;
grant update (username) on public.profiles to authenticated;

alter function public.sync_timezone(text) security definer;
