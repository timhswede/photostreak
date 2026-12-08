import { ProfileAvatar } from "@/components/profile/profile-avatar";
import { ProfileSettings } from "@/components/profile/profile-settings";

export function ProfileHeader({
  userId,
  username,
  email,
  avatarPath,
}: {
  userId: string;
  username: string;
  email: string;
  avatarPath: string | null;
}) {
  return (
    <header className="flex items-center gap-4">
      <ProfileAvatar
        username={username}
        avatarPath={avatarPath}
        className="sm:size-20 sm:text-3xl"
      />

      <h1 className="min-w-0 flex-1 truncate font-heading text-xl font-semibold">
        {username}
      </h1>

      <ProfileSettings
        userId={userId}
        username={username}
        email={email}
        avatarPath={avatarPath}
      />
    </header>
  );
}
