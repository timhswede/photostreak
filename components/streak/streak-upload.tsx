"use client";

import { useId, useRef, useState } from "react";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { Button } from "@/components/ui/button";
import { useTodaysPrompt } from "@/lib/streak/hooks/use-todays-prompt";
import { Camera, Check, RefreshCw, Upload } from "lucide-react";

// A blob URL only previews if the browser can decode the image, which doubles as
// the "is this a format we support" gate (e.g. HEIC outside Safari).
function canRenderImage(url: string) {
  return new Promise<boolean>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

export function StreakUpload({ userId }: { userId: string }) {
  const { today } = useStreakClock();
  const { prompt: todaysPrompt } = useTodaysPrompt(today);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectionId = useRef(0);
  const noteId = useId();
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(
    null,
  );
  const [note, setNote] = useState("");
  const [failedFileName, setFailedFileName] = useState<string | null>(null);
  const [isTodaysPhotoHidden, setIsTodaysPhotoHidden] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId);
  const todaysEntry = entries.data?.find((entry) => entry.entry_date === today);

  const shownPhoto = photo
    ? { src: photo.previewUrl, alt: "Selected streak photo preview" }
    : todaysEntry && !isTodaysPhotoHidden
      ? { src: todaysEntry.photo_url, alt: "Today's streak photo" }
      : null;

  const isPostedToday = Boolean(todaysEntry) && !photo;

  const pendingPromptId = createEntry.variables?.promptId;
  const isSavingWithPrompt =
    createEntry.isPending && typeof pendingPromptId === "string";
  const isSavingWithoutPrompt =
    createEntry.isPending && pendingPromptId === null;

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    setNote("");
    setFailedFileName(null);
  }

  function resetUpload() {
    clearPhoto();
    setIsTodaysPhotoHidden(false);
    createEntry.reset();
  }
  function rejectFile(name: string) {
    clearPhoto();
    setIsTodaysPhotoHidden(true);
    setFailedFileName(name);
  }

  async function selectFile(file: File) {
    if (file.type && !file.type.startsWith("image/")) {
      rejectFile(file.name);
      return;
    }

    const id = ++selectionId.current;
    const previewUrl = URL.createObjectURL(file);
    const canRender = await canRenderImage(previewUrl);

    if (id !== selectionId.current) {
      URL.revokeObjectURL(previewUrl);
      return;
    }

    if (!canRender) {
      URL.revokeObjectURL(previewUrl);
      rejectFile(file.name);
      return;
    }

    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setFailedFileName(null);
    setPhoto({ file, previewUrl });
    setNote("");
  }

  async function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await selectFile(file);
  }

  function handleDragOver(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node)) {
      setIsDragging(false);
    }
  }

  async function handleDrop(event: React.DragEvent<HTMLElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file) await selectFile(file);
  }

  function handleSubmitWithPrompt(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!todaysPrompt || !photo) return;

    createEntry.mutate(
      { file: photo.file, promptId: todaysPrompt.id, caption: note },
      { onSuccess: resetUpload },
    );
  }

  function handleSubmitWithoutPrompt(
    event: React.MouseEvent<HTMLButtonElement>,
  ) {
    event.preventDefault();
    if (!photo) return;

    createEntry.mutate(
      { file: photo.file, promptId: null, caption: note },
      { onSuccess: resetUpload },
    );
  }

  return (
    <div
      className="rounded-2xl border bg-card text-card-foreground flex flex-col gap-4 p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoChange}
      />

      {shownPhoto ? (
        <div
          className={`relative overflow-hidden rounded-xl transition-shadow ${
            isDragging ? "ring-3 ring-brand/30" : ""
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <img
            src={shownPhoto.src}
            alt={shownPhoto.alt}
            className="block h-full w-full object-cover"
          />
          <div className="absolute top-2 right-2 flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-background/60 backdrop-blur-sm"
              onClick={() => inputRef.current?.click()}
            >
              <RefreshCw />
              Replace
            </Button>
          </div>
          {isPostedToday ? (
            <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-background/90 px-2.5 py-1 text-xs font-medium text-brand shadow-xs backdrop-blur-sm">
              <Check className="size-3.5" />
              Posted today
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex h-[50vh] w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-6 text-center transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${
            isDragging
              ? "border-brand bg-brand-subtle"
              : "border-input hover:border-brand hover:bg-brand-subtle"
          }`}
        >
          <span
            className={`flex size-12 items-center justify-center rounded-full transition-colors ${
              isDragging
                ? "bg-brand-subtle text-brand"
                : "bg-muted text-muted-foreground group-hover:bg-brand-subtle group-hover:text-brand"
            }`}
          >
            <Upload className="size-5" />
          </span>
          <span className="flex flex-col gap-1">
            <strong className="text-sm font-semibold">
              Add today&apos;s photo
            </strong>
            <small className="text-xs text-muted-foreground">
              Drop an image here, or choose from your device
            </small>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-3 py-1.5 text-xs font-medium shadow-xs">
            <Camera className="size-3.5" />
            Choose photo
          </span>
        </button>
      )}

      {failedFileName ? (
        <div role="alert" className="text-sm text-destructive">
          <p className="font-medium">This file is not supported</p>
          <p>{failedFileName} could not be uploaded.</p>
        </div>
      ) : null}

      {createEntry.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {createEntry.error.message}
        </p>
      ) : null}

      {photo ? (
        <div className="flex w-full flex-col gap-4">
          <div className="flex flex-col gap-2">
            <textarea
              id={noteId}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Add a caption or note..."
              rows={3}
              maxLength={500}
              aria-label="Caption"
              className="min-h-20 w-full rounded-xl border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="sm:flex-1"
                onClick={handleSubmitWithoutPrompt}
                disabled={createEntry.isPending}
              >
                {isSavingWithoutPrompt
                  ? "Saving…"
                  : todaysEntry
                    ? "Replace without prompt"
                    : "Upload without prompt"}
              </Button>
              <Button
                type="button"
                className="sm:flex-1"
                onClick={handleSubmitWithPrompt}
                disabled={createEntry.isPending || !todaysPrompt}
              >
                <Upload />
                {isSavingWithPrompt
                  ? "Saving…"
                  : todaysEntry
                    ? "Replace photo with prompt"
                    : "Upload today's photo"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
