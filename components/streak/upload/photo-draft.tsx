"use client";

import { useState } from "react";
import { Loader2, RefreshCw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  UPLOAD_STAGES,
  type UploadStage,
} from "@/lib/streak/hooks/use-create-entry";
import type { Tables } from "@/lib/database.types";
import { cn } from "@/lib/utils";
import type { FileDrop } from "@/components/streak/upload/use-file-drop";
import type { PickedPhoto } from "@/components/streak/upload/use-photo-picker";

export type DraftDetails = { caption: string; answersPrompt: boolean };

const STAGE_LABELS: Record<UploadStage, string> = {
  compressing: "Preparing photo…",
  uploading: "Uploading…",
  saving: "Saving…",
};

export function PhotoDraft({
  photo,
  prompt,
  stage,
  isPosting,
  isReplacing,
  drop,
  onChangePhoto,
  onCancel,
  onPost,
}: {
  photo: PickedPhoto;
  prompt: Tables<"prompts"> | null | undefined;
  stage: UploadStage | null;
  isPosting: boolean;
  isReplacing: boolean;
  drop: FileDrop;
  onChangePhoto: () => void;
  onCancel: () => void;
  onPost: (details: DraftDetails) => void;
}) {
  const [caption, setCaption] = useState("");
  const [answersPrompt, setAnswersPrompt] = useState(true);

  return (
    <>
      <div
        className={cn(
          "relative overflow-hidden rounded-xl transition-shadow",
          drop.isDragging && "ring-3 ring-brand/30",
        )}
        {...drop.dropProps}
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
          <StageProgress stage={stage} />
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="absolute top-2 right-2 bg-background/70 backdrop-blur-sm"
            onClick={onChangePhoto}
          >
            <RefreshCw />
            Change
          </Button>
        )}
      </div>

      <Textarea
        value={caption}
        onChange={(event) => setCaption(event.target.value)}
        placeholder="Add a caption (optional)"
        aria-label="Caption"
        rows={2}
        maxLength={500}
        disabled={isPosting}
      />

      {prompt ? (
        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted-foreground select-none">
          <input
            type="checkbox"
            checked={answersPrompt}
            onChange={(event) => setAnswersPrompt(event.target.checked)}
            disabled={isPosting}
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
          onClick={onCancel}
          disabled={isPosting}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="lg"
          className="flex-1"
          onClick={() => onPost({ caption, answersPrompt })}
          disabled={isPosting}
        >
          {isPosting ? <Loader2 className="animate-spin" /> : <Upload />}
          {isPosting
            ? "Posting…"
            : isReplacing
              ? "Replace today's photo"
              : "Post"}
        </Button>
      </div>
    </>
  );
}

function StageProgress({ stage }: { stage: UploadStage }) {
  const progress = (UPLOAD_STAGES.indexOf(stage) + 1) / UPLOAD_STAGES.length;

  return (
    <div
      role="status"
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white"
    >
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="text-sm font-medium">{STAGE_LABELS[stage]}</p>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-white/30">
        <div
          className="h-full rounded-full bg-white transition-[width] duration-500"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
