import { DateTime } from "luxon";

type TimezoneState = {
  current_timezone: string;
  next_timezone: string | null;
  next_timezone_at: string | null;
};

// Works out the user's current day, applying a scheduled timezone switch
export function getStreakClock(
  now: DateTime,
  state: TimezoneState | undefined,
  browserTimezone: string,
) {
  const switchAt = state?.next_timezone_at
    ? DateTime.fromISO(state.next_timezone_at)
    : null;
  const switched = switchAt !== null && switchAt <= now;

  const timezone =
    (switched ? state?.next_timezone : state?.current_timezone) ??
    browserTimezone;
  const local = now.setZone(timezone);
  // Add the day first: where clocks change at midnight, a day can start at 1:00
  const tomorrow = local.plus({ days: 1 }).startOf("day");

  return {
    timezone,
    today: local.toISODate()!,
    minutesLeftToday: tomorrow.diff(local, "minutes").minutes,
    pendingTimezone:
      state?.next_timezone && switchAt && !switched
        ? { timezone: state.next_timezone, at: switchAt }
        : null,
  };
}
