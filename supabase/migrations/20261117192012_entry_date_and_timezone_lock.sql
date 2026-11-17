alter table public.streak_entries add column entry_date date;

update public.streak_entries e
set entry_date = (e.created_at at time zone coalesce(p.timezone, 'America/Los_Angeles'))::date
from public.profiles p
where p.id = e.user_id;

alter table public.streak_entries
  alter column entry_date set not null,
  add constraint streak_entries_user_day_key unique (user_id, entry_date);

alter table public.profiles
  add column pending_timezone text,
  add column pending_effective_at timestamptz,
  add constraint profiles_pending_timezone_pair check (
    (pending_timezone is null) = (pending_effective_at is null)
  );

create or replace function public.apply_pending_timezone()
returns void
language sql
security invoker
set search_path = ''
as $$
  update public.profiles
  set timezone = pending_timezone,
      pending_timezone = null,
      pending_effective_at = null
  where id = auth.uid()
    and pending_effective_at <= now();
$$;

create or replace function public.user_today()
returns date
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_timezone text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  perform public.apply_pending_timezone();

  select p.timezone into v_timezone
  from public.profiles p
  where p.id = auth.uid();

  if v_timezone is null then
    raise exception 'Timezone not set' using errcode = 'P0001';
  end if;

  return (now() at time zone v_timezone)::date;
end;
$$;

create or replace function public.request_timezone_change(p_timezone text)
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
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone) then
    raise exception 'Unknown timezone: %', p_timezone using errcode = '22023';
  end if;

  perform public.apply_pending_timezone();

  select p.timezone into v_timezone
  from public.profiles p
  where p.id = auth.uid();

  if v_timezone is null then
    update public.profiles p
    set timezone = p_timezone, pending_timezone = null, pending_effective_at = null
    where p.id = auth.uid();
  elsif v_timezone = p_timezone then
    update public.profiles p
    set pending_timezone = null, pending_effective_at = null
    where p.id = auth.uid() and p.pending_timezone is not null;
  else
    update public.profiles p
    set pending_timezone = p_timezone,
        pending_effective_at =
          (date_trunc('day', now() at time zone v_timezone) + interval '1 day')
          at time zone v_timezone
    where p.id = auth.uid()
      and p.pending_timezone is distinct from p_timezone;
  end if;

  return query
  select p.timezone, p.pending_timezone, p.pending_effective_at
  from public.profiles p
  where p.id = auth.uid();
end;
$$;

create or replace function public.submit_entry(p_photo_url text, p_prompt_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_today date := public.user_today();
  v_old_url text;
begin
  insert into public.streak_entries (user_id, entry_date, photo_url, prompt_id)
  values (v_user_id, v_today, p_photo_url, p_prompt_id)
  on conflict (user_id, entry_date) do nothing;

  if found then
    return null;
  end if;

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

revoke execute on function public.apply_pending_timezone() from public, anon;
revoke execute on function public.user_today() from public, anon;
revoke execute on function public.request_timezone_change(text) from public, anon;
revoke execute on function public.submit_entry(text, uuid) from public, anon;
grant execute on function public.apply_pending_timezone() to authenticated;
grant execute on function public.user_today() to authenticated;
grant execute on function public.request_timezone_change(text) to authenticated;
grant execute on function public.submit_entry(text, uuid) to authenticated;
