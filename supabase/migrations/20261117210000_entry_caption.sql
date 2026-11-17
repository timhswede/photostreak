-- Optional caption on each entry, written through submit_entry like the rest
-- of the row.

ALTER TABLE "public"."streak_entries"
    ADD COLUMN "caption" "text",
    ADD CONSTRAINT "streak_entries_caption_length" CHECK (char_length("caption") <= 500);

-- The signature changes, so drop the old function rather than leave an
-- overload behind.
DROP FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid");

-- Creates today's entry, or replaces its photo and caption. Returns the
-- replaced photo URL (or null) so the caller can delete the old file.
-- SECURITY DEFINER: entries can't be inserted or updated directly, so the
-- server always decides entry_date.
CREATE FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid" DEFAULT NULL::"uuid", "p_caption" "text" DEFAULT NULL::"text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_today date;
  v_old_url text;
  v_caption text := nullif(btrim(p_caption), '');
begin
  perform public.sync_timezone(p_timezone);  -- also rejects anonymous callers
  v_today := public.user_today();

  -- Concurrent first submissions: the unique constraint makes the second one
  -- wait for the first to commit, then do nothing here and fall through to
  -- the replace path below. Exactly one row per day either way.
  insert into public.streak_entries (user_id, entry_date, photo_url, prompt_id, caption)
  values (v_user_id, v_today, p_photo_url, p_prompt_id, v_caption)
  on conflict (user_id, entry_date) do nothing;

  if found then
    return null;
  end if;

  -- Lock the row so concurrent replacements run one after another and each
  -- sees the photo the other one wrote.
  select e.photo_url into v_old_url
  from public.streak_entries e
  where e.user_id = v_user_id and e.entry_date = v_today
  for update;

  update public.streak_entries e
  set photo_url = p_photo_url, prompt_id = p_prompt_id, caption = v_caption
  where e.user_id = v_user_id and e.entry_date = v_today;

  return nullif(v_old_url, p_photo_url);
end;
$$;
ALTER FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") FROM "anon";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") TO "service_role";
