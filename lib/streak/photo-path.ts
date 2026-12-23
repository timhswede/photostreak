export const PHOTOS_BUCKET = "photos";

/** Public URL of a photo, from the storage path saved on its entry. */
export function photoUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTOS_BUCKET}/${path}`;
}

/** Where a photo's thumbnail is stored. Always the same for the same photo. */
export function thumbnailPath(photoPath: string): string {
  return photoPath.replace(/(\.jpg)?$/, "-thumb.jpg");
}
