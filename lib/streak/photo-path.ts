export const PHOTOS_BUCKET = "photos";

/** Public URL of a photo, from the storage path saved on its entry. */
export function photoUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTOS_BUCKET}/${path}`;
}
