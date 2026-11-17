"use client";

import { useMemo } from "react";
import {
  calculateLongestStreak,
  calculateStreak,
} from "@/lib/streak/calculate-streak";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";

export function ProfileStats({ userId }: { userId: string }) {
  const { today } = useStreakClock();
  const entries = useEntries(userId);

  const { streak, longestStreak, totalDays } = useMemo(() => {
    const days = (entries.data ?? []).map((entry) => entry.entry_date);

    return {
      streak: calculateStreak(days, today),
      longestStreak: calculateLongestStreak(days),
      totalDays: new Set(days).size,
    };
  }, [entries.data, today]);

  const matchingBest = streak > 0 && streak >= longestStreak;

  return (
    <div className="flex flex-col">
      <div className="mb-2.5 rounded-2xl border border-[#E6E4DE] bg-white p-5">
        <p className="text-[0.65rem] font-medium tracking-widest text-[#8B8880] uppercase">
          Current streak
        </p>
        <div className="mt-2.5 flex items-end justify-between">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[3.25rem] leading-[0.85] font-medium text-[#FF5028] tabular-nums">
              {streak}
            </span>
            <span className="text-xs text-[#8B8880]">days</span>
          </div>
        </div>
        <p className="mt-3 text-[0.65rem] text-[#8B8880]">
          {matchingBest
            ? "Matching your best run."
            : `${longestStreak - streak} days from your best run.`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[#E6E4DE] bg-white p-3.5">
          <div className="font-mono text-[2rem] leading-none font-medium text-[#1C1B18] tabular-nums">
            {longestStreak}
          </div>
          <div className="mt-2 text-[0.65rem] leading-tight text-[#8B8880]">
            Best streak
          </div>
        </div>
        <div className="rounded-xl border border-[#E6E4DE] bg-white p-3.5">
          <div className="font-mono text-[2rem] leading-none font-medium text-[#1C1B18] tabular-nums">
            {totalDays}
          </div>
          <div className="mt-2 text-[0.65rem] leading-tight text-[#8B8880]">
            Total days
          </div>
        </div>
      </div>
    </div>
  );
}
