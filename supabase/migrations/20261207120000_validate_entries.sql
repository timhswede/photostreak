-- submit_entry no longer trusts what the client sends:
--  * entries store the photo's storage path, which must be in the poster's
--    own folder and exist in the photos bucket (was: any URL at all);
--  * an entry can only claim the prompt of the day it counts for;
--  * the bucket only accepts the re-encoded JPEGs the app uploads.

-- ---------------------------------------------------------------------------
-- Entries: photo_url -> photo_path
-- ---------------------------------------------------------------------------

DROP FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text");

ALTER TABLE "public"."streak_entries" ADD COLUMN "photo_path" "text";

UPDATE "public"."streak_entries"
SET "photo_path" = substring("photo_url" from '/storage/v1/object/public/photos/(.+)$');

-- An existing URL that doesn't point into the photos bucket leaves photo_path
-- null, so SET NOT NULL fails the migration instead of losing the photo.
ALTER TABLE "public"."streak_entries" ALTER COLUMN "photo_path" SET NOT NULL;

-- {user_id}/{file}: the same folder rule the storage policies enforce.
ALTER TABLE "public"."streak_entries"
    ADD CONSTRAINT "streak_entries_photo_path_own_folder"
    CHECK ("photo_path" ~ ('^' || "user_id"::"text" || '/[^/]+$'));

ALTER TABLE "public"."streak_entries" DROP COLUMN "photo_url";

-- ---------------------------------------------------------------------------
-- submit_entry
-- ---------------------------------------------------------------------------

-- Creates today's entry, or replaces its photo and caption. Returns the
-- replaced photo's storage path (or null) so the caller can delete the file.
-- SECURITY DEFINER: entries can't be inserted or updated directly, so the
-- server always decides entry_date and checks the photo and prompt.
CREATE FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid" DEFAULT NULL::"uuid", "p_caption" "text" DEFAULT NULL::"text") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
ALTER FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") FROM "anon";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_path" "text", "p_timezone" "text", "p_prompt_id" "uuid", "p_caption" "text") TO "service_role";

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

-- The app re-encodes every photo to a JPEG of about 1 MB before upload.
UPDATE "storage"."buckets"
SET "file_size_limit" = 5242880,
    "allowed_mime_types" = ARRAY['image/jpeg']
WHERE "id" = 'photos';
