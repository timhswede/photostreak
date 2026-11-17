"use client";

import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";

export function StreakPrompt() {
  const { today } = useStreakClock();
  const { prompt, isLoading, error } = useTodaysPrompt(today);

  return (
    <div className="flex w-full flex-col gap-3">
      {isLoading ? (
        <p className="text-sm text-muted-foreground">
          Loading today&apos;s prompt…
        </p>
      ) : error ? (
        <p role="alert" className="text-sm text-destructive">
          Failed to load today&apos;s prompt: {error.message}
        </p>
      ) : prompt ? (
        <div className="rounded-md border px-4 py-6">
          <p className="pb-3 text-xs leading-none font-medium text-muted-foreground">
            TODAY&apos;S PROMPT
          </p>
          <p className="pb-3 text-[1.5rem] font-bold">{prompt.prompt_text}</p>
          {prompt.prompt_description ? (
            <p className="text-[.85rem] text-muted-foreground">
              {prompt.prompt_description}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No prompt available for today.
        </p>
      )}
    </div>
  );
}
