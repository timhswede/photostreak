-- Thumbnails are made in the background after an entry is saved. Until
-- thumb_path is set, the app shows the full photo.
alter table public.streak_entries
  add column thumb_path text,
  add column thumb_attempts integer not null default 0;

-- A replaced photo needs a new thumbnail. Fires when submit_entry replaces one.
create function public.reset_thumbnail() returns trigger
  language plpgsql set search_path = ''
as $$
begin
  new.thumb_path := null;
  new.thumb_attempts := 0;
  return new;
end;
$$;

create trigger on_photo_replaced
  before update of photo_path on public.streak_entries
  for each row when (new.photo_path <> old.photo_path)
  execute function public.reset_thumbnail();

-- Photos waiting for a thumbnail
create function public.pending_thumbnails(p_limit integer default 10) returns setof text
  language sql stable set search_path = ''
as $$
  select photo_path
  from public.streak_entries
  where thumb_path is null and thumb_attempts < 3
  order by thumb_attempts, created_at desc
  limit p_limit;
$$;

-- Counts the attempt before the work starts
create function public.start_thumbnail(p_photo_path text) returns boolean
  language sql set search_path = ''
as $$
  update public.streak_entries
  set thumb_attempts = thumb_attempts + 1
  where photo_path = p_photo_path and thumb_path is null and thumb_attempts < 3
  returning true;
$$;

revoke all on function public.pending_thumbnails(integer), public.start_thumbnail(text)
from public, anon, authenticated;

-- Same as before, but keeps thumbnails that are in use.
create or replace function public.orphaned_photos(
  p_older_than interval default interval '1 day',
  p_limit integer default 1000
) returns setof text
  language sql stable set search_path = ''
as $$
  select o.name
  from storage.objects o
  where o.bucket_id = 'photos'
    and o.created_at < now() - p_older_than
    and not exists (select 1 from public.streak_entries where photo_path = o.name)
    and not exists (select 1 from public.streak_entries where thumb_path = o.name)
    and not exists (select 1 from public.profiles where avatar_path = o.name)
  order by o.created_at
  limit p_limit;
$$;

-- Every 5 minutes, ask the app to retry any waiting photos.
select cron.schedule('retry-thumbnails', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'site_url')
           || '/api/internal/thumbnails',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'thumbnails_secret')
    ),
    timeout_milliseconds := 60000
  )
  where exists (select 1 from public.pending_thumbnails(1));
$$);
