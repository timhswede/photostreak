import { useSyncExternalStore } from "react";
import { DateTime } from "luxon";

// One shared clock for the whole page, ticking on each minute boundary, so
// every component rolls over to a new day at the same moment.

const listeners = new Set<() => void>();
let current = DateTime.now().startOf("minute");
let timer: ReturnType<typeof setTimeout> | undefined;

// Returns the same object until the minute changes, which is what
// useSyncExternalStore requires of a snapshot.
function read(): DateTime {
  const minute = DateTime.now().startOf("minute");
  if (!minute.equals(current)) current = minute;
  return current;
}

function scheduleTick() {
  timer = setTimeout(() => {
    read();
    listeners.forEach((notify) => notify());
    scheduleTick();
  }, 60_000 - (Date.now() % 60_000));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) scheduleTick();
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0) clearTimeout(timer);
  };
}

/** The current time, truncated to the minute and shared across components. */
export function useNow(): DateTime {
  return useSyncExternalStore(subscribe, read, read);
}
