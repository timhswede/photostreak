"use client";

import { DateTime } from "luxon";
import { Eye } from "lucide-react";
import { getPrompt } from "@/lib/streak/get-prompt";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";

/**
 * Once today's photo is in, reveals tomorrow's prompt so there's time to
 * look for the shot. Prompts are picked per date, so tomorrow's is known now.
 */
export function StreakTomorrow({ userId }: { userId: string }) {
  const { today, isLoading } = useStreakClock();
  const entries = useEntries(userId);
  const prompts = usePrompts();

  const postedToday = entries.data?.some((entry) => entry.entry_date === today);
  if (isLoading || !postedToday || !prompts.data) return null;

  const tomorrow = DateTime.fromISO(today).plus({ days: 1 }).toISODate()!;
  const prompt = getPrompt(tomorrow, prompts.data);
  if (!prompt) return null;

  return (
    <section
      aria-label="Tomorrow's prompt"
      className="flex animate-in flex-col gap-1.5 rounded-2xl border bg-card p-5 text-card-foreground duration-500 fade-in slide-in-from-bottom-2"
    >
      <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
        Tomorrow&apos;s prompt
      </p>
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
