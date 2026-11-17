"use client";

import { DateTime } from "luxon";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";

// Today's date as the streak counts it, which can differ from the device's
// date while a timezone switch is pending.
export function StreakDate() {
  const { today, isLoading } = useStreakClock();

  if (isLoading) return null;

  return (
    <p className="text-sm text-muted-foreground">
      {DateTime.fromISO(today).toFormat("cccc, LLLL d")}
    </p>
  );
}
