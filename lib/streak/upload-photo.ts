import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/client";

const COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  initialQuality: 0.8,
  useWebWorker: true,
};

export async function compressPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    return await imageCompression(file, COMPRESSION_OPTIONS);
  } catch {
    
    return file;
  }
}

export async function uploadPhoto(file: File, userId: string) {
  const supabase = createClient();
  const compressed = await compressPhoto(file);
  const ext = compressed.name.split(".").pop();
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from("photos")
    .upload(path, compressed, { cacheControl: "3600", upsert: false });
  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from("photos").getPublicUrl(path);
  return publicUrl;
}
