"use client";

import { useState } from "react";
import { useStreakEntries } from "@/lib/hooks/use-streak-entries";
import { useCreateStreakEntry } from "@/lib/hooks/use-create-streak-entry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateStreak } from "@/lib/streak";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { uploadPhoto } from "@/lib/upload-photo";

type PromptOption = {
  id: string;
  prompt_date: string | null;
  prompt_text: string;
};

export function StreakEntry({
  userId,
  prompts,
}: {
  userId: string;
  prompts: PromptOption[];
}) {
  const [promptId, setPromptId] = useState(prompts[0]?.id ?? "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const entries = useStreakEntries(userId);
  const createEntry = useCreateStreakEntry();
  const streak = calculateStreak(
    entries.data ?? [],
    Intl.DateTimeFormat().resolvedOptions().timeZone,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null);

    if (!promptId || !photoFile) return;

    setUploading(true);
    try {
      const photoUrl = await uploadPhoto(photoFile, userId);
      if (photoUrl.trim()) {
        createEntry.mutate({
          promptId,
          photoUrl: photoUrl.trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      }
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Photo upload failed",
      );
    } finally {
      setUploading(false);
    }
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
                <FieldLabel htmlFor="prompt">Prompt</FieldLabel>
                <select
                  id="prompt"
                  value={promptId}
                  onChange={(e) => setPromptId(e.target.value)}
                  className="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-2.5 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30"
                >
                  {prompts.length === 0 ? (
                    <option value="">No prompts available</option>
                  ) : (
                    prompts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.prompt_date}: {p.prompt_text}
                      </option>
                    ))
                  )}
                </select>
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
                disabled={createEntry.isPending || uploading || !photoFile}
              >
                {uploading
                  ? "Uploading…"
                  : createEntry.isPending
                    ? "Saving…"
                    : "Create entry"}
              </Button>

              {uploadError ? (
                <p role="alert" className="text-sm text-destructive">
                  {uploadError}
                </p>
              ) : null}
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
    </div>
  );
}