import { DateTime } from "luxon";

// Days are `entry_date` values ("YYYY-MM-DD"), fixed by the server when the
// entry was submitted, so past days never move when the user travels.

function previousDay(day: string): string {
  return DateTime.fromISO(day).minus({ days: 1 }).toISODate()!;
}

/** Consecutive days ending today, or yesterday if today isn't posted yet. */
export function calculateStreak(days: string[], today: string): number {
  const posted = new Set(days);

  let cursor = posted.has(today) ? today : previousDay(today);
  let streak = 0;

  while (posted.has(cursor)) {
    streak += 1;
    cursor = previousDay(cursor);
  }

  return streak;
}

export function calculateLongestStreak(days: string[]): number {
  const sorted = [...new Set(days)].sort();

  let longest = 0;
  let run = 0;
  let previous: string | null = null;

  for (const day of sorted) {
    run = previous !== null && previousDay(day) === previous ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  return longest;
}
