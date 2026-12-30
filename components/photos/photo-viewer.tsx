"use client";

import { memo, useMemo, useRef, useState } from "react";
import { DateTime } from "luxon";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { Keyboard, Virtual } from "swiper/modules";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
import {
  DeleteEntryDialog,
  EntryCaption,
  EntryMenu,
} from "@/components/photos/entry-controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Tables } from "@/lib/database.types";
import { photoUrl } from "@/lib/photos/photo-path";
import { cn } from "@/lib/utils";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";

type Entry = Tables<"streak_entries">;
type Prompt = Tables<"prompts">;

const SWIPE_CLOSE_DISTANCE = 120;

const ARROWS = [
  {
    label: "Previous photo",
    Icon: ChevronLeftIcon,
    side: "left-[calc(1rem_-_50vw_+_50%)]",
  },
  {
    label: "Next photo",
    Icon: ChevronRightIcon,
    side: "right-[calc(1rem_-_50vw_+_50%)]",
  },
] as const;

export function PhotoViewer({
  entries,
  startIndex,
  userName,
  avatarPath = null,
  editable = false,
  onClose,
}: {
  entries: Entry[];
  startIndex: number | null;
  userName?: string;
  avatarPath?: string | null;
  editable?: boolean;
  onClose: () => void;
}) {
  const prompts = usePrompts();
  const promptById = useMemo(
    () => new Map((prompts.data ?? []).map((prompt) => [prompt.id, prompt])),
    [prompts.data],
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
    setEditingId(null);
    setDeletingId(null);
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
        className="h-dvh w-screen max-w-none gap-0 rounded-none bg-white p-0 text-neutral-900 ring-0 sm:h-[min(80svh,44rem)] sm:max-w-4xl"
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
              className="absolute top-3 right-[calc(0.75rem_-_50vw_+_50%)] z-20 rounded-full bg-white/80 text-neutral-900 backdrop-blur-sm active:translate-y-0! hover:bg-white sm:top-[calc(0.75rem_-_50svh_+_50%)] sm:bg-transparent sm:text-white sm:backdrop-blur-none sm:hover:bg-white/10 sm:hover:text-white"
            />
          }
        >
          <XIcon />
        </DialogClose>

        {ARROWS.map(({ label, Icon, side }, i) => (
          <Button
            key={label}
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={label}
            disabled={
              i === 0 ? activeIndex === 0 : activeIndex === entries.length - 1
            }
            onClick={() =>
              i === 0
                ? swiperRef.current?.slidePrev()
                : swiperRef.current?.slideNext()
            }
            className={cn(
              "absolute top-[calc(50%_-_1.25rem)] z-20 hidden rounded-full bg-white text-neutral-900 shadow-md active:translate-y-0! hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-0 pointer-fine:inline-flex",
              side,
            )}
          >
            <Icon />
          </Button>
        ))}

        {startIndex !== null ? (
          <Swiper
            modules={[Keyboard, Virtual]}
            keyboard
            virtual={{ addSlidesBefore: 1, addSlidesAfter: 1 }}
            observer
            observeParents
            initialSlide={startIndex}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => {
              setActiveIndex(swiper.activeIndex);
              setEditingId(null);
            }}
            allowTouchMove={dragY === 0}
            className="size-full"
          >
            {entries.map((entry, index) => (
              <SwiperSlide
                key={entry.id}
                virtualIndex={index}
                className="h-full!"
              >
                <EntrySlide
                  entry={entry}
                  prompt={
                    entry.prompt_id
                      ? promptById.get(entry.prompt_id)
                      : undefined
                  }
                  promptLoading={!!entry.prompt_id && prompts.isLoading}
                  userName={userName}
                  avatarPath={avatarPath}
                  editable={editable}
                  editing={editingId === entry.id}
                  setEditingId={setEditingId}
                  setDeletingId={setDeletingId}
                />
              </SwiperSlide>
            ))}
          </Swiper>
        ) : null}

        <DeleteEntryDialog
          entry={entries.find((entry) => entry.id === deletingId) ?? null}
          onCancel={() => setDeletingId(null)}
          onDeleted={() => {
            setDeletingId(null);
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

const EntrySlide = memo(function EntrySlide({
  entry,
  prompt,
  promptLoading,
  userName,
  avatarPath,
  editable,
  editing,
  setEditingId,
  setDeletingId,
}: {
  entry: Entry;
  prompt: Prompt | undefined;
  promptLoading: boolean;
  userName?: string;
  avatarPath: string | null;
  editable: boolean;
  editing: boolean;
  setEditingId: (id: string | null) => void;
  setDeletingId: (id: string | null) => void;
}) {
  const date = DateTime.fromISO(entry.entry_date);
  const edit = () => setEditingId(entry.id);
  const showCaption = !!entry.caption || editing || editable;

  return (
    <div className="flex h-full flex-col sm:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
        <img
          src={photoUrl(entry.photo_path)}
          alt={`${userName ? `${userName}'s photo` : "Photo"}${prompt ? ` for "${prompt.prompt_text}"` : ""}`}
          className="max-h-full max-w-full object-contain"
        />
      </div>
      <section
        aria-label="Photo details"
        className={cn(
          "flex min-h-0 flex-col border-t border-border sm:max-h-none sm:w-80 sm:shrink-0 sm:border-t-0 sm:border-l",
          editing ? "max-h-[60%]" : "max-h-[45%]",
        )}
      >
        <div className="flex min-h-15 items-center gap-3 border-b border-border px-4 py-3">
          {userName ? (
            <ProfileAvatar
              username={userName}
              avatarPath={avatarPath}
              className="size-9 text-sm"
            />
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col">
            {userName ? (
              <p className="truncate text-sm font-semibold text-foreground">
                {userName}
              </p>
            ) : null}
            <time
              dateTime={entry.entry_date}
              className={cn(
                "truncate",
                userName
                  ? "text-xs text-muted-foreground"
                  : "text-sm font-medium text-foreground",
              )}
            >
              <span className="sm:hidden">
                {date.toFormat("ccc, LLL d, yyyy")}
              </span>
              <span className="hidden sm:inline">
                {date.toFormat("cccc, LLLL d, yyyy")}
              </span>
            </time>
          </div>
          {editable ? (
            <EntryMenu onEdit={edit} onDelete={() => setDeletingId(entry.id)} />
          ) : null}
        </div>

        {prompt || promptLoading || showCaption ? (
          <div
            className="flex min-h-0 flex-col divide-y divide-border overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
            onTouchStart={(event) => {
              if (event.currentTarget.scrollTop > 0) event.stopPropagation();
            }}
          >
            {prompt ? (
              <div className="flex flex-col gap-1 p-4">
                <p className="text-sm leading-relaxed break-words text-foreground">
                  <span className="font-semibold text-primary">Prompt</span>
                  <span aria-hidden className="mx-1.5 text-muted-foreground">
                    –
                  </span>
                  <span className="sr-only">: </span>
                  {prompt.prompt_text}
                </p>
                {prompt.prompt_description ? (
                  <p className="text-sm leading-relaxed break-words text-muted-foreground">
                    {prompt.prompt_description}
                  </p>
                ) : null}
              </div>
            ) : promptLoading ? (
              <div aria-hidden className="p-4">
                <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
              </div>
            ) : null}

            {showCaption ? (
              <div className="p-4">
                <EntryCaption
                  entry={entry}
                  userName={userName}
                  editing={editing}
                  onEdit={editable ? edit : undefined}
                  onDone={() => setEditingId(null)}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
});
