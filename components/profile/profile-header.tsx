"use client";

import { LogoutButton } from "@/components/logout-button";
import { logout } from "@/lib/auth/actions";
import { useEntries } from "@/lib/streak/hooks/use-entries";

export function ProfileHeader({
  userId,
  username,
}: {
  userId: string;
  username: string;
}) {
  const entries = useEntries(userId);
  const avatarUrl = entries.data?.[0]?.photo_url;

  return (
    <header className="flex flex-col gap-6">
      <div className="flex items-center gap-6 sm:gap-10">
        <div className="size-25 shrink-0 overflow-hidden rounded-full border bg-muted">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-2xl font-semibold text-muted-foreground sm:text-4xl">
              {username.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="truncate font-heading text-xl font-semibold">
              {username}
            </h1>
            <form action={logout}>
              <LogoutButton />
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}
