import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEntry } from "@/lib/streak/actions/create-entry";
import { uploadPhoto } from "@/lib/streak/upload-photo";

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
      await createEntry(promptId, photoUrl, timezone);
    },
    onSuccess: () => {
      // Mirrors the query key in use-entries.ts.
      queryClient.invalidateQueries({
        queryKey: ["streak", "entries", userId],
      });
    },
  });
}
