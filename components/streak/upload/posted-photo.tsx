"use client";

import { useEffect, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/lib/database.types";
import { photoUrl } from "@/lib/streak/photo-path";

const CELEBRATION_MS = 3000;

export function PostedPhoto({
  entry,
  celebrate,
  onReplace,
}: {
  entry: Tables<"streak_entries">;
  celebrate: boolean;
  onReplace: () => void;
}) {
  const [isCelebrating, setIsCelebrating] = useState(celebrate);

  useEffect(() => {
    if (!isCelebrating) return;
    const timer = setTimeout(() => setIsCelebrating(false), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [isCelebrating]);

  return (
    <>
      <div className="relative overflow-hidden rounded-xl">
        <img
          src={photoUrl(entry.photo_path)}
          alt="Today's photo"
          className="block w-full object-cover"
        />
        {isCelebrating ? <Celebration /> : <PostedBadge />}
      </div>
      {entry.caption ? (
        <p className="text-sm whitespace-pre-line">{entry.caption}</p>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="self-end text-muted-foreground"
        onClick={onReplace}
      >
        <RefreshCw />
        Replace photo
      </Button>
    </>
  );
}

function PostedBadge() {
  return (
    <div className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-background/90 px-2.5 py-1 text-xs font-medium text-brand shadow-xs backdrop-blur-sm">
      <Check className="size-3.5" />
      Posted today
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
