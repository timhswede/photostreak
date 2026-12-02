-- Streak numbers for the signed-in user, calculated in the database
CREATE FUNCTION "public"."streak_stats"()
RETURNS TABLE ("current_streak" integer, "longest_streak" integer, "total_days" integer, "posted_today" boolean)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  with today as (
    select public.user_today() as day
  ),
  days as (
    select entry_date,
           entry_date - (row_number() over (order by entry_date))::int as island
    from public.streak_entries
    where user_id = auth.uid()
  ),
  islands as (
    select max(entry_date) as ended, count(*)::int as length
    from days
    group by island
  )
  select
    coalesce(max(length) filter (where ended >= today.day - 1), 0),
    coalesce(max(length), 0),
    coalesce(sum(length), 0)::int,
    coalesce(bool_or(ended = today.day), false)
  from today
  left join islands on true
  group by today.day;
$$;

ALTER FUNCTION "public"."streak_stats"() OWNER TO "postgres";

REVOKE ALL ON FUNCTION "public"."streak_stats"() FROM PUBLIC;
REVOKE ALL ON FUNCTION "public"."streak_stats"() FROM "anon";
GRANT ALL ON FUNCTION "public"."streak_stats"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."streak_stats"() TO "service_role";
