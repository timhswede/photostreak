import { useMemo } from "react";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";
import { getPrompt } from "@/lib/streak/get-prompt";

export function useTodaysPrompt(today: string) {
  const { data: prompts, isLoading, error } = usePrompts();

  const todaysPrompt = useMemo(
    () => (prompts ? getPrompt(today, prompts) : null),
    [prompts, today],
  );

  return { prompt: todaysPrompt, isLoading, error };
}
