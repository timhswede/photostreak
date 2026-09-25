"use client";

import { useState } from "react";
import { DateTime } from "luxon";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toLocalDay } from "@/lib/streak/calculate-streak";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";
import { ImageUp, X } from "lucide-react";

export function StreakUpload({ userId }: { userId: string }) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { prompt: todaysPrompt } = useTodaysPrompt(timezone);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(null);
  const [isTodaysPhotoHidden, setIsTodaysPhotoHidden] = useState(false);

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId, timezone);
  const today = DateTime.now().setZone(timezone).toISODate();
  const todaysEntry = entries.data?.find((entry) => toLocalDay(entry.created_at, timezone) === today);

  const shownPhoto = photo
    ? {
        src: photo.previewUrl,
        alt: "Selected streak photo preview",
        dismissLabel: "Remove photo",
      }
    : todaysEntry && !isTodaysPhotoHidden
      ? {
          src: todaysEntry.photo_url,
          alt: "Today's streak photo",
          dismissLabel: "Hide today's photo",
        }
      : null;

  const pendingPromptId = createEntry.variables?.promptId;
  const isSavingWithPrompt = createEntry.isPending && typeof pendingPromptId === "string";
  const isSavingWithoutPrompt = createEntry.isPending && pendingPromptId === null;

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
  }

  function dismissPhoto() {
    if (photo) clearPhoto();
    else setIsTodaysPhotoHidden(true);
  }

  function resetUpload() {
    clearPhoto();
    setIsTodaysPhotoHidden(false);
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
      <div className="flex w-full flex-col gap-7">
        <div className="flex w-full flex-col gap-3">
          <Input
            id="photo"
            type="file"
            accept="image/*"
            className="peer sr-only"
            onChange={handlePhotoChange}
          />
          {shownPhoto ? (
            <div className="relative overflow-hidden rounded-lg border">
              <label
                htmlFor="photo"
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className="block cursor-pointer"
              >
                <img
                  src={shownPhoto.src}
                  alt={shownPhoto.alt}
                  className="h-full w-full object-cover"
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                className="absolute top-2 right-2 opacity-50"
                onClick={dismissPhoto}
              >
                <X className="color-white" />
                <span className="sr-only">{shownPhoto.dismissLabel}</span>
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

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="sm:flex-1"
          onClick={handleSubmitWithoutPrompt}
          disabled={createEntry.isPending || !photo}
        >
          {isSavingWithoutPrompt
            ? "Saving…"
            : todaysEntry
              ? "Replace photo without prompt"
              : "Upload without prompt"}
        </Button>
        <Button
          type="button"
          className="sm:flex-1"
          onClick={handleSubmitWithPrompt}
          disabled={createEntry.isPending || !photo || !todaysPrompt}
        >
          {isSavingWithPrompt
            ? "Saving…"
            : todaysEntry
              ? "Replace photo with prompt"
              : "Upload today's photo"}
        </Button>
      </div>
    </div>
  );
}
