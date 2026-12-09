"use client";

import { useState } from "react";
import { PhotoViewer } from "@/components/streak/photo-viewer";
import { StreakCalendar } from "@/components/streak/streak-calendar";
import { StreakGrid } from "@/components/streak/streak-grid";
import { useEntries } from "@/lib/streak/hooks/use-entries";

export function ProfileActivity({
  userId,
  userName,
  avatarPath,
}: {
  userId: string;
  userName: string;
  avatarPath: string | null;
}) {
  const entries = useEntries(userId);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (entries.isLoading) {
    return (
      <div
        aria-hidden
        className="h-80 animate-pulse rounded-2xl border bg-card"
      />
    );
  }

  if (entries.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Failed to load your photos: {entries.error.message}
      </p>
    );
  }

  const list = entries.data ?? [];

  return (
    <>
      <StreakCalendar
        userId={userId}
        onDayClick={(day) => {
          const index = list.findIndex((entry) => entry.entry_date === day);
          if (index !== -1) setOpenIndex(index);
        }}
      />
      <StreakGrid entries={list} onSelect={setOpenIndex} />
      <PhotoViewer
        entries={list}
        startIndex={openIndex}
        userName={userName}
        avatarPath={avatarPath}
        editable
        onClose={() => setOpenIndex(null)}
      />
    </>
  );
}
