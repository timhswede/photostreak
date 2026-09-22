import { DateTime } from "luxon";

interface StreakEntry {
  created_at: string;
}

export function toLocalDay(isoUtc: string, timezone: string): string {
  return DateTime.fromISO(isoUtc, { zone: "utc" })
    .setZone(timezone)
    .toISODate()!;
}

export function calculateStreak(
  entries: StreakEntry[],
  timezone: string,
  now: DateTime = DateTime.now().setZone(timezone),
): number {
  const dates = new Set(
    entries.map((e) => toLocalDay(e.created_at, timezone)),
  );

  // A streak can end today or yesterday; start the walk at whichever exists.
  let cursor = dates.has(now.toISODate()!) ? now : now.minus({ days: 1 });
  let streak = 0;

  while (dates.has(cursor.toISODate()!)) {
    streak += 1;
    cursor = cursor.minus({ days: 1 });
  }

  return streak;
}

export function calculateLongestStreak(
  entries: StreakEntry[],
  timezone: string,
): number {
  const days = [
    ...new Set(entries.map((e) => toLocalDay(e.created_at, timezone))),
  ].sort();

  let longest = 0;
  let run = 0;
  let previous: string | null = null;

  for (const day of days) {
    const isConsecutive =
      previous !== null &&
      DateTime.fromISO(previous).plus({ days: 1 }).toISODate() === day;

    run = isConsecutive ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return longest;
}
