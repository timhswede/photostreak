import { useMemo } from "react";
import { DateTime } from "luxon";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";
import { getPrompt } from "@/lib/streak/get-prompt";

export function useTodaysPrompt(timezone: string) {
  const { data: prompts, isLoading, error } = usePrompts();

  const localDate = DateTime.now().setZone(timezone).toISODate()!;

  const todaysPrompt = useMemo(
    () => (prompts ? getPrompt(localDate, prompts) : null),
    [prompts, localDate],
  );

  return { prompt: todaysPrompt, isLoading, error };
}
