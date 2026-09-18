"use client";

import { useState } from "react";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { calculateStreak } from "@/lib/streak/calculate-streak";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";
import { ImageUp, X } from "lucide-react";

export function StreakUpload({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const {
    prompt: todaysPrompt,
    isLoading: isPromptLoading,
    error: promptError,
  } = useTodaysPrompt(timezone);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(
    null,
  );

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId, timezone);
  const streak = calculateStreak(entries.data ?? [], timezone);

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
    clearPhoto();
    createEntry.reset();
  }

  function selectFile(file: File | null) {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    selectFile(file);
  }

  function handleDrop(event: React.DragEvent<HTMLLabelElement>) {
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
    <div
      className="flex flex-col gap-6"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
    >
      <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">
          Current streak: {streak} day{streak === 1 ? "" : "s"}
        </p>
      </div>

      <div className="flex w-full flex-col gap-7">
        <div className="flex w-full flex-col gap-3">
          {isPromptLoading ? (
            <p className="text-sm text-muted-foreground">
              Loading today&apos;s prompt…
            </p>
          ) : promptError ? (
            <p role="alert" className="text-sm text-destructive">
              Failed to load today&apos;s prompt: {promptError.message}
            </p>
          ) : todaysPrompt ? (
            <div className="rounded-md border bg-muted/30 px-4 py-6">
              <p className="pb-3 text-xs leading-none font-medium text-muted-foreground">
                TODAY&apos;S PROMPT
              </p>
              <p className="pb-3 text-[1.5rem] font-bold">{todaysPrompt.prompt_text}</p>
              {todaysPrompt.prompt_description ? (
                <p className="text-[.85rem] text-muted-foreground">
                  {todaysPrompt.prompt_description}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No prompt available for today.
            </p>
          )}
        </div>
        <div className="flex w-full flex-col gap-3">
          <p className="text-sm leading-none font-medium">Photo</p>
          <Input
            id="photo"
            type="file"
            accept="image/*"
            className="peer sr-only"
            onChange={handlePhotoChange}
          />
          {photo ? (
            <div className="relative overflow-hidden rounded-lg border">
              <img
                src={photo.previewUrl}
                alt="Selected streak photo preview"
                className="h-full w-full object-cover"
              />
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="absolute top-2 right-2 opacity-50"
                onClick={clearPhoto}
              >
                <X className="color-white" />
                <span className="sr-only">Remove photo</span>
              </Button>
            </div>
          ) : (
            <label
              htmlFor="photo"
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              className="flex h-[50vh] cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-input p-6 text-center transition-colors peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 hover:bg-muted/30"
            >
              <div className="p-3">
                <ImageUp className="size-6" />
              </div>
              <p className="text-sm font-medium">
                Drag your photo here, or click to browse
              </p>
            </label>
          )}
        </div>
      </div>

      {createEntry.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {createEntry.error.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={handleSubmitWithoutPrompt}
          disabled={createEntry.isPending || !photo}
        >
          {isSavingWithoutPrompt ? "Saving…" : "Upload without prompt"}
        </Button>
        <Button
          type="button"
          onClick={handleSubmitWithPrompt}
          disabled={createEntry.isPending || !photo || !todaysPrompt}
        >
          {isSavingWithPrompt ? "Saving…" : "Upload today's photo"}
        </Button>
      </div>
    </div>
  );
}
