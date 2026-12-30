import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useNow } from "@/lib/streak/hooks/use-now";
import { streakKeys } from "@/lib/streak/query-keys";
import { getStreakClock } from "@/lib/streak/streak-clock";

export function browserTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// The new timezone only takes effect once the current day ends in the old one.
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

  return {
    isLoading: query.isLoading,
    ...getStreakClock(now, query.data, browserTimezone()),
  };
}
