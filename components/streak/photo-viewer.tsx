"use client";

import { useRef, useState } from "react";
import { DateTime } from "luxon";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import {
  DeleteEntryDialog,
  EntryCaption,
  EntryMenu,
} from "@/components/streak/photo-controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Tables } from "@/lib/database.types";
import { photoUrl } from "@/lib/streak/photo-path";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";

const SWIPE_CLOSE_DISTANCE = 120;

export function PhotoViewer({
  entries,
  startIndex,
  userName,
  editable = false,
  onClose,
}: {
  entries: Tables<"streak_entries">[];
  startIndex: number | null;
  userName?: string;
  editable?: boolean;
  onClose: () => void;
}) {
  const prompts = usePrompts();
  const promptById = new Map(
    (prompts.data ?? []).map((prompt) => [prompt.id, prompt]),
  );
  const swiperRef = useRef<SwiperClass | null>(null);
  const [activeIndex, setActiveIndex] = useState(startIndex ?? 0);
  const [openedAt, setOpenedAt] = useState(startIndex);
  const [dragY, setDragY] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const isVerticalDrag = useRef(false);

  if (startIndex !== openedAt) {
    setOpenedAt(startIndex);
    if (startIndex !== null) setActiveIndex(startIndex);
    setDragY(0);
  }

  function handleTouchStart(event: React.TouchEvent) {
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    isVerticalDrag.current = false;
  }

  function handleTouchMove(event: React.TouchEvent) {
    if (!touchStart.current) return;
    const touch = event.touches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;

    if (!isVerticalDrag.current && Math.abs(dy) > 10) {
      isVerticalDrag.current = dy > 0 && Math.abs(dy) > Math.abs(dx);
    }
    if (isVerticalDrag.current) setDragY(Math.max(0, dy));
  }

  function handleTouchEnd() {
    if (dragY > SWIPE_CLOSE_DISTANCE) onClose();
    else setDragY(0);
    touchStart.current = null;
    isVerticalDrag.current = false;
  }

  const active = entries[activeIndex];

  return (
    <Dialog
      open={startIndex !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-black/70"
        className="h-svh w-screen max-w-none gap-0 rounded-none bg-white p-0 text-neutral-900 ring-0 sm:h-[min(80svh,44rem)] sm:max-w-4xl"
        style={{
          translate: dragY > 0 ? `-50% calc(-50% + ${dragY}px)` : undefined,
          opacity: dragY > 0 ? Math.max(0.4, 1 - dragY / 400) : undefined,
          transition: dragY > 0 ? "none" : undefined,
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <DialogTitle className="sr-only">
          {active
            ? `Photo from ${DateTime.fromISO(active.entry_date).toFormat("DDD")}`
            : "Photo"}
        </DialogTitle>

        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              aria-label="Close"
              className="absolute top-3 right-[calc(0.75rem_-_50vw_+_50%)] z-20 rounded-full active:translate-y-0! text-neutral-900 hover:bg-black/5 sm:top-[calc(0.75rem_-_50svh_+_50%)] sm:text-white sm:hover:bg-white/10 sm:hover:text-white"
            />
          }
        >
          <XIcon />
        </DialogClose>

        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Previous photo"
          disabled={activeIndex === 0}
          onClick={() => swiperRef.current?.slidePrev()}
          className="absolute top-[calc(50%_-_1.25rem)] left-[calc(1rem_-_50vw_+_50%)] z-20 hidden rounded-full active:translate-y-0! bg-white text-neutral-900 shadow-md hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-0 pointer-fine:inline-flex"
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          aria-label="Next photo"
          disabled={activeIndex === entries.length - 1}
          onClick={() => swiperRef.current?.slideNext()}
          className="absolute top-[calc(50%_-_1.25rem)] right-[calc(1rem_-_50vw_+_50%)] z-20 hidden rounded-full active:translate-y-0! bg-white text-neutral-900 shadow-md hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-0 pointer-fine:inline-flex"
        >
          <ChevronRightIcon />
        </Button>

        {startIndex !== null ? (
          <Swiper
            modules={[Keyboard]}
            keyboard
            observer
            observeParents
            initialSlide={startIndex}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
            allowTouchMove={dragY === 0}
            className="size-full"
          >
            {entries.map((entry) => {
              const prompt = entry.prompt_id
                ? promptById.get(entry.prompt_id)
                : undefined;

              return (
                <SwiperSlide key={entry.id} className="h-full!">
                  <div className="flex h-full flex-col sm:flex-row">
                    <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
                      <img
                        src={photoUrl(entry.photo_path)}
                        alt={entry.caption ?? ""}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-col gap-3 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:w-72 sm:shrink-0 sm:border-l sm:border-neutral-200 sm:pt-6">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5">
                          {userName ? (
                            <p className="text-sm font-semibold">{userName}</p>
                          ) : null}
                          <p className="text-xs text-neutral-500">
                            {DateTime.fromISO(entry.entry_date).toFormat(
                              "cccc, LLLL d, yyyy",
                            )}
                          </p>
                        </div>
                        {editable ? (
                          <EntryMenu
                            onEdit={() => setEditingId(entry.id)}
                            onDelete={() => setDeletingId(entry.id)}
                          />
                        ) : null}
                      </div>
                      <EntryCaption
                        entry={entry}
                        editing={editingId === entry.id}
                        onDone={() => setEditingId(null)}
                      />
                      {prompt ? (
                        <div className="flex flex-col gap-1">
                          <p className="text-[0.6875rem] leading-4 font-medium tracking-widest text-neutral-500 uppercase">
                            Prompt
                          </p>
                          <p className="text-sm font-medium">
                            {prompt.prompt_text}
                          </p>
                          {prompt.prompt_description ? (
                            <p className="text-xs text-neutral-500">
                              {prompt.prompt_description}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>
        ) : null}

        <DeleteEntryDialog
          entry={entries.find((entry) => entry.id === deletingId) ?? null}
          onOpenChange={(open) => {
            if (!open) setDeletingId(null);
          }}
          onDeleted={() => {
            setDeletingId(null);
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
