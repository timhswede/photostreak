import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createStreakEntry } from '@/app/actions/streak-entries'

export function useCreateStreakEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: { promptId: string; photoUrl: string, timezone: string }) =>
      createStreakEntry(vars.promptId, vars.photoUrl, vars.timezone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['streak-entries'] })
    },
  })
}