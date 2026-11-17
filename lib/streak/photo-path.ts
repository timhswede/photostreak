export const PHOTOS_BUCKET = "photos";

const PUBLIC_PREFIX = `/storage/v1/object/public/${PHOTOS_BUCKET}/`;

export function photoPathFromUrl(url: string): string | null {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return null;
  }
  const index = pathname.indexOf(PUBLIC_PREFIX);
  if (index === -1) return null;
  const path = decodeURIComponent(pathname.slice(index + PUBLIC_PREFIX.length));
  return path || null;
}
