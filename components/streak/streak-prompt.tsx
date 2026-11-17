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
        <div className="rounded-2xl border bg-card text-card-foreground flex flex-col gap-2 p-5">
          <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
            Today&apos;s prompt
          </p>
          <p className="text-2xl font-bold tracking-tight">
            {prompt.prompt_text}
          </p>
          {prompt.prompt_description ? (
            <p className="text-sm text-muted-foreground">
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
