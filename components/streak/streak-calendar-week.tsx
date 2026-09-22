"use client";

import { useMemo } from "react";
import { DateTime } from "luxon";
import { toLocalDay } from "@/lib/streak/calculate-streak";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { cn } from "@/lib/utils";

const DAYS = 7;
const TODAY = DateTime.now().toISODate()!;

export function StreakCalendarWeek({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const entries = useEntries(userId);

  const week = useMemo(() => {
    const posted = new Set(
      (entries.data ?? []).map((entry) =>
        toLocalDay(entry.created_at, timezone),
      ),
    );

    return Array.from({ length: DAYS }, (_, index) => {
      const day = DateTime.fromISO(TODAY).minus({ days: DAYS - 1 - index });
      const key = day.toISODate()!;

      return {
        key,
        weekday: day.toFormat("ccccc"),
        dayOfMonth: day.day,
        posted: posted.has(key),
        today: key === TODAY,
      };
    });
  }, [entries.data, timezone]);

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
    <div className="mx-auto w-full overflow-hidden">
    <div className="flex items-center justify-between pb-5">
      <p className="text-[0.65rem] font-medium tracking-widest text-[#8B8880] uppercase">
        Activity
      </p>
      <div className="flex items-center gap-2.5">
        <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
          <span className="h-2 w-2 rounded-[0.2rem] bg-[#FF5028]" />
          Posted
        </span>
        <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
          <span className="h-2 w-2 rounded-[0.2rem] bg-[#E6E4DE]" />
          Missed
        </span>
        <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
          <span className="h-2 w-2 rounded-[0.2rem] ring-1 ring-[#FF5028]/50" />
          Today
        </span>
      </div>
    </div>
    <div className="mx-auto w-full border rounded-lg p-5">
      <div className="grid grid-cols-7 gap-1">
        {week.map((day) => (
          <div key={day.key} className="flex flex-col items-center gap-1.5">
            <span className="text-[0.65rem] font-medium tracking-wider text-[#8B8880] uppercase">
              {day.weekday}
            </span>
            <span
              className={cn(
                "flex aspect-square w-full items-center justify-center rounded-[0.65rem] text-[0.85rem] tabular-nums select-none",
                day.posted
                  ? "bg-[#FF5028] font-medium text-white"
                  : day.today
                    ? "text-[#FF5028] ring-1 ring-[#FF5028]"
                    : "text-[#8B8880]",
              )}
            >
              {day.dayOfMonth}
            </span>
          </div>
        ))}
      </div>
    </div>
    </div>
  );
}
