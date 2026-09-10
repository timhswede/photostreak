"use client"

import { useEntries } from "@/lib/streak/hooks/use-entries"
import { StreakCalendar } from "@/components/streak-calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function StreakCalendarCard({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const entries = useEntries(userId)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your streak calendar</CardTitle>
        <CardDescription>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {entries.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading calendar…</p>
        ) : entries.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Failed to load calendar: {entries.error.message}
          </p>
        ) : (
          <StreakCalendar entries={entries.data ?? []} timezone={timezone} />
        )}
      </CardContent>
    </Card>
  )
}
