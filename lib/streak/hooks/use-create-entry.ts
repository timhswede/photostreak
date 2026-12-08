import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEntry } from "@/lib/streak/actions";
import { browserTimezone } from "@/lib/streak/hooks/use-streak-clock";
import { streakKeys } from "@/lib/streak/query-keys";
import {
  compressPhoto,
  deletePhoto,
  uploadPhoto,
} from "@/lib/streak/upload-photo";

export const UPLOAD_STAGES = ["compressing", "uploading", "saving"] as const;
export type UploadStage = (typeof UPLOAD_STAGES)[number];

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
      const photoPath = await uploadPhoto(compressed, userId);
      setStage("saving");
      try {
        const result = await createEntry(
          promptId,
          photoPath,
          browserTimezone(),
          caption,
        );
        if (result.error) throw new Error(result.error);
      } catch (error) {
        await deletePhoto(photoPath).catch(() => {});
        throw error;
      }
    },
    onSettled: () => setStage(null),
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({
          queryKey: streakKeys.entries(userId),
        }),
        queryClient.invalidateQueries({ queryKey: streakKeys.stats(userId) }),
        queryClient.invalidateQueries({ queryKey: streakKeys.clock }),
      ]);
    },
  });

  return { ...mutation, stage };
}
