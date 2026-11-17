import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEntry } from "@/lib/streak/actions/create-entry";
import { browserTimezone } from "@/lib/streak/hooks/use-streak-clock";
import { streakKeys } from "@/lib/streak/query-keys";
import { deletePhoto, uploadPhoto } from "@/lib/streak/upload-photo";

export function useCreateEntry(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      promptId,
      caption,
    }: {
      file: File;
      promptId: string | null;
      caption: string;
    }) => {
      const photoUrl = await uploadPhoto(file, userId);
      try {
        await createEntry(promptId, photoUrl, browserTimezone(), caption);
      } catch (error) {
        // No entry references the new upload, so don't leave it orphaned.
        await deletePhoto(photoUrl).catch(() => {});
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: streakKeys.entries(userId) });
      // Submitting syncs the timezone, which can change the clock.
      queryClient.invalidateQueries({ queryKey: streakKeys.clock });
    },
  });
}
