import { DateTime } from "luxon";

interface StreakEntry {
  created_at: string;
}

function toLocalDate(isoUtc: string, timezone: string): string {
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
    entries.map((e) => toLocalDate(e.created_at, timezone)),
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
