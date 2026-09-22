import { Navbar } from "@/components/navbar";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileStats } from "@/components/profile/profile-stats";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { StreakGrid } from "@/components/streak/streak-grid";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function AccountPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();

  const email = user.email ?? "";
  const username = profile?.username ?? email;

  return (
    <>
      <Navbar />
      <main className="mx-auto flex w-screen max-w-xl flex-col gap-8 px-4 pt-12 pb-16">
        <ProfileHeader userId={user.id} username={username} />
        <ProfileStats userId={user.id} />
        <StreakCalendarWeek userId={user.id} />
        <StreakGrid userId={user.id} userName={username} />
      </main>
    </>
  );
}
