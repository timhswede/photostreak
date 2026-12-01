import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export function usePromptFor(day: string | null) {
  return useQuery({
    queryKey: ["prompts", "for", day],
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
