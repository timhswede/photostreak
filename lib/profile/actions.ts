"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { PHOTOS_BUCKET } from "@/lib/streak/photo-path";

export type ProfileState = { error?: string; message?: string } | undefined;

const USERNAME_PATTERN = /^[a-zA-Z0-9_.]{3,30}$/;

export async function updateUsername(
  prevState: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await requireUser();
  const username = String(formData.get("username") ?? "").trim();

  if (!USERNAME_PATTERN.test(username)) {
    return {
      error: "Use 3–30 letters, numbers, underscores or dots.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ username })
    .eq("id", user.id);

  if (error) {
    return {
      error: error.code === "23505" ? "That username is taken." : error.message,
    };
  }

  revalidatePath("/account");
  return { message: "Username saved." };
}

/**
 * Saves an uploaded picture (already in the user's folder) as their avatar,
 * or removes it with `null`, and deletes the previous file. The database
 * only accepts the user's own avatar-*.jpg paths.
 */
export async function updateAvatar(
  path: string | null,
): Promise<{ error?: string }> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_path: path })
    .eq("id", user.id);
  if (error) return { error: error.message };

  // The nightly cleanup would also catch it, but the bucket is public.
  const previous = profile?.avatar_path;
  if (previous && previous !== path) {
    const { error: removeError } = await supabase.storage
      .from(PHOTOS_BUCKET)
      .remove([previous]);
    if (removeError) {
      console.error("Failed to delete previous avatar", {
        path: previous,
        error: removeError.message,
      });
    }
  }

  revalidatePath("/account");
  return {};
}
