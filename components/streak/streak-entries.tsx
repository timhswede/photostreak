"use client";

import { useEntries } from "@/lib/streak/hooks/use-entries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function StreakEntries({ userId }: { userId: string }) {
  const entries = useEntries(userId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your streak entries</CardTitle>
        <CardDescription>
          {entries.isLoading
            ? "Loading entries…"
            : entries.data
              ? `${entries.data.length} entr${entries.data.length === 1 ? "y" : "ies"}`
              : "No entries"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {entries.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : null}
        {entries.isError ? (
          <p role="alert" className="text-sm text-destructive">
            Failed to load entries: {entries.error.message}
          </p>
        ) : null}
        {entries.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No streak entries yet. Create one above.
          </p>
        ) : null}
        <ul className="flex flex-col gap-3">
          {entries.data?.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-4 rounded-md border p-3 text-sm"
            >
              <div>
                <img
                  src={entry.photo_url}
                  alt={`Streak photo from ${entry.entry_date}`}
                  className="h-24 w-24 rounded-md object-cover"
                />
                <p className="font-medium">{entry.entry_date}</p>
                <p className="text-xs text-muted-foreground">
                  prompt: {entry.prompt_id ?? "—"}
                </p>
              </div>
              <a
                href={entry.photo_url}
                target="_blank"
                rel="noreferrer"
                className="text-xs underline underline-offset-4"
              >
                view photo
              </a>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
