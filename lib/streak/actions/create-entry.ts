"use server";
import { createClient } from "@/lib/supabase/server";
import { DateTime } from "luxon";
import { PHOTOS_BUCKET, photoPathFromUrl } from "@/lib/streak/photo-path";

export async function createEntry(
  promptId: string | null,
  photoUrl: string,
  timezone: string,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // `created_at` is a `timestamptz`, so exact UTC instants bound the user's
  // local day reliably: [start of today, start of tomorrow) in their zone.
  const dayStart = DateTime.now().setZone(timezone).startOf("day");
  const dayStartUtc = dayStart.toUTC().toISO();
  const dayEndUtc = dayStart.plus({ days: 1 }).toUTC().toISO();
  if (!dayStartUtc || !dayEndUtc)
    throw new Error("Could not determine local day");

  const { data: todaysEntries, error: selectError } = await supabase
    .from("streak_entries")
    .select("id, photo_url")
    .eq("user_id", user.id)
    .gte("created_at", dayStartUtc)
    .lt("created_at", dayEndUtc)
    .order("created_at", { ascending: false })
    .limit(1);

  if (selectError) throw selectError;

  const existing = todaysEntries?.[0];

  const { error } = existing
    ? await supabase
        .from("streak_entries")
        .update({ photo_url: photoUrl, prompt_id: promptId ?? null })
        .eq("id", existing.id)
    : await supabase.from("streak_entries").insert({
        user_id: user.id,
        photo_url: photoUrl,
        prompt_id: promptId ?? null,
      });
  if (error) throw error;

  // The entry now points at the new photo, so the replaced one is unreferenced.
  // A failed cleanup shouldn't fail the submission, but it must be visible.
  const oldPath =
    existing && existing.photo_url !== photoUrl
      ? photoPathFromUrl(existing.photo_url)
      : null;
  if (oldPath) {
    const { data: removed, error: removeError } = await supabase.storage
      .from(PHOTOS_BUCKET)
      .remove([oldPath]);
    if (removeError || removed?.length !== 1) {
      console.error("Failed to delete replaced photo", {
        path: oldPath,
        error: removeError?.message ?? "no object deleted",
      });
    }
  }
}
