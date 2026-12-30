export const PHOTOS_BUCKET = "photos";

export function photoUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PHOTOS_BUCKET}/${path}`;
}

export function thumbnailPath(photoPath: string): string {
  return photoPath.replace(/(\.jpg)?$/, "-thumb.jpg");
}
