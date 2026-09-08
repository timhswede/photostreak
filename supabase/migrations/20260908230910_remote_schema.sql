SET local check_function_bodies = off;

ALTER TABLE "public"."prompts"
  DROP CONSTRAINT "prompts_prompt_date_key";

ALTER TABLE "public"."prompts"
  DROP COLUMN "prompt_date";

ALTER TABLE "public"."profiles"
  ADD COLUMN "timezone" timestamp WITH time zone;

ALTER TABLE "public"."profiles"
  ADD COLUMN "longest_streak" integer;

ALTER TABLE "public"."prompts"
  ADD COLUMN "prompt_description" text;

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

