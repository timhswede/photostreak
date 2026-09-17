"use server";
import { createClient } from "@/lib/supabase/server";
import { DateTime } from "luxon";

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

  if (existing?.photo_url && existing.photo_url !== photoUrl) {
    await supabase.storage.from("photos").remove([existing.photo_url]);
  }
}
