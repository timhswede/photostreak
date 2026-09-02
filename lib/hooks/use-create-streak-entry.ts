// hooks/useCreateStreakEntry.ts
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createStreakEntry } from '@/app/actions/streak-entries'

export function useCreateStreakEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { userId: string; promptId: string; photoUrl: string }) =>
      createStreakEntry(vars.userId, vars.promptId, vars.photoUrl),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['streak-entries', vars.userId] })
    },
  })
}