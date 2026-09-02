import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createStreakEntry } from '@/app/actions/streak-entries'

export function useCreateStreakEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { promptId: string; photoUrl: string }) =>
      createStreakEntry(vars.promptId, vars.photoUrl),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['streak-entries'] })
    },
  })
}