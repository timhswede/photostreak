"use client";

import { useMemo } from "react";
import { DateTime } from "luxon";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { cn } from "@/lib/utils";

const TODAY = DateTime.now().toISODate()!;

function toLocalDay(createdAt: string, timezone: string): string {
  return DateTime.fromISO(createdAt, { zone: "utc" })
    .setZone(timezone)
    .toISODate()!;
}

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
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const entries = useEntries(userId);

  const { postedDays, oldestDay } = useMemo(() => {
    const days = [
      ...new Set(
        (entries.data ?? []).map((entry) =>
          toLocalDay(entry.created_at, timezone),
        ),
      ),
    ].sort();

    const oldest = days[0] ?? TODAY;

    return {
      postedDays: days.map((day) => DateTime.fromISO(day).toJSDate()),
      oldestDay: oldest < TODAY ? oldest : TODAY,
    };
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

  const today = DateTime.fromISO(TODAY).toJSDate();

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
    <div className="p-10 border rounded-lg ">
    <Calendar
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
                  "flex aspect-square w-full items-center justify-center rounded-[0.65rem] text-[0.85rem] tabular-nums select-none",
                  modifiers.today
                    ? "text-[#FF5028] ring-1 ring-[#FF5028]"
                    : "text-[#8B8880]",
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
              className="aspect-square w-full cursor-pointer rounded-[0.65rem] bg-[#FF5028] text-[0.81rem] font-medium text-white tabular-nums transition-colors hover:bg-[#FF5028]/90 focus-visible:ring-2 focus-visible:ring-[#FF5028]/50"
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
