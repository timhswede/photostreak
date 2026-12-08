-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now(),
  timezone text,
  -- A timezone switch scheduled for when the current day ends.
  pending_timezone text,
  pending_effective_at timestamptz,
  -- Profile photo in the user's photos folder: {user_id}/avatar-{uuid}.jpg.
  avatar_path text,
  constraint profiles_pending_timezone_pair
    check ((pending_timezone is null) = (pending_effective_at is null)),
  -- Users set this column directly, so only allow their own avatar files.
  constraint profiles_avatar_path_own
    check (avatar_path ~ ('^' || id::text || '/avatar-[0-9a-f-]{36}\.jpg$'))
);

create table public.prompts (
  id uuid primary key default gen_random_uuid(),
  prompt_text text not null,
  prompt_description text,
  -- Order of the daily prompt rotation.
  shuffle_key double precision not null default random()
);

create table public.streak_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt_id uuid references public.prompts (id),
  created_at timestamptz not null default now(),
  entry_date date not null,
  caption text,
  photo_path text not null,
  constraint streak_entries_user_day_key unique (user_id, entry_date),
  constraint streak_entries_caption_length check (char_length(caption) <= 500),
  -- Must be in the user's own folder: {user_id}/{file}.
  constraint streak_entries_photo_path_own_folder
    check (photo_path ~ ('^' || user_id::text || '/[^/]+$'))
);

-- For the orphaned photo cleanup.
create index streak_entries_photo_path_idx on public.streak_entries (photo_path);

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

create function public.handle_new_user() returns trigger
  language plpgsql security definer
  set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.email, 'user_' || substr(replace(new.id::text, '-', ''), 1, 12))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A scheduled switch applies once its time passes, even before sync_timezone
-- writes it back.
create function public.effective_timezone(p public.profiles) returns text
  language sql stable
  set search_path = ''
as $$
  select case
    when p.pending_effective_at <= now() then p.pending_timezone
    else p.timezone
  end;
$$;

-- Null if the user has no timezone yet.
create function public.user_today() returns date
  language sql stable
  set search_path = ''
as $$
  select (now() at time zone public.effective_timezone(p))::date
  from public.profiles p
  where p.id = auth.uid();
$$;

-- Records the browser's timezone. The first one applies immediately; a change
-- applies when the current day ends, and reporting the current one cancels it.
-- SECURITY DEFINER: users can't write the timezone columns.
create function public.sync_timezone(p_timezone text)
  returns table (current_timezone text, next_timezone text, next_timezone_at timestamptz)
  language plpgsql security definer
  set search_path = ''
as $$
declare
  v_timezone text;
  v_next_timezone text;
  v_next_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Unknown timezone: %', p_timezone using errcode = '22023';
  end if;

  select coalesce(public.effective_timezone(p), p_timezone) into v_timezone
  from public.profiles p
  where p.id = auth.uid();

  if v_timezone is null then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  if v_timezone <> p_timezone then
    v_next_timezone := p_timezone;
    v_next_at := (date_trunc('day', now() at time zone v_timezone) + interval '1 day')
                 at time zone v_timezone;
  end if;

  update public.profiles p
  set timezone = v_timezone,
      pending_timezone = v_next_timezone,
      pending_effective_at = v_next_at
  where p.id = auth.uid()
    and (p.timezone, p.pending_timezone, p.pending_effective_at)
        is distinct from (v_timezone, v_next_timezone, v_next_at);

  return query select v_timezone, v_next_timezone, v_next_at;
end;
$$;

-- Cycles through prompts in shuffle order, one per day.
create function public.prompt_for(p_day date) returns setof public.prompts
  language sql stable
  set search_path = ''
as $$
  select *
  from public.prompts
  order by shuffle_key, id
  offset (p_day - date '2000-01-01')
    % greatest((select count(*) from public.prompts), 1)
  limit 1;
$$;

-- Creates or replaces today's entry. Returns the replaced photo's path (or
-- null) so the caller can delete the file.
-- SECURITY DEFINER: entries are only written here, so the server picks the day.
create function public.submit_entry(
  p_photo_path text,
  p_timezone text,
  p_prompt_id uuid default null,
  p_caption text default null
) returns text
  language plpgsql security definer
  set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date;
  v_old_path text;
  v_caption text := nullif(btrim(p_caption), '');
begin
  perform public.sync_timezone(p_timezone);  -- also rejects anonymous callers
  v_today := public.user_today();

  -- The photo must be a file this user uploaded to their own folder.
  if p_photo_path is null
     or p_photo_path !~ ('^' || v_user_id::text || '/[^/]+$')
     or not exists (
       select 1 from storage.objects o
       where o.bucket_id = 'photos' and o.name = p_photo_path
     ) then
    raise exception 'Photo not found' using errcode = '22023';
  end if;

  -- An entry can only answer the prompt of the day it counts for. A post
  -- still in flight at midnight lands here.
  if p_prompt_id is not null
     and p_prompt_id is distinct from (select p.id from public.prompt_for(v_today) p) then
    raise exception 'Today''s prompt has changed. Post again to answer the new one.'
      using errcode = '22023';
  end if;

  -- Concurrent first submissions: the unique constraint makes the second one
  -- wait for the first to commit, then do nothing here and fall through to
  -- the replace path below. Exactly one row per day either way.
  insert into public.streak_entries (user_id, entry_date, photo_path, prompt_id, caption)
  values (v_user_id, v_today, p_photo_path, p_prompt_id, v_caption)
  on conflict (user_id, entry_date) do nothing;

  if found then
    return null;
  end if;

  -- Lock the row so concurrent replacements run one after another and each
  -- sees the photo the other one wrote.
  select e.photo_path into v_old_path
  from public.streak_entries e
  where e.user_id = v_user_id and e.entry_date = v_today
  for update;

  update public.streak_entries e
  set photo_path = p_photo_path, prompt_id = p_prompt_id, caption = v_caption
  where e.user_id = v_user_id and e.entry_date = v_today;

  return nullif(v_old_path, p_photo_path);
end;
$$;

-- Consecutive days share entry_date - row_number, so each run of days forms
-- one group.
create function public.streak_stats()
  returns table (current_streak integer, longest_streak integer, total_days integer, posted_today boolean)
  language sql stable
  set search_path = ''
as $$
  with today as (
    select public.user_today() as day
  ),
  days as (
    select entry_date,
           entry_date - (row_number() over (order by entry_date))::int as island
    from public.streak_entries
    where user_id = auth.uid()
  ),
  islands as (
    select max(entry_date) as ended, count(*)::int as length
    from days
    group by island
  )
  select
    coalesce(max(length) filter (where ended >= today.day - 1), 0),
    coalesce(max(length), 0),
    coalesce(sum(length), 0)::int,
    coalesce(bool_or(ended = today.day), false)
  from today
  left join islands on true
  group by today.day;
$$;

create function public.set_caption(p_entry_id uuid, p_caption text default null)
  returns void
  language plpgsql security definer
  set search_path = ''
as $$
declare
  v_caption text := nullif(btrim(p_caption), '');
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if char_length(v_caption) > 500 then
    raise exception 'Captions can be up to 500 characters.' using errcode = '22023';
  end if;

  update public.streak_entries e
  set caption = v_caption
  where e.id = p_entry_id and e.user_id = auth.uid();

  if not found then
    raise exception 'Photo not found' using errcode = 'P0002';
  end if;
end;
$$;

-- Photos in the bucket that no entry or profile uses. Called by the
-- cleanup-orphan-photos edge function with the service role.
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
    and not exists (
      select 1 from public.profiles p where p.avatar_path = o.name
    )
  order by o.created_at
  limit p_limit;
$$;

-- ---------------------------------------------------------------------------
-- Privileges
-- ---------------------------------------------------------------------------

-- Users may only change their username and profile photo.
revoke update on public.profiles from anon, authenticated;
grant update (username, avatar_path) on public.profiles to authenticated;

-- Signed-in users only.
revoke all on function
  public.effective_timezone(public.profiles),
  public.user_today(),
  public.sync_timezone(text),
  public.prompt_for(date),
  public.submit_entry(text, text, uuid, text),
  public.set_caption(uuid, text),
  public.streak_stats()
from public, anon;

-- Service role only.
revoke all on function public.orphaned_photos(interval, integer)
from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.prompts enable row level security;
alter table public.streak_entries enable row level security;

create policy "Users read own profile" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Prompts are readable" on public.prompts
  for select to anon, authenticated
  using (true);

-- No INSERT/UPDATE policies: entries are written only through submit_entry
-- and set_caption.
create policy "Signed-in users read entries" on public.streak_entries
  for select to authenticated
  using (true);
create policy "Users delete own entries" on public.streak_entries
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

-- The app uploads re-encoded JPEGs of about 1 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

-- Users only access their own folder. SELECT is needed for storage.remove().
create policy "Users read own photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users manage own photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Nightly orphaned photo cleanup (4am UTC)
-- ---------------------------------------------------------------------------

-- Needs the project_url and cleanup_secret vault secrets.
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
