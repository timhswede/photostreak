import { ProfileSettings } from "@/components/profile/profile-settings";

export function ProfileHeader({ username }: { username: string }) {
  return (
    <header className="flex items-center gap-4">
      <div
        aria-hidden
        className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-2xl font-semibold text-brand sm:size-20 sm:text-3xl"
      >
        {username.charAt(0).toUpperCase()}
      </div>

      <h1 className="min-w-0 flex-1 truncate font-heading text-xl font-semibold">
        {username}
      </h1>

      <ProfileSettings username={username} />
    </header>
  );
}
