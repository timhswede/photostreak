import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { streakKeys } from "@/lib/streak/query-keys";

export function useDailyPrompt(day: string | null) {
  return useQuery({
    queryKey: streakKeys.promptFor(day),
    queryFn: async () => {
      const { data, error } = await createClient()
        .rpc("prompt_for", { p_day: day! })
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: day !== null,
    staleTime: Infinity,
  });
}
