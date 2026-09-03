'use server'
import { createClient } from '@/lib/supabase/server'
import { DateTime } from 'luxon'

export async function createStreakEntry(promptId: string, photoUrl: string, timezone: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const localDate = DateTime.now().setZone(timezone).toISODate()
  if (!localDate) throw new Error('Could not determine local date')

  // Check for an already existing entry for the user
  const { data: existing } = await supabase
    .from('streak_entries')
    .select('photo_url')
    .eq('user_id', user.id)
    .eq('entry_date', localDate)
    .maybeSingle()

  const { error } = await supabase
    .from('streak_entries')
    .upsert(
      {
        user_id: user.id,
        photo_url: photoUrl,
        prompt_id: promptId ?? null,
        entry_date: localDate,
      },
      { onConflict: 'user_id,entry_date' }
    )
  if (error) throw error

  if (existing?.photo_url && existing.photo_url !== photoUrl) {
    await supabase.storage.from('photos').remove([existing.photo_url])
  }
}