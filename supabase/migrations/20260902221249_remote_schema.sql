SET local check_function_bodies = off;

DROP POLICY "profiles are publicly readable" ON "public"."profiles";

DROP POLICY "users can update their own profile" ON "public"."profiles";

DROP POLICY "prompts are publicly readable" ON "public"."prompts";

DROP POLICY "streak entries are publicly readable" ON "public"."streak_entries";

DROP POLICY "users can insert their own streak entries" ON "public"."streak_entries";

DROP POLICY "users can update their own streak entries" ON "public"."streak_entries";

ALTER TABLE "public"."profiles"
  DISABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."prompts"
  DISABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."streak_entries"
  DISABLE ROW LEVEL SECURITY;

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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

GRANT EXECUTE ON FUNCTION "public"."handle_new_user"() TO PUBLIC, "anon", "authenticated", "postgres", "service_role";

