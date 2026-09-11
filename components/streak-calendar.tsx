"use client"

import { useMemo } from "react"
import { DateTime } from "luxon"
import { useEntries } from "@/lib/streak/hooks/use-entries"
import { Calendar } from "@/components/ui/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function StreakCalendar({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const entries = useEntries(userId)

  const { completedDays, oldestMonth } = useMemo(() => {
    const days = new Set<string>()

    for (const entry of entries.data ?? []) {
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
  }, [entries.data, timezone])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your streak calendar</CardTitle>
        <CardDescription></CardDescription>
      </CardHeader>
      <CardContent>
        {entries.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading calendar…</p>
        ) : entries.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Failed to load calendar: {entries.error.message}
          </p>
        ) : (
          <Calendar
            mode="single"
            onSelect={() => {}}
            modifiers={{ completed: completedDays }}
            startMonth={oldestMonth}
            endMonth={new Date()}
            modifiersClassNames={{
              completed: "bg-primary text-primary-foreground",
            }}
            className="rounded-md border shadow-sm p-3"
          />
        )}
      </CardContent>
    </Card>
  )
}