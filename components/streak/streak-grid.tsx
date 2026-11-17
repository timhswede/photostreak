"use client";

import { DateTime } from "luxon";
import type { Database } from "@/lib/database.types";

type Entry = Database["public"]["Tables"]["streak_entries"]["Row"];

/** Every photo, newest first. `onSelect` gets the photo's index in `entries`. */
export function StreakGrid({
  entries,
  onSelect,
}: {
  entries: Entry[];
  onSelect: (index: number) => void;
}) {
  if (!entries.length) {
    return <p className="text-sm text-muted-foreground">No photos yet.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-0.5">
      {entries.map((entry, index) => {
        const date = DateTime.fromISO(entry.entry_date);
        return (
          <button
            key={entry.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`Open photo from ${date.toFormat("DDD")}`}
            className="group relative aspect-square cursor-pointer overflow-hidden bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <img
              src={entry.photo_url}
              alt=""
              loading="lazy"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </button>
        );
      })}
    </div>
  );
}
