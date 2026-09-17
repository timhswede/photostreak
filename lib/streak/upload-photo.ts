import { createClient } from "@/lib/supabase/client";

export async function uploadPhoto(file: File, userId: string) {
  const supabase = createClient();
  const ext = file.name.split(".").pop();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("photos")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from("photos").getPublicUrl(path);
  return publicUrl;
}
