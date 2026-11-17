"use client";

import { useMemo } from "react";
import { DateTime } from "luxon";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { cn } from "@/lib/utils";
import { StreakLegend } from "@/components/streak/streak-legend";

function dayKey(date: Date): string {
  return DateTime.fromJSDate(date).toISODate()!;
}

export function StreakCalendar({
  userId,
  onDayClick,
}: {
  userId: string;
  onDayClick?: (date: string) => void;
}) {
  const { today: todayKey } = useStreakClock();
  const entries = useEntries(userId);

  const { postedDays, oldestDay } = useMemo(() => {
    const days = [
      ...new Set((entries.data ?? []).map((entry) => entry.entry_date)),
    ].sort();

    const oldest = days[0] ?? todayKey;

    return {
      postedDays: days.map((day) => DateTime.fromISO(day).toJSDate()),
      oldestDay: oldest < todayKey ? oldest : todayKey,
    };
  }, [entries.data, todayKey]);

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

  const today = DateTime.fromISO(todayKey).toJSDate();

  return (
    <div className="mx-auto flex w-full flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between">
        <h2 className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
          Activity
        </h2>
        <StreakLegend />
      </div>
      <div className="rounded-2xl border bg-card text-card-foreground p-6">
        <Calendar
          className="bg-transparent"
          defaultMonth={today}
          startMonth={DateTime.fromISO(oldestDay).toJSDate()}
          endMonth={today}
          showOutsideDays={false}
          disabled={{ after: today }}
          modifiers={{ posted: postedDays }}
          onDayClick={(day, modifiers) => {
            if (modifiers.posted) onDayClick?.(dayKey(day));
          }}
          components={{
            DayButton: ({ day, modifiers, children, ...props }) => {
              if (!modifiers.posted) {
                return (
                  <span
                    className={cn(
                      "flex aspect-square w-full items-center justify-center rounded-xl text-sm tabular-nums select-none",
                      modifiers.today
                        ? "font-medium text-brand ring-1 ring-brand ring-inset"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {children}
                  </span>
                );
              }

              return (
                <CalendarDayButton
                  day={day}
                  modifiers={modifiers}
                  {...props}
                  className="aspect-square w-full cursor-pointer rounded-xl bg-brand text-sm font-semibold text-brand-foreground tabular-nums transition-colors hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-brand/50"
                >
                  {children}
                </CalendarDayButton>
              );
            },
          }}
        />
      </div>
    </div>
  );
}
