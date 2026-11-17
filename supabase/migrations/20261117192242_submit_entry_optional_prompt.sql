create or replace function public.submit_entry(p_photo_url text, p_prompt_id uuid default null)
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
