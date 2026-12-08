import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteEntry, updateCaption } from "@/lib/streak/actions";
import { streakKeys } from "@/lib/streak/query-keys";

async function orThrow(result: Promise<{ error?: string }>) {
  const { error } = await result;
  if (error) throw new Error(error);
}

export function useUpdateCaption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ entryId, caption }: { entryId: string; caption: string }) =>
      orThrow(updateCaption(entryId, caption)),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: streakKeys.all }),
  });
}

export function useDeleteEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (entryId: string) => orThrow(deleteEntry(entryId)),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: streakKeys.all }),
  });
}
