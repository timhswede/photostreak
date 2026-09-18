"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { usePrompts } from "@/lib/streak/hooks/use-prompts";

export function StreakGrid({ userId }: { userId: string }) {
  const entries = useEntries(userId);
  const prompts = usePrompts();
  const promptById = new Map(
    (prompts.data ?? []).map((prompt) => [prompt.id, prompt]),
  );

  if (entries.isLoading) {
    return <p className="text-sm text-muted-foreground">Loading entries…</p>;
  }

  if (entries.isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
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
    <div className="grid grid-cols-3">
      {entries.data.map((entry) => {
        const prompt = entry.prompt_id
          ? promptById.get(entry.prompt_id)
          : undefined;

        return (
          <Dialog key={entry.id}>
            <DialogTrigger
              render={
                <button
                  type="button"
                  className="group aspect-square cursor-pointer overflow-hidden"
                />
              }
            >
              <img
                src={entry.photo_url}
                alt={`Streak photo from ${entry.created_at}`}
                className="size-full object-cover transition-opacity group-hover:opacity-80"
              />
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl">
              <DialogTitle className="sr-only">
                Streak photo from {entry.created_at}
              </DialogTitle>
              <div className="flex flex-col gap-6 sm:flex-row">
                <img
                  src={entry.photo_url}
                  alt=""
                  className="max-h-[70svh] min-w-0 flex-1 rounded-md object-contain"
                />
                {prompt ? (
                  <div className="flex flex-col gap-1 sm:w-64 sm:shrink-0">
                    <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                      Prompt
                    </p>
                    <p className="text-sm font-medium">{prompt.prompt_text}</p>
                    {prompt.prompt_description ? (
                      <p className="text-xs text-muted-foreground">
                        {prompt.prompt_description}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </DialogContent>
          </Dialog>
        );
      })}
    </div>
  );
}
