import { Header } from "@/components/layout/header";
import { Navbar } from "@/components/layout/navbar";
import { ProfileActivity } from "@/components/profile/profile-activity";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileStats } from "@/components/profile/profile-stats";
import { StreakDate } from "@/components/streak/streak-date";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, avatar_path")
    .eq("id", user.id)
    .maybeSingle();

  const email = user.email ?? "";
  const username = profile?.username ?? email;

  return (
    <>
      <Header aside={<StreakDate />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 pt-2 pb-10 md:px-10">
        <ProfileHeader
          userId={user.id}
          username={username}
          email={email}
          avatarPath={profile?.avatar_path ?? null}
        />
        <ProfileStats userId={user.id} />
        <ProfileActivity
          userId={user.id}
          userName={username}
          avatarPath={profile?.avatar_path ?? null}
        />
      </main>
      <Navbar />
    </>
  );
}
