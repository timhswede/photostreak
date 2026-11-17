-- Baseline schema: squash of every migration up to 20261117194539.
-- The step-by-step history is in git (commit b8417cb and earlier).

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

COMMENT ON SCHEMA "public" IS 'standard public schema';

CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";

SET default_tablespace = '';
SET default_table_access_method = "heap";

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "username" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "timezone" "text",
    "longest_streak" integer,
    "pending_timezone" "text",
    "pending_effective_at" timestamp with time zone,
    CONSTRAINT "profiles_pending_timezone_pair" CHECK ((("pending_timezone" IS NULL) = ("pending_effective_at" IS NULL)))
);
ALTER TABLE "public"."profiles" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."prompts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "prompt_text" "text" NOT NULL,
    "prompt_description" "text"
);
ALTER TABLE "public"."prompts" OWNER TO "postgres";

CREATE TABLE IF NOT EXISTS "public"."streak_entries" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "photo_url" "text" NOT NULL,
    "prompt_id" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "entry_date" "date" NOT NULL
);
ALTER TABLE "public"."streak_entries" OWNER TO "postgres";

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");
ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_username_key" UNIQUE ("username");
ALTER TABLE ONLY "public"."prompts"
    ADD CONSTRAINT "prompts_pkey" PRIMARY KEY ("id");
ALTER TABLE ONLY "public"."streak_entries"
    ADD CONSTRAINT "streak_entries_pkey" PRIMARY KEY ("id");
-- One entry per user per local day.
ALTER TABLE ONLY "public"."streak_entries"
    ADD CONSTRAINT "streak_entries_user_day_key" UNIQUE ("user_id", "entry_date");

ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;
ALTER TABLE ONLY "public"."streak_entries"
    ADD CONSTRAINT "streak_entries_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompts"("id");
ALTER TABLE ONLY "public"."streak_entries"
    ADD CONSTRAINT "streak_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Creates a profile for every new auth user.
CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";

-- The timezone in effect: a scheduled switch counts as applied as soon as its
-- time passes, whether or not sync_timezone has written it back yet.
CREATE OR REPLACE FUNCTION "public"."effective_timezone"("p" "public"."profiles") RETURNS "text"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select case
    when p.pending_effective_at <= now() then p.pending_timezone
    else p.timezone
  end;
$$;
ALTER FUNCTION "public"."effective_timezone"("p" "public"."profiles") OWNER TO "postgres";

-- The signed-in user's current streak day. Null if they have no timezone yet.
CREATE OR REPLACE FUNCTION "public"."user_today"() RETURNS "date"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select (now() at time zone public.effective_timezone(p))::date
  from public.profiles p
  where p.id = auth.uid();
$$;
ALTER FUNCTION "public"."user_today"() OWNER TO "postgres";

-- Records the browser's timezone. On a first visit it takes effect
-- immediately; otherwise it takes effect when the current day ends in the
-- timezone in effect now. Reporting the timezone in effect cancels any switch.
-- SECURITY DEFINER: users can't update the timezone columns directly.
CREATE OR REPLACE FUNCTION "public"."sync_timezone"("p_timezone" "text") RETURNS TABLE("current_timezone" "text", "next_timezone" "text", "next_timezone_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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
ALTER FUNCTION "public"."sync_timezone"("p_timezone" "text") OWNER TO "postgres";

-- Creates today's entry, or replaces its photo. Returns the replaced photo URL
-- (or null) so the caller can delete the old file.
-- SECURITY DEFINER: entries can't be inserted or updated directly, so the
-- server always decides entry_date.
CREATE OR REPLACE FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid" DEFAULT NULL::"uuid") RETURNS "text"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_today date;
  v_old_url text;
begin
  perform public.sync_timezone(p_timezone);  -- also rejects anonymous callers
  v_today := public.user_today();

  -- Concurrent first submissions: the unique constraint makes the second one
  -- wait for the first to commit, then do nothing here and fall through to
  -- the replace path below. Exactly one row per day either way.
  insert into public.streak_entries (user_id, entry_date, photo_url, prompt_id)
  values (v_user_id, v_today, p_photo_url, p_prompt_id)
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
  set photo_url = p_photo_url, prompt_id = p_prompt_id
  where e.user_id = v_user_id and e.entry_date = v_today;

  return nullif(v_old_url, p_photo_url);
end;
$$;
ALTER FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid") OWNER TO "postgres";

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."prompts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."streak_entries" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own profile" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "id"));
CREATE POLICY "Users update own profile" ON "public"."profiles" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "id")) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "id"));

CREATE POLICY "Prompts are readable" ON "public"."prompts" FOR SELECT TO "authenticated", "anon" USING (true);

-- No INSERT/UPDATE policies: entries are written only through submit_entry.
CREATE POLICY "Anyone can read streak entries for public profiles" ON "public"."streak_entries" FOR SELECT USING (true);
CREATE POLICY "Users delete own entries" ON "public"."streak_entries" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") = "user_id"));

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";

GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

-- profiles: no table-level UPDATE; users may only change their username.
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "anon";
GRANT SELECT,INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";
GRANT UPDATE("username") ON TABLE "public"."profiles" TO "authenticated";

GRANT ALL ON TABLE "public"."prompts" TO "anon";
GRANT ALL ON TABLE "public"."prompts" TO "authenticated";
GRANT ALL ON TABLE "public"."prompts" TO "service_role";

GRANT ALL ON TABLE "public"."streak_entries" TO "anon";
GRANT ALL ON TABLE "public"."streak_entries" TO "authenticated";
GRANT ALL ON TABLE "public"."streak_entries" TO "service_role";

GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";

-- Streak functions: signed-in users only. The explicit anon revokes undo the
-- default privileges below, which grant every new function to anon.
REVOKE ALL ON FUNCTION "public"."effective_timezone"("p" "public"."profiles") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."effective_timezone"("p" "public"."profiles") FROM "anon";
GRANT ALL ON FUNCTION "public"."effective_timezone"("p" "public"."profiles") TO "authenticated";
GRANT ALL ON FUNCTION "public"."effective_timezone"("p" "public"."profiles") TO "service_role";

REVOKE ALL ON FUNCTION "public"."user_today"() FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."user_today"() FROM "anon";
GRANT ALL ON FUNCTION "public"."user_today"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."user_today"() TO "service_role";

REVOKE ALL ON FUNCTION "public"."sync_timezone"("p_timezone" "text") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."sync_timezone"("p_timezone" "text") FROM "anon";
GRANT ALL ON FUNCTION "public"."sync_timezone"("p_timezone" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."sync_timezone"("p_timezone" "text") TO "service_role";

REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid") FROM "anon";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."submit_entry"("p_photo_url" "text", "p_timezone" "text", "p_prompt_id" "uuid") TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";

ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";

-- ---------------------------------------------------------------------------
-- Auth and Storage
-- ---------------------------------------------------------------------------

CREATE OR REPLACE TRIGGER "on_auth_user_created" AFTER INSERT ON "auth"."users" FOR EACH ROW EXECUTE FUNCTION "public"."handle_new_user"();

-- The bucket is a row, not schema, so the squash didn't capture it.
-- Settings match the live project: public, 50 MB limit, images only.
INSERT INTO "storage"."buckets" ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES ('photos', 'photos', true, 52428800, ARRAY['image/*'])
ON CONFLICT ("id") DO NOTHING;

-- Each user can only touch objects in their own folder ({user_id}/...).
-- SELECT is required for storage.remove() to delete anything.
CREATE POLICY "Users read own photos" ON "storage"."objects" FOR SELECT TO "authenticated" USING ((("bucket_id" = 'photos'::"text") AND (("storage"."foldername"("name"))[1] = (( SELECT "auth"."uid"() AS "uid"))::"text")));
CREATE POLICY "Users upload to own folder" ON "storage"."objects" FOR INSERT WITH CHECK ((("bucket_id" = 'photos'::"text") AND (("storage"."foldername"("name"))[1] = ("auth"."uid"())::"text")));
CREATE POLICY "Users manage own photos" ON "storage"."objects" FOR UPDATE USING ((("bucket_id" = 'photos'::"text") AND (("storage"."foldername"("name"))[1] = ("auth"."uid"())::"text")));
CREATE POLICY "Users delete own photos" ON "storage"."objects" FOR DELETE USING ((("bucket_id" = 'photos'::"text") AND (("storage"."foldername"("name"))[1] = ("auth"."uid"())::"text")));
