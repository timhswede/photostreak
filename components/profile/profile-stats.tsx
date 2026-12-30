"use client";

import { useStreakStats } from "@/lib/streak/hooks/use-streak-stats";

function formatDays(count: number) {
  return `${count} ${count === 1 ? "day" : "days"}`;
}

function bestRunNote(streak: number, longestStreak: number) {
  if (longestStreak === 0) return "Post today to start your first streak.";
  if (streak === 0)
    return `Your best run is ${formatDays(longestStreak)}. Post today to start a new one.`;
  if (streak >= longestStreak) return "Matching your best run.";
  return `${formatDays(longestStreak - streak)} from your best run.`;
}

export function ProfileStats({ userId }: { userId: string }) {
  const stats = useStreakStats(userId);

  if (stats.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Failed to load your stats: {stats.error.message}
      </p>
    );
  }

  if (!stats.data) {
    return (
      <div
        aria-hidden
        className="h-[15.5rem] animate-pulse rounded-2xl border bg-card"
      />
    );
  }

  const {
    current_streak: streak,
    longest_streak: longestStreak,
    total_days: totalDays,
  } = stats.data;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border bg-card text-card-foreground p-5">
        <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
          Current streak
        </p>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono text-[3.25rem] leading-[0.85] font-medium text-brand tabular-nums">
            {streak}
          </span>
          <span className="text-sm text-muted-foreground">
            {streak === 1 ? "day" : "days"}
          </span>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {bestRunNote(streak, longestStreak)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border bg-card text-card-foreground p-4">
          <div className="font-mono text-[2rem] leading-none font-medium tabular-nums">
            {longestStreak}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">Best streak</div>
        </div>
        <div className="rounded-2xl border bg-card text-card-foreground p-4">
          <div className="font-mono text-[2rem] leading-none font-medium tabular-nums">
            {totalDays}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">Total days</div>
        </div>
      </div>
    </div>
  );
}
