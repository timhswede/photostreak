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
  const { completedDays, oldestMonth } = useMemo(() => {
    const days = new Set<string>()

    for (const entry of entries) {
      const day = DateTime.fromISO(entry.created_at, { zone: "utc" })
        .setZone(timezone)
        .toISODate()
      if (day) days.add(day)
    }

    const sortedDays = [...days].sort()

    return {
      completedDays: sortedDays.map((day) => DateTime.fromISO(day).toJSDate()),
      oldestMonth: sortedDays[0]
        ? DateTime.fromISO(sortedDays[0]).startOf("month").toJSDate()
        : new Date(),
    }
  }, [entries, timezone])

  return (
    <Calendar
      mode="single"
      onSelect={() => {
      }}
      modifiers={{ completed: completedDays }}
      startMonth={oldestMonth}
      endMonth={new Date()}
      modifiersClassNames={{
        completed: "bg-primary text-primary-foreground",
      }}
      className="rounded-md border shadow-sm p-3"
    />
  )
}