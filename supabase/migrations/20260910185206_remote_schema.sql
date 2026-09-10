SET local check_function_bodies = off;

ALTER TABLE "public"."streak_entries"
  DROP CONSTRAINT "streak_entries_user_id_entry_date_key";

ALTER TABLE "public"."streak_entries"
  DROP CONSTRAINT "unique_user_day";

ALTER TABLE "public"."streak_entries"
  DROP COLUMN "entry_date";

ALTER TABLE "public"."profiles"
  ALTER COLUMN "timezone" DROP DEFAULT;

ALTER TABLE "public"."profiles"
  ALTER COLUMN "timezone" TYPE text USING "timezone"::text;

CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.email, 'user_' || substr(replace(new.id::text, '-', ''), 1, 12))
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

