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

type Urgency = "calm" | "soon" | "urgent" | "last-call" | "done";

const tiers: {
  minMinutesLeft: number;
  urgency: Urgency;
  headline: string;
  body: string;
}[] = [
  {
    minMinutesLeft: 480,
    urgency: "calm",
    headline: "You've got time today.",
    body: "Nothing posted yet. The day is still yours.",
  },
  {
    minMinutesLeft: 180,
    urgency: "soon",
    headline: "Don't leave it too late.",
    body: "Still a few hours to keep the streak alive.",
  },
  {
    minMinutesLeft: 60,
    urgency: "urgent",
    headline: "The day is running out.",
    body: "Get today's photo in before the day ends.",
  },
  {
    minMinutesLeft: 0,
    urgency: "last-call",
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
  const tier = postedToday
    ? {
        urgency: "done" as const,
        headline: "You showed up today.",
        body: "Today's photo is in. See you tomorrow.",
      }
    : (tiers.find((t) => minutesLeft >= t.minMinutesLeft) ??
      tiers[tiers.length - 1]);

  const showCountdown = !postedToday && minutesLeft < 180;
  const pending = clock.pendingTimezone;

  return (
    <section
      aria-label="Your streak"
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-5 text-card-foreground transition-colors",
        tier.urgency === "urgent" && "border-brand/40",
        tier.urgency === "last-call" && "border-brand bg-brand-subtle",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p
            className={cn(
              "text-base font-semibold",
              tier.urgency === "last-call" && "text-brand",
            )}
          >
            {tier.headline}
          </p>
          <p className="text-sm text-muted-foreground">{tier.body}</p>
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

      {showCountdown ? (
        <p
          className={cn(
            "flex items-baseline gap-2",
            tier.urgency === "last-call" ? "text-brand" : "text-foreground",
          )}
          aria-live="polite"
        >
          <span className="font-mono text-2xl font-medium tabular-nums">
            {formatTimeLeft(minutesLeft)}
          </span>
          <span className="text-sm text-muted-foreground">left today</span>
        </p>
      ) : !postedToday ? (
        <p className="text-sm text-muted-foreground">
          {formatTimeLeft(minutesLeft)} left today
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
