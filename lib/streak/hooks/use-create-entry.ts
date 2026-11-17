import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEntry } from "@/lib/streak/actions/create-entry";
import { browserTimezone } from "@/lib/streak/hooks/use-streak-clock";
import { streakKeys } from "@/lib/streak/query-keys";
import {
  compressPhoto,
  deletePhoto,
  uploadPhoto,
} from "@/lib/streak/upload-photo";

/** Which step a submission is on, for showing progress. */
export type UploadStage = "compressing" | "uploading" | "saving";

export function useCreateEntry(userId: string) {
  const queryClient = useQueryClient();
  const [stage, setStage] = useState<UploadStage | null>(null);

  const mutation = useMutation({
    mutationFn: async ({
      file,
      promptId,
      caption,
    }: {
      file: File;
      promptId: string | null;
      caption: string;
    }) => {
      setStage("compressing");
      const compressed = await compressPhoto(file);
      setStage("uploading");
      const photoUrl = await uploadPhoto(compressed, userId);
      setStage("saving");
      try {
        await createEntry(promptId, photoUrl, browserTimezone(), caption);
      } catch (error) {
        // No entry references the new upload, so don't leave it orphaned.
        await deletePhoto(photoUrl).catch(() => {});
        throw error;
      }
    },
    onSettled: () => setStage(null),
    onSuccess: () => {
      // Returned so the mutation stays pending until the new entry is loaded,
      // which keeps the "posted" view from flashing the old photo.
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: streakKeys.entries(userId),
        }),
        // Submitting syncs the timezone, which can change the clock.
        queryClient.invalidateQueries({ queryKey: streakKeys.clock }),
      ]);
    },
  });

  return { ...mutation, stage };
}
