-- Nightly cleanup of orphaned photos
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create index streak_entries_photo_path_idx on public.streak_entries (photo_path);

create function public.orphaned_photos(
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
  order by o.created_at
  limit p_limit;
$$;

revoke all on function public.orphaned_photos(interval, integer)
from public, anon, authenticated;

select cron.schedule(
  'cleanup-orphan-photos',
  '0 4 * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
           || '/functions/v1/cleanup-orphan-photos',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cleanup_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);
