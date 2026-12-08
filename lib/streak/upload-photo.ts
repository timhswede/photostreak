import imageCompression from "browser-image-compression";
import { createClient } from "@/lib/supabase/client";
import { PHOTOS_BUCKET } from "@/lib/streak/photo-path";

// The photos bucket only accepts this type.
const PHOTO_TYPE = "image/jpeg";

const COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  initialQuality: 0.8,
  useWebWorker: true,
  preserveExif: false,
  fileType: PHOTO_TYPE,
};

export async function compressPhoto(file: File): Promise<File> {
  const compressed = await imageCompression(file, COMPRESSION_OPTIONS).catch(
    () => null,
  );
  if (!compressed || compressed === file || compressed.type !== PHOTO_TYPE) {
    throw new Error("Couldn't prepare this photo. Try a different one.");
  }
  return compressed;
}

/** Uploads to the user's folder and returns the storage path. */
export async function uploadPhoto(compressed: File, userId: string) {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;

  const { error } = await createClient()
    .storage.from(PHOTOS_BUCKET)
    .upload(path, compressed, {
      cacheControl: "3600",
      contentType: PHOTO_TYPE,
      upsert: false,
    });
  if (error) throw error;

  return path;
}

export async function deletePhoto(path: string) {
  const { error } = await createClient()
    .storage.from(PHOTOS_BUCKET)
    .remove([path]);
  if (error) throw error;
}
