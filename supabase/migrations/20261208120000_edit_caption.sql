-- Lets users edit the caption of one of their own entries.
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

revoke all on function public.set_caption(uuid, text) from public, anon;
