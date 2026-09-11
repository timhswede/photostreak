"use client";

import { useState } from "react";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateStreak } from "@/lib/streak/calculate-streak";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";
import { ImageUp , X } from "lucide-react";

export function StreakEntry({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const {
    prompt: todaysPrompt,
    isLoading: isPromptLoading,
    error: promptError,
  } = useTodaysPrompt(timezone);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(
    null,
  );
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId, timezone);
  const streak = calculateStreak(entries.data ?? [], timezone);

  // One mutation backs both buttons, so derive which one started it.
  const pendingPromptId = createEntry.variables?.promptId;
  const isSavingWithPrompt =
    createEntry.isPending && typeof pendingPromptId === "string";
  const isSavingWithoutPrompt =
    createEntry.isPending && pendingPromptId === null;

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
  }

  function resetUpload() {
    setIsUploadOpen(false);
    clearPhoto();
    createEntry.reset();
  }

  function handleUploadOpenChange(open: boolean) {
    if (!open) {
      resetUpload();
      return;
    }
    setIsUploadOpen(true);
  }

  function selectFile(file: File | null) {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    // Clear the input so picking the same file again still fires `change`.
    event.target.value = "";
    selectFile(file);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
    // Without preventDefault the browser navigates to the dropped file.
    event.preventDefault();

    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) selectFile(file);
  }

  function handleSubmitWithPrompt(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!todaysPrompt || !photo) return;

    createEntry.mutate(
      { file: photo.file, promptId: todaysPrompt.id },
      { onSuccess: resetUpload },
    );
  }

  function handleSubmitWithoutPrompt(
    event: React.MouseEvent<HTMLButtonElement>,
  ) {
    event.preventDefault();
    if (!photo) return;

    createEntry.mutate(
      { file: photo.file, promptId: null },
      { onSuccess: resetUpload },
    );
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
          <CardAction>
            <Dialog open={isUploadOpen} onOpenChange={handleUploadOpenChange}>
              <DialogTrigger render={<Button />}>
                Upload today&apos;s photo
              </DialogTrigger>
              <DialogContent >
                <DialogHeader>
                  <DialogTitle>Upload today&apos;s photo</DialogTitle>
                  <DialogDescription>
                    Log today&apos;s photo against today&apos;s prompt.
                  </DialogDescription>
                </DialogHeader>
                <div
                  className="flex flex-col gap-6"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => event.preventDefault()}
                >
                  <FieldGroup>
                    <Field>
                      <FieldLabel>Today&apos;s prompt</FieldLabel>
                      {isPromptLoading ? (
                        <p className="text-sm text-muted-foreground">
                          Loading today&apos;s prompt…
                        </p>
                      ) : promptError ? (
                        <p role="alert" className="text-sm text-destructive">
                          Failed to load today&apos;s prompt:{" "}
                          {promptError.message}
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
                        className="peer sr-only"
                        onChange={handlePhotoChange}
                      />
                      {photo ? (
                        <div className="relative overflow-hidden rounded-lg border">
                          {/* Blob URL: next/image can't optimise it, so a plain img is correct here. */}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photo.previewUrl}
                            alt="Selected streak photo preview"
                            className="h-56 w-full object-cover"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="absolute top-2 right-2 opacity-50"
                            onClick={clearPhoto}
                          >
                            <X className="color-white"/>
                            <span className="sr-only">Remove photo</span>
                          </Button>
                        </div>
                      ) : (
                        <label
                          htmlFor="photo"
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={handleDrop}
                          className="flex h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input p-6 text-center transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 hover:bg-muted/30"
                        >
                          <div className="p-3">
                            <ImageUp className="size-6" />
                          </div>
                          <p className="text-sm font-medium">
                            Drag your photo here, or click to browse
                          </p>
                        </label>
                      )}
                    </Field>
                  </FieldGroup>

                  {createEntry.isError ? (
                    <p role="alert" className="text-sm text-destructive">
                      {createEntry.error.message}
                    </p>
                  ) : null}

                  <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSubmitWithoutPrompt}
                      disabled={createEntry.isPending || !photo}
                    >
                      {isSavingWithoutPrompt
                        ? "Saving…"
                        : "Upload without prompt"}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSubmitWithPrompt}
                      disabled={
                        createEntry.isPending || !photo || !todaysPrompt
                      }
                    >
                      {isSavingWithPrompt
                        ? "Saving…"
                        : "Upload today's photo"}
                    </Button>
                  </DialogFooter>
                </div>
              </DialogContent>
            </Dialog>
          </CardAction>
        </CardHeader>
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