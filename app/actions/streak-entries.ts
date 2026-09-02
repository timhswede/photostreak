'use server'
import { createClient } from '@/lib/supabase/server'

export async function createStreakEntry(userId: string, promptId: string, photoUrl: string) {
  const supabase = await createClient()
  const { error } = await supabase
    .from('streak_entries')
    .insert({
      user_id: userId,
      photo_url: photoUrl,
      prompt_id: promptId ?? null,
      entry_date: new Date().toISOString(),
    })
  if (error) throw error
}