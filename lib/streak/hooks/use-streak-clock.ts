import { useQuery } from "@tanstack/react-query";
import { DateTime } from "luxon";
import { createClient } from "@/lib/supabase/client";
import { useNow } from "@/lib/streak/hooks/use-now";
import { streakKeys } from "@/lib/streak/query-keys";

export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * The timezone the server counts the user's days in, which can differ from
 * the browser's: after travel, the new timezone only takes effect once the
 * current day ends in the old one.
 */
export function useStreakClock() {
  const query = useQuery({
    queryKey: streakKeys.clock,
    queryFn: async () => {
      const { data, error } = await createClient()
        .rpc("sync_timezone", { p_timezone: browserTimezone() })
        .single();
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

  const now = useNow();
  const state = query.data;

  const switchAt = state?.next_timezone_at
    ? DateTime.fromISO(state.next_timezone_at)
    : null;
  const switched = switchAt !== null && switchAt <= now;

  const timezone =
    (switched ? state?.next_timezone : state?.current_timezone) ??
    browserTimezone();
  const local = now.setZone(timezone);

  return {
    isLoading: query.isLoading,
    timezone,
    today: local.toISODate()!,
    minutesLeftToday: local
      .startOf("day")
      .plus({ days: 1 })
      .diff(local, "minutes").minutes,
    pendingTimezone:
      state?.next_timezone && switchAt && !switched
        ? { timezone: state.next_timezone, at: switchAt }
        : null,
  };
}
