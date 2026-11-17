"use server";
import { createClient } from "@/lib/supabase/server";
import { PHOTOS_BUCKET, photoPathFromUrl } from "@/lib/streak/photo-path";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Saves today's entry, or replaces today's photo. `submit_entry` does all of
 * it in one database call: it rejects anonymous callers, records the
 * browser's timezone, picks the day from the timezone in effect, and returns
 * the replaced photo's URL. `browserTimezone` never changes which day this
 * submission counts for; it only schedules a switch after travel.
 */
export async function createEntry(
  promptId: string | null,
  photoUrl: string,
  browserTimezone: string,
  caption: string,
) {
  const supabase = await createClient();

  const { data: replacedUrl, error } = await supabase.rpc("submit_entry", {
    p_photo_url: photoUrl,
    p_timezone: browserTimezone,
    p_prompt_id: promptId ?? undefined,
    p_caption: caption.trim() || undefined,
  });
  if (error) throw error;

  await deleteReplacedPhoto(supabase, replacedUrl);
}

// The entry now points at the new photo, so the replaced one is unreferenced.
// A failed cleanup shouldn't fail the submission, but it must be visible.
async function deleteReplacedPhoto(
  supabase: SupabaseClient,
  replacedUrl: string | null,
) {
  const path = replacedUrl ? photoPathFromUrl(replacedUrl) : null;
  if (!path) return;

  const { data: removed, error } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .remove([path]);
  if (error || removed?.length !== 1) {
    console.error("Failed to delete replaced photo", {
      path,
      error: error?.message ?? "no object deleted",
    });
  }
}
