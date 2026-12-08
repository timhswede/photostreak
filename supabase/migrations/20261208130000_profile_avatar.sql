-- Profile pictures. Stored in the photos bucket, in the user's own folder,
-- as {user id}/avatar-{uuid}.jpg.
alter table public.profiles
  add column avatar_path text,
  -- Users set this column directly, so only allow their own avatar files.
  add constraint profiles_avatar_path_own check (
    avatar_path ~ ('^' || id::text || '/avatar-[0-9a-f-]{36}\.jpg$')
  );

grant update (avatar_path) on public.profiles to authenticated;

-- Keep avatars out of the nightly orphaned photo cleanup.
create or replace function public.orphaned_photos(
  p_older_than interval default interval '1 day',
  p_limit integer default 1000
) returns setof text
  language sql stable
  set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'photos'
    and o.created_at < now() - p_older_than
    and not exists (
      select 1 from public.streak_entries e where e.photo_path = o.name
    )
    and not exists (
      select 1 from public.profiles p where p.avatar_path = o.name
    )
  order by o.created_at
  limit p_limit;
$$;
