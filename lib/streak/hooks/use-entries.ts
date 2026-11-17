import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { streakKeys } from "@/lib/streak/query-keys";

export function useEntries(userId: string) {
  return useQuery({
    queryKey: streakKeys.entries(userId),
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("streak_entries")
        .select("*")
        .eq("user_id", userId)
        .order("entry_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
