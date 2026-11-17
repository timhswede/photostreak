"use client";

import { useMemo } from "react";
import { DateTime } from "luxon";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { cn } from "@/lib/utils";

const DAYS = 7;

export function StreakCalendarWeek({ userId }: { userId: string }) {
  const { today } = useStreakClock();
  const entries = useEntries(userId);

  const week = useMemo(() => {
    const posted = new Set(
      (entries.data ?? []).map((entry) => entry.entry_date),
    );

    return Array.from({ length: DAYS }, (_, index) => {
      const day = DateTime.fromISO(today).minus({ days: DAYS - 1 - index });
      const key = day.toISODate()!;

      return {
        key,
        weekday: day.toFormat("ccccc"),
        dayOfMonth: day.day,
        posted: posted.has(key),
        today: key === today,
      };
    });
  }, [entries.data, today]);

  if (entries.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading calendar…</p>;
  }

  if (entries.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Failed to load calendar: {entries.error.message}
      </p>
    );
  }

  return (
    <div className="rounded-2xl border bg-card text-card-foreground grid grid-cols-7 gap-2 px-4 py-3 sm:gap-3 sm:px-5">
      {week.map((day) => (
        <div key={day.key} className="flex flex-col items-center gap-2">
          <span className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
            {day.weekday}
          </span>
          <span
            className={cn(
              "flex aspect-square w-full max-w-11 items-center justify-center rounded-xl text-sm tabular-nums select-none",
              day.posted
                ? "bg-brand font-semibold text-brand-foreground"
                : day.today
                  ? "font-medium text-brand ring-1 ring-brand ring-inset"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {day.dayOfMonth}
          </span>
        </div>
      ))}
    </div>
  );
}
