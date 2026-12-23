"use client";

import { DateTime } from "luxon";
import type { Tables } from "@/lib/database.types";
import { photoUrl } from "@/lib/streak/photo-path";

/** Every photo, newest first. `onSelect` gets the photo's index in `entries`. */
export function StreakGrid({
  entries,
  onSelect,
}: {
  entries: Tables<"streak_entries">[];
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
            className="group relative aspect-square cursor-pointer overflow-hidden bg-muted outline-none has-[img:not([data-loaded])]:animate-pulse focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <img
              src={photoUrl(entry.thumb_path ?? entry.photo_path)}
              alt=""
              loading="lazy"
              ref={(img) => {
                if (img?.complete && img.naturalWidth > 0) {
                  img.dataset.loaded = "true";
                }
              }}
              onLoad={(event) => {
                event.currentTarget.dataset.loaded = "true";
              }}
              className="size-full object-cover opacity-0 transition-[opacity,scale] duration-300 group-hover:scale-105 data-loaded:opacity-100 motion-reduce:transition-none"
            />
          </button>
        );
      })}
    </div>
  );
}
