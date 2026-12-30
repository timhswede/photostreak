import { DateTime } from "luxon";
import { describe, expect, it } from "vitest";
import { getStreakClock } from "@/lib/streak/streak-clock";

// The clock for a user in `timezone`, when it's `localTime` there
function clockAt(localTime: string, timezone: string) {
  const now = DateTime.fromISO(localTime, { zone: timezone });
  const state = {
    current_timezone: timezone,
    next_timezone: null,
    next_timezone_at: null,
  };
  return getStreakClock(now, state, "UTC");
}

describe("today", () => {
  it("changes at midnight", () => {
    const before = clockAt("2026-12-30T23:59", "America/Los_Angeles");
    expect(before.today).toBe("2026-12-30");
    expect(before.minutesLeftToday).toBe(1);

    const after = clockAt("2026-12-31T00:00", "America/Los_Angeles");
    expect(after.today).toBe("2026-12-31");
    expect(after.minutesLeftToday).toBe(24 * 60);
  });

  it("uses the saved timezone instead of the browser's", () => {
    const now = DateTime.fromISO("2026-12-30T20:00Z");
    const state = {
      current_timezone: "Asia/Tokyo",
      next_timezone: null,
      next_timezone_at: null,
    };
    const clock = getStreakClock(now, state, "America/New_York");
    expect(clock.timezone).toBe("Asia/Tokyo");
    expect(clock.today).toBe("2026-12-31");
  });

  it("uses the browser's timezone until the saved one loads", () => {
    const now = DateTime.fromISO("2026-12-30T20:00Z");
    const clock = getStreakClock(now, undefined, "America/New_York");
    expect(clock.timezone).toBe("America/New_York");
    expect(clock.today).toBe("2026-12-30");
  });
});

describe("daylight saving time", () => {
  it("has 23 hours when clocks go forward", () => {
    const clock = clockAt("2026-03-08T00:00", "America/New_York");
    expect(clock.minutesLeftToday).toBe(23 * 60);
  });

  it("has 25 hours when clocks go back", () => {
    const clock = clockAt("2026-11-01T00:00", "America/New_York");
    expect(clock.minutesLeftToday).toBe(25 * 60);
  });

  it("is a normal countdown once the clocks have changed", () => {
    const clock = clockAt("2026-03-08T22:00", "America/New_York");
    expect(clock.today).toBe("2026-03-08");
    expect(clock.minutesLeftToday).toBe(2 * 60);
  });

  // In Egypt the clocks go from midnight straight to 1:00
  it("ends at midnight on a day that started at 1:00", () => {
    const clock = clockAt("2026-04-24T22:00", "Africa/Cairo");
    expect(clock.minutesLeftToday).toBe(2 * 60);
  });

  it("ends on time when the next day starts at 1:00", () => {
    const clock = clockAt("2026-04-23T22:00", "Africa/Cairo");
    expect(clock.today).toBe("2026-04-23");
    expect(clock.minutesLeftToday).toBe(2 * 60);
  });
});

describe("timezone switch", () => {
  // Flew from Tokyo to New York; the switch is at midnight in Tokyo
  const state = {
    current_timezone: "Asia/Tokyo",
    next_timezone: "America/New_York",
    next_timezone_at: "2026-12-30T15:00:00Z",
  };

  it("stays on the old timezone until the switch", () => {
    const now = DateTime.fromISO("2026-12-30T14:59Z");
    const clock = getStreakClock(now, state, "America/New_York");
    expect(clock.timezone).toBe("Asia/Tokyo");
    expect(clock.today).toBe("2026-12-30");
    expect(clock.minutesLeftToday).toBe(1);
    expect(clock.pendingTimezone?.timezone).toBe("America/New_York");
  });

  it("uses the new timezone from the moment of the switch", () => {
    const now = DateTime.fromISO("2026-12-30T15:00Z");
    const clock = getStreakClock(now, state, "America/New_York");
    expect(clock.timezone).toBe("America/New_York");
    expect(clock.today).toBe("2026-12-30");
    expect(clock.minutesLeftToday).toBe(14 * 60);
    expect(clock.pendingTimezone).toBeNull();
  });
});
