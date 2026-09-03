import { DateTime } from 'luxon';

interface StreakEntry {
  entry_date: string;
}

function toLocalDate(isoUtc: string, timezone: string): string {
  return DateTime.fromISO(isoUtc, { zone: 'utc' })
    .setZone(timezone)
    .toISODate()!;
}

export function calculateStreak(
  entries: StreakEntry[],
  timezone: string,
  now: DateTime = DateTime.now().setZone(timezone)
): number {
  if (entries.length === 0) return 0;

  const uniqueDates = new Set(entries.map((e) => toLocalDate(e.entry_date, timezone)));

  const today = now.toISODate();
  const yesterday = now.minus({ days: 1 }).toISODate();

  if (!uniqueDates.has(today!) && !uniqueDates.has(yesterday!)) {
    return 0;
  }

  let cursor = uniqueDates.has(today!) ? now : now.minus({ days: 1 });
  let streak = 0;

  while (uniqueDates.has(cursor.toISODate()!)) {
    streak += 1;
    cursor = cursor.minus({ days: 1 });
  }

  return streak;
}