"use client"

import { useMemo } from "react"
import { DateTime } from "luxon"
import { Calendar } from "@/components/ui/calendar"

export type StreakCalendarEntry = {
  created_at: string
}

export function StreakCalendar({
  entries,
  timezone,
}: {
  entries: StreakCalendarEntry[]
  timezone: string
}) {
  const completedDays = useMemo(() => {
    const days = new Set<string>()

    for (const entry of entries) {
      const day = DateTime.fromISO(entry.created_at, { zone: "utc" })
        .setZone(timezone)
        .toISODate()
      if (day) days.add(day)
    }

    return [...days].sort().map((day) => DateTime.fromISO(day).toJSDate())
  }, [entries, timezone])

  return (
    <Calendar
      mode="single"
      onSelect={() => {
      }}
      modifiers={{ completed: completedDays }}
      modifiersClassNames={{
        completed: "bg-primary text-primary-foreground",
      }}
      className="rounded-md border shadow-sm p-3"
    />
  )
}