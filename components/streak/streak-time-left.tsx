"use client";

import { DateTime } from "luxon";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { toLocalDay } from "@/lib/streak/calculate-streak";
import { cn } from "@/lib/utils";

const timeStatus = [
  {
    minMinutesLeft: 480,
    headline: "You've got time today.",
    body: "Nothing posted yet. The day is still yours.",
  },
  {
    minMinutesLeft: 180,
    headline: "Don't leave it too late.",
    body: "Nothing posted yet. Still a few hours to keep the streak alive.",
  },
  {
    minMinutesLeft: 60,
    headline: "The day is running out.",
    body: "Nothing posted yet. Time is short, get today's photo in before the day ends.",
  },
  {
    minMinutesLeft: 0,
    headline: "Last call.",
    body: "Nothing posted yet. Under an hour left, don't lose your streak!",
  },
];

const postedStatus = {
  headline: "You showed up today.",
  body: "Today's photo is in. Nothing more to do until tomorrow.",
};

export function StreakTimeLeft({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const entries = useEntries(userId);

  if (!entries.data) return null;

  const now = DateTime.now().setZone(timezone);
  const todaysPhoto = entries.data.some(
    (entry) => toLocalDay(entry.created_at, timezone) === now.toISODate(),
  );

  const minutesLeft = now
    .startOf("day")
    .plus({ days: 1 })
    .diff(now, "minutes").minutes;
    
  const status = todaysPhoto
    ? postedStatus
    : (timeStatus.find((tier) => minutesLeft >= tier.minMinutesLeft) ??
      timeStatus[timeStatus.length - 1]);

  return (
    <div
      className={cn(
        "flex flex-col gap-1 text-center",
      )}
    >
      <p className="text-[0.875rem] font-medium text-neutral-700">{status.headline}</p>
      <p className="text-[0.75rem] text-neutral-500">{status.body}</p>
    </div>
  );
}
