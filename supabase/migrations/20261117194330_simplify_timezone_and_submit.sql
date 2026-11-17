drop function if exists public.submit_entry(text, uuid);
drop function if exists public.request_timezone_change(text);
drop function if exists public.apply_pending_timezone();

create or replace function public.effective_timezone(p public.profiles)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p.pending_effective_at <= now() then p.pending_timezone
    else p.timezone
  end;
$$;

-- The signed-in user's current streak day
create or replace function public.user_today()
returns date
language sql
stable
security invoker
set search_path = ''
as $$
  select (now() at time zone public.effective_timezone(p))::date
  from public.profiles p
  where p.id = auth.uid();
$$;

-- Records the browser's timezone.
create or replace function public.sync_timezone(p_timezone text)
returns table (
  current_timezone text,
  next_timezone text,
  next_timezone_at timestamptz
)
language plpgsql
security invoker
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

-- Creates today's entry, or replaces its photo. Returns the replaced photo URL
create or replace function public.submit_entry(
  p_photo_url text,
  p_timezone text,
  p_prompt_id uuid default null
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date;
  v_old_url text;
begin
  perform public.sync_timezone(p_timezone);  -- also rejects anonymous callers
  v_today := public.user_today();

  insert into public.streak_entries (user_id, entry_date, photo_url, prompt_id)
  values (v_user_id, v_today, p_photo_url, p_prompt_id)
  on conflict (user_id, entry_date) do nothing;

  if found then
    return null;
  end if;

  -- Lock the row so concurrent replacements run one after another and each
  select e.photo_url into v_old_url
  from public.streak_entries e
  where e.user_id = v_user_id and e.entry_date = v_today
  for update;

  update public.streak_entries e
  set photo_url = p_photo_url, prompt_id = p_prompt_id
  where e.user_id = v_user_id and e.entry_date = v_today;

  return nullif(v_old_url, p_photo_url);
end;
$$;

revoke execute on function public.effective_timezone(public.profiles) from public, anon;
revoke execute on function public.user_today() from public, anon;
revoke execute on function public.sync_timezone(text) from public, anon;
revoke execute on function public.submit_entry(text, text, uuid) from public, anon;
grant execute on function public.effective_timezone(public.profiles) to authenticated;
grant execute on function public.user_today() to authenticated;
grant execute on function public.sync_timezone(text) to authenticated;
grant execute on function public.submit_entry(text, text, uuid) to authenticated;
