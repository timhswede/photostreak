// hooks/useStreakEntries.ts
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'

export function useStreakEntries(userId: string) {
  return useQuery({
    queryKey: ['streak-entries', userId],
    queryFn: async () => {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('streak_entries')
        .select('*')
        .eq('user_id', userId)
        .order('entry_date', { ascending: false })
      if (error) throw error
      return data
    },
  })
}