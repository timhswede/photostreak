"use client";

import { Camera, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FileDrop } from "@/components/streak/upload/use-file-drop";

export function EmptyDropzone({
  drop,
  onTakePhoto,
  onChooseFromLibrary,
}: {
  drop: FileDrop;
  onTakePhoto: () => void;
  onChooseFromLibrary: () => void;
}) {
  return (
    <div
      className={cn(
        "flex min-h-[40vh] flex-col items-center justify-center gap-5 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
        drop.isDragging ? "border-brand bg-brand-subtle" : "border-input",
      )}
      {...drop.dropProps}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-full transition-colors",
          drop.isDragging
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
          onClick={onTakePhoto}
        >
          <Camera />
          Take photo
        </Button>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="pointer-fine:bg-primary pointer-fine:text-primary-foreground pointer-fine:hover:bg-primary/80"
          onClick={onChooseFromLibrary}
        >
          <ImageIcon />
          Choose from library
        </Button>
      </div>
    </div>
  );
}
