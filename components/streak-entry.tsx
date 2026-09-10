"use client";

import { useState } from "react";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateStreak } from "@/lib/streak/calculate-streak";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";

export function StreakEntry({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const {
    prompt: todaysPrompt,
    isLoading: isPromptLoading,
    error: promptError,
  } = useTodaysPrompt(timezone);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId, timezone);
  const streak = calculateStreak(entries.data ?? [], timezone);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!todaysPrompt || !photoFile) return;

    createEntry.mutate({ file: photoFile, promptId: todaysPrompt.id });
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Create a streak entry</CardTitle>
          <CardDescription>Log today&apos;s photo against a prompt.</CardDescription>
          <CardDescription>
            Current streak: {streak} day{streak === 1 ? "" : "s"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            <FieldGroup>
              <Field>
                <FieldLabel>Today&apos;s prompt</FieldLabel>
                {isPromptLoading ? (
                  <p className="text-sm text-muted-foreground">
                    Loading today&apos;s prompt…
                  </p>
                ) : promptError ? (
                  <p role="alert" className="text-sm text-destructive">
                    Failed to load today&apos;s prompt: {promptError.message}
                  </p>
                ) : todaysPrompt ? (
                  <div className="rounded-md border bg-muted/30 p-3">
                    <p className="text-sm font-medium">
                      {todaysPrompt.prompt_text}
                    </p>
                    {todaysPrompt.prompt_description ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {todaysPrompt.prompt_description}
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No prompt available for today.
                  </p>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="photo">Photo</FieldLabel>
                <Input
                  id="photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setPhotoFile(e.target.files?.[0] ?? null)
                  }
                />
              </Field>
              <Button
                type="submit"
                disabled={createEntry.isPending || !photoFile || !todaysPrompt}
              >
                {createEntry.isPending ? "Saving…" : "Create entry"}
              </Button>

              {createEntry.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {createEntry.error.message}
                </p>
              ) : null}
              {createEntry.isSuccess ? (
                <p role="status" className="text-sm text-emerald-600">
                  Entry created!
                </p>
              ) : null}
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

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
                    alt={`Streak photo from ${entry.created_at}`}
                    className="h-24 w-24 rounded-md object-cover"
                  />
                  <p className="font-medium">{entry.created_at}</p>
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
    </div>
  );
}