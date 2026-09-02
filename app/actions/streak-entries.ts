'use server'
import { createClient } from '@/lib/supabase/server'

export async function createStreakEntry(promptId: string, photoUrl: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('streak_entries')
    .insert({
      user_id: user.id,
      photo_url: photoUrl,
      prompt_id: promptId ?? null,
      entry_date: new Date().toISOString(),
    })
  if (error) throw error
}