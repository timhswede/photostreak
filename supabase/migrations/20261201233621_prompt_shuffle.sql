-- Daily prompts come from a fixed shuffle stored in the table
ALTER TABLE "public"."prompts"
    ADD COLUMN "shuffle_key" double precision DEFAULT "random"() NOT NULL;

CREATE FUNCTION "public"."prompt_for"("p_day" "date") RETURNS SETOF "public"."prompts"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select *
  from public.prompts
  order by shuffle_key, id
  offset (p_day - date '2000-01-01')
    % greatest((select count(*) from public.prompts), 1)
  limit 1;
$$;

ALTER FUNCTION "public"."prompt_for"("p_day" "date") OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."prompt_for"("p_day" "date") FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."prompt_for"("p_day" "date") FROM "anon";
GRANT ALL ON FUNCTION "public"."prompt_for"("p_day" "date") TO "authenticated";
GRANT ALL ON FUNCTION "public"."prompt_for"("p_day" "date") TO "service_role";
