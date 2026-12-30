"use client";

import { DateTime } from "luxon";
import { Eye, Lock } from "lucide-react";
import { useDailyPrompt } from "@/lib/streak/hooks/use-daily-prompt";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { useStreakStats } from "@/lib/streak/hooks/use-streak-stats";

const eyebrow =
  "text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase";

export function PromptTomorrow({ userId }: { userId: string }) {
  const { today, isLoading } = useStreakClock();
  const stats = useStreakStats(userId);
  const postedToday = stats.data?.posted_today;
  const tomorrow = DateTime.fromISO(today).plus({ days: 1 }).toISODate()!;
  const { data: prompt } = useDailyPrompt(
    isLoading || !postedToday ? null : tomorrow,
  );

  if (!stats.data) return null;

  if (!postedToday) {
    return (
      <section
        aria-label="Tomorrow's prompt"
        className="flex items-center gap-4 rounded-2xl border bg-card p-5 text-card-foreground"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Lock className="size-4" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <p className={eyebrow}>Tomorrow&apos;s prompt</p>
          <p className="text-sm text-muted-foreground">
            Post today&apos;s photo to reveal tomorrow&apos;s prompt.
          </p>
        </div>
      </section>
    );
  }

  if (!prompt) return null;

  return (
    <section
      aria-label="Tomorrow's prompt"
      className="flex animate-in flex-col gap-1.5 rounded-2xl border bg-card p-5 text-card-foreground"
    >
      <p className={eyebrow}>Tomorrow&apos;s prompt</p>
      <h2 className="text-lg font-semibold tracking-tight">
        {prompt.prompt_text}
      </h2>
      {prompt.prompt_description ? (
        <p className="text-sm text-muted-foreground">
          {prompt.prompt_description}
        </p>
      ) : null}
      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Eye className="size-3.5" aria-hidden />
        Start looking for it today.
      </p>
    </section>
  );
}
