import sharp from "sharp";
import { PHOTOS_BUCKET, thumbnailPath } from "@/lib/photos/photo-path";
import { createAdminClient } from "@/lib/supabase/admin";

const THUMBNAIL_SIZE = 400;
const MAX_INPUT_PIXELS = 50_000_000;

export async function createThumbnail(
  photoPath: string,
  supabase = createAdminClient(),
): Promise<void> {
  const { data: started, error: startError } = await supabase.rpc(
    "start_thumbnail",
    { p_photo_path: photoPath },
  );
  if (startError) throw startError;
  if (!started) return;

  const bucket = supabase.storage.from(PHOTOS_BUCKET);

  const { data: photo, error: downloadError } =
    await bucket.download(photoPath);
  if (downloadError) throw downloadError;

  const thumbnail = await sharp(await photo.arrayBuffer(), {
    limitInputPixels: MAX_INPUT_PIXELS,
  })
    .rotate()
    .resize(THUMBNAIL_SIZE, THUMBNAIL_SIZE, {
      fit: "outside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: 75 })
    .toBuffer();

  const thumbPath = thumbnailPath(photoPath);
  const { error: uploadError } = await bucket.upload(thumbPath, thumbnail, {
    cacheControl: "3600",
    contentType: "image/jpeg",
    upsert: true,
  });
  if (uploadError) throw uploadError;

  const { data: saved, error: saveError } = await supabase
    .from("streak_entries")
    .update({ thumb_path: thumbPath })
    .eq("photo_path", photoPath)
    .select("id");
  if (saveError) throw saveError;


  if (!saved.length) {
    const { error } = await bucket.remove([thumbPath]);
    if (error) throw error;
  }
}

export async function tryCreateThumbnail(photoPath: string): Promise<boolean> {
  try {
    await createThumbnail(photoPath);
    return true;
  } catch (error) {
    console.error("Failed to create thumbnail", {
      path: photoPath,
      error: error instanceof Error ? error.message : error,
    });
    return false;
  }
}
