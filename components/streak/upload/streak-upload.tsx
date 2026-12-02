"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Camera,
  Check,
  ImageIcon,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useCreateEntry,
  type UploadStage,
} from "@/lib/streak/hooks/use-create-entry";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { usePromptFor } from "@/lib/streak/hooks/use-prompt-for";
import { cn } from "@/lib/utils";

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

const stages: Record<UploadStage, { label: string; step: number }> = {
  compressing: { label: "Preparing photo…", step: 1 },
  uploading: { label: "Uploading…", step: 2 },
  saving: { label: "Saving…", step: 3 },
};

const CELEBRATION_MS = 3000;

export function StreakUpload({ userId }: { userId: string }) {
  const clock = useStreakClock();
  const today = clock.today;
  const { data: todaysPrompt, isPending: isPromptLoading } = usePromptFor(
    clock.isLoading ? null : today,
  );
  const libraryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const selectionId = useRef(0);
  const captionId = useId();
  const promptToggleId = useId();

  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(
    null,
  );
  const [caption, setCaption] = useState("");
  const [matchesPrompt, setMatchesPrompt] = useState(true);
  const [failedFileName, setFailedFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [justPosted, setJustPosted] = useState(false);

  const entries = useEntries(userId);
  const createEntry = useCreateEntry(userId);
  const todaysEntry = entries.data?.find((entry) => entry.entry_date === today);
  const stage = createEntry.stage ? stages[createEntry.stage] : null;

  useEffect(() => {
    if (!justPosted) return;
    const timer = setTimeout(() => setJustPosted(false), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [justPosted]);

  function openLibrary() {
    libraryInputRef.current?.click();
  }

  function openCamera() {
    cameraInputRef.current?.click();
  }

  function clearPhoto() {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(null);
    setCaption("");
    setFailedFileName(null);
  }

  async function selectFile(file: File) {
    if (file.type && !file.type.startsWith("image/")) {
      clearPhoto();
      setFailedFileName(file.name);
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
      clearPhoto();
      setFailedFileName(file.name);
      return;
    }

    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setFailedFileName(null);
    setJustPosted(false);
    createEntry.reset();
    setPhoto({ file, previewUrl });
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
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

  function handlePost() {
    if (!photo) return;

    createEntry.mutate(
      {
        file: photo.file,
        promptId: todaysPrompt && matchesPrompt ? todaysPrompt.id : null,
        caption,
      },
      {
        onSuccess: () => {
          clearPhoto();
          setJustPosted(true);
        },
      },
    );
  }

  const dropHandlers = {
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  };

  return (
    <section
      aria-label="Today's photo"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5"
      // Stop a missed drop from navigating the page to the image.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
    >
      <input
        ref={libraryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />

      <PromptHeading
        isLoading={isPromptLoading}
        text={todaysPrompt?.prompt_text}
        description={todaysPrompt?.prompt_description}
      />

      {photo ? (
        // A new photo is selected (first post or a replacement).
        <>
          <div
            className={cn(
              "relative overflow-hidden rounded-xl transition-shadow",
              isDragging && "ring-3 ring-brand/30",
            )}
            {...dropHandlers}
          >
            <img
              src={photo.previewUrl}
              alt="Selected photo preview"
              className={cn(
                "block w-full object-cover transition-[filter] duration-300",
                stage && "blur-sm brightness-75",
              )}
            />
            {stage ? (
              <div
                role="status"
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
              >
                <Loader2 className="size-6 animate-spin" aria-hidden />
                <p className="text-sm font-medium">{stage.label}</p>
                <div className="h-1 w-40 overflow-hidden rounded-full bg-white/30">
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-500"
                    style={{ width: `${(stage.step / 3) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="absolute top-2 right-2 bg-background/70 backdrop-blur-sm"
                onClick={openLibrary}
              >
                <RefreshCw />
                Change
              </Button>
            )}
          </div>

          <textarea
            id={captionId}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            placeholder="Add a caption (optional)"
            aria-label="Caption"
            rows={2}
            maxLength={500}
            disabled={createEntry.isPending}
            className="min-h-16 w-full resize-none rounded-xl border border-input bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
          />

          {todaysPrompt ? (
            <label
              htmlFor={promptToggleId}
              className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none"
            >
              <input
                id={promptToggleId}
                type="checkbox"
                checked={matchesPrompt}
                onChange={(event) => setMatchesPrompt(event.target.checked)}
                disabled={createEntry.isPending}
                className="size-4 accent-brand"
              />
              This photo answers today&apos;s prompt
            </label>
          ) : null}

          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="lg"
              onClick={clearPhoto}
              disabled={createEntry.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="lg"
              className="flex-1"
              onClick={handlePost}
              disabled={createEntry.isPending}
            >
              {createEntry.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Upload />
              )}
              {createEntry.isPending
                ? "Posting…"
                : todaysEntry
                  ? "Replace today's photo"
                  : "Post"}
            </Button>
          </div>
        </>
      ) : todaysEntry ? (
        // Already posted today: show it calmly, with a quiet way to replace.
        <>
          <div className="relative overflow-hidden rounded-xl">
            <img
              src={todaysEntry.photo_url}
              alt="Today's photo"
              className="block w-full object-cover"
            />
            {justPosted ? (
              <Celebration />
            ) : (
              <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-brand shadow-xs backdrop-blur-sm">
                <Check className="size-3.5" />
                Posted today
              </div>
            )}
          </div>
          {todaysEntry.caption ? (
            <p className="text-sm whitespace-pre-line">{todaysEntry.caption}</p>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-end text-muted-foreground"
            onClick={openLibrary}
          >
            <RefreshCw />
            Replace photo
          </Button>
        </>
      ) : (
        // Nothing posted yet.
        <div
          className={cn(
            "flex min-h-[40vh] flex-col items-center justify-center gap-5 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
            isDragging ? "border-brand bg-brand-subtle" : "border-input",
          )}
          {...dropHandlers}
        >
          <span
            className={cn(
              "flex size-12 items-center justify-center rounded-full transition-colors",
              isDragging
                ? "bg-brand-subtle text-brand"
                : "bg-muted text-muted-foreground",
            )}
          >
            <Camera className="size-5" />
          </span>
          <span className="flex flex-col gap-1">
            <strong className="text-sm font-semibold">
              Add today&apos;s photo
            </strong>
            <small className="hidden text-xs text-muted-foreground pointer-fine:block">
              Drop an image here, or choose one from your device
            </small>
          </span>
          <div className="flex w-full max-w-xs flex-col gap-2">
            <Button
              type="button"
              size="lg"
              className="pointer-fine:hidden"
              onClick={openCamera}
            >
              <Camera />
              Take photo
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              className="pointer-fine:bg-primary pointer-fine:text-primary-foreground pointer-fine:hover:bg-primary/80"
              onClick={openLibrary}
            >
              <ImageIcon />
              Choose from library
            </Button>
          </div>
        </div>
      )}

      {failedFileName ? (
        <div role="alert" className="text-sm text-destructive">
          <p className="font-medium">This file isn&apos;t supported</p>
          <p>{failedFileName} could not be used. Try a JPEG or PNG.</p>
        </div>
      ) : null}

      {createEntry.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {createEntry.error.message}
        </p>
      ) : null}
    </section>
  );
}

function PromptHeading({
  isLoading,
  text,
  description,
}: {
  isLoading: boolean;
  text?: string;
  description?: string | null;
}) {
  if (isLoading) {
    return (
      <div aria-hidden className="flex flex-col gap-2">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
        Today&apos;s prompt
      </p>
      {text ? (
        <>
          <h2 className="text-2xl font-bold tracking-tight">{text}</h2>
          {description ? (
            <p className="text-sm text-muted-foreground">{description}</p>
          ) : null}
        </>
      ) : (
        <h2 className="text-lg font-semibold">
          No prompt today. Post anything you like.
        </h2>
      )}
    </div>
  );
}

function Celebration() {
  return (
    <div
      role="status"
      className="absolute inset-0 flex animate-in flex-col items-center justify-center gap-3 bg-black/45 text-white duration-300 fade-in"
    >
      <span className="flex size-14 animate-in items-center justify-center rounded-full bg-brand text-brand-foreground delay-100 duration-500 zoom-in-50 fill-mode-both">
        <Check className="size-7" strokeWidth={3} />
      </span>
      <p className="animate-in text-lg font-semibold delay-200 duration-500 fade-in slide-in-from-bottom-2 fill-mode-both">
        Posted!
      </p>
      <p className="animate-in text-sm text-white/85 delay-300 duration-500 fade-in fill-mode-both">
        See you tomorrow.
      </p>
    </div>
  );
}
