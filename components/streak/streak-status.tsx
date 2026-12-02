"use client";

import { useMemo } from "react";
import { Flame } from "lucide-react";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { calculateStreak } from "@/lib/streak/calculate-streak";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { cn } from "@/lib/utils";

function timezoneLabel(timezone: string): string {
  return (timezone.split("/").pop() ?? timezone).replaceAll("_", " ");
}

function formatTimeLeft(minutes: number): string {
  const total = Math.max(0, Math.floor(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

type Tone = "normal" | "urgent" | "last-call";
type Status = { tone: Tone; headline: string; body: string };

const COUNTDOWN_UNDER_MINUTES = 180;

const POSTED: Status = {
  tone: "normal",
  headline: "You showed up today.",
  body: "Today's photo is in. See you tomorrow.",
};

const TIERS: (Status & { from: number })[] = [
  {
    from: 480,
    tone: "normal",
    headline: "You've got time today.",
    body: "Nothing posted yet. The day is still yours.",
  },
  {
    from: COUNTDOWN_UNDER_MINUTES,
    tone: "normal",
    headline: "Don't leave it too late.",
    body: "Still a few hours to keep the streak alive.",
  },
  {
    from: 60,
    tone: "urgent",
    headline: "The day is running out.",
    body: "Get today's photo in before the day ends.",
  },
  {
    from: 0,
    tone: "last-call",
    headline: "Last call.",
    body: "Under an hour left. Don't lose your streak!",
  },
];

export function StreakStatus({ userId }: { userId: string }) {
  const clock = useStreakClock();
  const entries = useEntries(userId);

  const { streak, postedToday } = useMemo(() => {
    const days = (entries.data ?? []).map((entry) => entry.entry_date);
    return {
      streak: calculateStreak(days, clock.today),
      postedToday: days.includes(clock.today),
    };
  }, [entries.data, clock.today]);

  if (entries.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Failed to load your streak: {entries.error.message}
      </p>
    );
  }

  if (!entries.data || clock.isLoading) {
    return (
      <div
        aria-hidden
        className="h-[11.5rem] animate-pulse rounded-2xl border bg-card"
      />
    );
  }

  const minutesLeft = clock.minutesLeftToday;
  const status = postedToday
    ? POSTED
    : TIERS.find((tier) => minutesLeft >= tier.from)!;
  const isLastCall = status.tone === "last-call";
  const isCountdown = minutesLeft < COUNTDOWN_UNDER_MINUTES;
  const pending = clock.pendingTimezone;

  return (
    <section
      aria-label="Your streak"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground transition-colors",
        status.tone === "urgent" && "border-brand/40",
        isLastCall && "border-brand bg-brand-subtle",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p
            className={cn(
              "text-base font-semibold",
              isLastCall && "text-brand",
            )}
          >
            {status.headline}
          </p>
          <p className="text-sm text-muted-foreground">{status.body}</p>
        </div>

        <div className="flex shrink-0 flex-col items-end">
          <div
            className={cn(
              "flex items-center gap-1",
              streak > 0 ? "text-brand" : "text-muted-foreground",
            )}
          >
            <Flame className="size-5" aria-hidden />
            {/* Keyed so a new value animates in when the streak grows. */}
            <span
              key={streak}
              className="animate-in font-mono text-3xl leading-none font-medium tabular-nums duration-500 fade-in slide-in-from-bottom-2"
            >
              {streak}
            </span>
          </div>
          <span className="mt-1 text-xs text-muted-foreground">day streak</span>
        </div>
      </div>

      {!postedToday ? (
        <p
          aria-live={isCountdown ? "polite" : undefined}
          className={cn(
            "flex items-baseline",
            isCountdown ? "gap-2" : "gap-1",
            isLastCall ? "text-brand" : "text-foreground",
          )}
        >
          <span
            className={
              isCountdown
                ? "font-mono text-2xl font-medium tabular-nums"
                : "text-sm text-muted-foreground"
            }
          >
            {formatTimeLeft(minutesLeft)}
          </span>
          <span className="text-sm text-muted-foreground">left today</span>
        </p>
      ) : null}

      <StreakCalendarWeek userId={userId} />

      {pending ? (
        <p className="text-xs text-muted-foreground">
          Your days switch to {timezoneLabel(pending.timezone)} at{" "}
          {pending.at.setZone(clock.timezone).toFormat("h:mm a")}{" "}
          {timezoneLabel(clock.timezone)} time, when today ends.
        </p>
      ) : null}
    </section>
  );
}
