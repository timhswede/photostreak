import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEntry } from "@/lib/streak/actions/create-entry";
import { deletePhoto, uploadPhoto } from "@/lib/streak/upload-photo";

export function useCreateEntry(userId: string, timezone: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      file,
      promptId,
    }: {
      file: File;
      promptId: string | null;
    }) => {
      const photoUrl = await uploadPhoto(file, userId);
      try {
        await createEntry(promptId, photoUrl, timezone);
      } catch (error) {
        // No entry references the new upload, so don't leave it orphaned.
        await deletePhoto(photoUrl).catch(() => {});
        throw error;
      }
    },
    onSuccess: () => {
      // Mirrors the query key in use-entries.ts.
      queryClient.invalidateQueries({
        queryKey: ["streak", "entries", userId],
      });
    },
  });
}
