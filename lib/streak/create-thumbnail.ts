import sharp from "sharp";
import { PHOTOS_BUCKET, thumbnailPath } from "@/lib/streak/photo-path";
import { createAdminClient } from "@/lib/supabase/admin";

// Grid tiles are square, so the shorter side is what has to be sharp enough.
const THUMBNAIL_SIZE = 400;
// Rejects decompression bombs. Uploads are at most 1920px on the longer side.
const MAX_INPUT_PIXELS = 50_000_000;

/**
 * Makes the thumbnail of an entry's photo. Runs after the entry is saved, and
 * again from the retry job if that didn't finish. Safe to run twice, even at
 * the same time: both runs write the same file and the same path.
 */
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
    .rotate() // Applies the EXIF orientation, which the output doesn't keep.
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

  // The photo was replaced or deleted in the meantime.
  if (!saved.length) {
    const { error } = await bucket.remove([thumbPath]);
    if (error) throw error;
  }
}

/** Failures are logged rather than thrown; the retry job picks them up. */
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
