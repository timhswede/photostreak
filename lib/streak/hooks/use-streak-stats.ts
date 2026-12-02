import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { streakKeys } from "@/lib/streak/query-keys";

// Current streak, longest streak, total days and whether today is posted, calculated by `streak_stats` in the database.
export function useStreakStats(userId: string) {
  const { today, isLoading } = useStreakClock();

  return useQuery({
    queryKey: streakKeys.stats(userId, today),
    queryFn: async () => {
      const { data, error } = await createClient().rpc("streak_stats").single();
      if (error) throw error;
      return data;
    },
    enabled: !isLoading,
  });
}
