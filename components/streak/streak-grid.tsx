"use client";

import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide, type SwiperClass } from "swiper/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";

export function StreakGrid({
  userId,
  userName,
}: {
  userId: string;
  userName?: string;
}) {
  const entries = useEntries(userId);
  const prompts = usePrompts();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const swiperRef = useRef<SwiperClass | null>(null);
  const promptById = new Map(
    (prompts.data ?? []).map((prompt) => [prompt.id, prompt]),
  );

  if (entries.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading entries…</p>;
  }

  if (entries.isError) {
    return (
      <p className="text-sm text-destructive">
        Failed to load entries: {entries.error.message}
      </p>
    );
  }

  if (!entries.data?.length) {
    return (
      <p className="text-sm text-muted-foreground">No streak entries yet.</p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-3">
        {entries.data.map((entry, index) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            className="group aspect-square cursor-pointer overflow-hidden"
          >
            <img
              src={entry.photo_url}
              alt={`Streak photo from ${entry.created_at}`}
              className="size-full object-cover transition-opacity group-hover:opacity-80"
            />
          </button>
        ))}
      </div>

      <Dialog
        open={activeIndex !== null}
        onOpenChange={(open) => {
          if (!open) setActiveIndex(null);
        }}
      >
        <DialogContent
          className="rounded-none p-0 sm:max-w-3xl"
          showCloseButton={false}
        >
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            disabled={activeIndex === 0}
            onClick={() => swiperRef.current?.slidePrev()}
            className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full min-[900px]:left-[calc(1.5rem_-_50vw_+_50%)]"
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            disabled={activeIndex === entries.data.length - 1}
            onClick={() => swiperRef.current?.slideNext()}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full min-[900px]:right-[calc(1.5rem_-_50vw_+_50%)]"
          >
            <ChevronRightIcon />
          </Button>
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                className="absolute top-4 right-4 rounded-full min-[900px]:top-[calc(1.5rem_-_50vh_+_50%)] min-[900px]:right-[calc(1.5rem_-_50vw_+_50%)]"
              />
            }
          >
            <XIcon />
          </DialogClose>
          <Swiper
            modules={[Keyboard]}
            keyboard
            initialSlide={activeIndex ?? 0}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            onSlideChange={(swiper) => setActiveIndex(swiper.activeIndex)}
            className="w-full"
          >
            {entries.data.map((entry) => {
              const prompt = entry.prompt_id
                ? promptById.get(entry.prompt_id)
                : undefined;

              return (
                <SwiperSlide key={entry.id}>
                  <div className="flex flex-col gap-6 sm:h-[70svh] sm:flex-row">
                    <div className="flex min-w-0 flex-1 items-center justify-center bg-black">
                      <img
                        src={entry.photo_url}
                        alt=""
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <div className="flex flex-col gap-3 p-1 sm:w-64 sm:shrink-0 sm:pt-8">
                      {userName ? (
                        <p className="text-sm font-semibold">{userName}</p>
                      ) : null}
                      {prompt ? (
                        <div className="flex flex-col gap-1">
                          <p className="text-[0.65rem] tracking-wider text-muted-foreground uppercase">
                            Prompt
                          </p>
                          <p className="text-sm font-medium">
                            {prompt.prompt_text}
                          </p>
                          {prompt.prompt_description ? (
                            <p className="text-xs text-muted-foreground">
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
        </DialogContent>
      </Dialog>
    </>
  );
}
