"use client";

import { useState } from "react";
import { useCreateEntry } from "@/lib/streak/hooks/use-create-entry";
import { useEntries } from "@/lib/streak/hooks/use-entries";
import { usePromptFor } from "@/lib/streak/hooks/use-prompt-for";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import { EmptyDropzone } from "@/components/streak/upload/empty-dropzone";
import {
  PhotoDraft,
  type DraftDetails,
} from "@/components/streak/upload/photo-draft";
import { PostedPhoto } from "@/components/streak/upload/posted-photo";
import { PromptHeading } from "@/components/streak/upload/prompt-heading";
import { useFileDrop } from "@/components/streak/upload/use-file-drop";
import { usePhotoPicker } from "@/components/streak/upload/use-photo-picker";

function preventDropNavigation(event: React.DragEvent) {
  event.preventDefault();
}

export function StreakUpload({ userId }: { userId: string }) {
  const clock = useStreakClock();
  const prompt = usePromptFor(clock.isLoading ? null : clock.today);
  const entries = useEntries(userId);
  const todaysEntry = entries.data?.find(
    (entry) => entry.entry_date === clock.today,
  );
  const createEntry = useCreateEntry(userId);
  const [justPosted, setJustPosted] = useState(false);

  const picker = usePhotoPicker({
    onPick: () => {
      setJustPosted(false);
      createEntry.reset();
    },
  });
  const drop = useFileDrop((file) => {
    if (!createEntry.isPending) picker.pick(file);
  });

  if (entries.isPending || clock.isLoading) {
    return (
      <div
        aria-hidden
        className="h-[28rem] animate-pulse rounded-2xl border bg-card"
      />
    );
  }

  function post({ caption, answersPrompt }: DraftDetails) {
    if (!picker.photo) return;
    createEntry.mutate(
      {
        file: picker.photo.file,
        caption,
        promptId: answersPrompt && prompt.data ? prompt.data.id : null,
      },
      {
        onSuccess: () => {
          picker.clear();
          setJustPosted(true);
        },
      },
    );
  }

  return (
    <section
      aria-label="Today's photo"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground sm:p-5"
      onDragOver={preventDropNavigation}
      onDrop={preventDropNavigation}
    >
      {picker.inputs}
      <PromptHeading
        isLoading={prompt.isPending}
        isError={prompt.isError}
        prompt={prompt.data}
      />

      {picker.photo ? (
        <PhotoDraft
          photo={picker.photo}
          prompt={prompt.data}
          stage={createEntry.stage}
          isPosting={createEntry.isPending}
          isReplacing={Boolean(todaysEntry)}
          drop={drop}
          onChangePhoto={picker.openLibrary}
          onCancel={picker.clear}
          onPost={post}
        />
      ) : todaysEntry ? (
        <PostedPhoto
          key={todaysEntry.photo_path}
          entry={todaysEntry}
          celebrate={justPosted}
          onReplace={picker.openLibrary}
        />
      ) : (
        <EmptyDropzone
          drop={drop}
          onTakePhoto={picker.openCamera}
          onChooseFromLibrary={picker.openLibrary}
        />
      )}

      {picker.rejectedName ? (
        <div role="alert" className="text-sm text-destructive">
          <p className="font-medium">This file isn&apos;t supported</p>
          <p>{picker.rejectedName} could not be used. Try a JPEG or PNG.</p>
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
