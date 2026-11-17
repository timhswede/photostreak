"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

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
