import { photoUrl } from "@/lib/photos/photo-path";
import { cn } from "@/lib/utils";

/** The profile picture, or the username's initial when there isn't one. */
export function ProfileAvatar({
  username,
  avatarPath,
  className,
}: {
  username: string;
  avatarPath: string | null;
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-subtle text-2xl font-semibold text-brand",
        className,
      )}
    >
      {avatarPath ? (
        <img
          src={photoUrl(avatarPath)}
          alt=""
          className="size-full object-cover"
        />
      ) : (
        username.charAt(0).toUpperCase()
      )}
    </div>
  );
}
