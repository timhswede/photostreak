"use server";
import { createClient } from "@/lib/supabase/server";
import { PHOTOS_BUCKET } from "@/lib/streak/photo-path";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Saves today's entry, or replaces today's photo. `submit_entry` does all of
 * it in one database call: it rejects anonymous callers, records the
 * browser's timezone, picks the day from the timezone in effect, checks that
 * the photo is one the user uploaded and that the prompt is the day's, and
 * returns the replaced photo's path. `browserTimezone` never changes which
 * day this submission counts for; it only schedules a switch after travel.
 *
 * Returns the database's error rather than throwing it: Next.js hides the
 * message of errors thrown from server actions in production, and messages
 * like "Today's prompt has changed" are meant for the user.
 */
export async function createEntry(
  promptId: string | null,
  photoPath: string,
  browserTimezone: string,
  caption: string,
): Promise<{ error?: string }> {
  const supabase = await createClient();

  const { data: replacedPath, error } = await supabase.rpc("submit_entry", {
    p_photo_path: photoPath,
    p_timezone: browserTimezone,
    p_prompt_id: promptId ?? undefined,
    p_caption: caption.trim() || undefined,
  });
  if (error) return { error: error.message };

  await deleteReplacedPhoto(supabase, replacedPath);
  return {};
}

// The entry now points at the new photo, so the replaced one is unreferenced.
// A failed cleanup shouldn't fail the submission, but it must be visible.
async function deleteReplacedPhoto(
  supabase: SupabaseClient,
  path: string | null,
) {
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

/** Changes the caption of one of the user's entries (empty clears it). */
export async function updateCaption(
  entryId: string,
  caption: string,
): Promise<{ error?: string }> {
  const supabase = await createClient();

  // Users may only update the caption column, and only on their own entries.
  const { data: updated, error } = await supabase
    .from("streak_entries")
    .update({ caption: caption.trim() || null })
    .eq("id", entryId)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      error:
        error.code === "23514"
          ? "Captions can be up to 500 characters."
          : error.message,
    };
  }
  return updated ? {} : { error: "Photo not found." };
}

/**
 * Deletes one of the user's entries and its photo. The bucket is public, so
 * the file is removed right away rather than left for the nightly orphan
 * cleanup, which stays as the backstop if this removal fails.
 */
export async function deleteEntry(
  entryId: string,
): Promise<{ error?: string }> {
  const supabase = await createClient();

  // RLS limits this to the user's own entries; another user's id matches
  // nothing and comes back empty.
  const { data: deleted, error } = await supabase
    .from("streak_entries")
    .delete()
    .eq("id", entryId)
    .select("photo_path")
    .maybeSingle();
  if (error) return { error: error.message };
  if (!deleted) return { error: "Photo not found." };

  const { data: removed, error: removeError } = await supabase.storage
    .from(PHOTOS_BUCKET)
    .remove([deleted.photo_path]);
  if (removeError || removed?.length !== 1) {
    console.error("Failed to delete photo of deleted entry", {
      path: deleted.photo_path,
      error: removeError?.message ?? "no object deleted",
    });
  }

  return {};
}
