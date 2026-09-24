import { Header } from "@/components/header";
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
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 p-6 md:p-10">
        <ProfileHeader userId={user.id} username={username} />
        <ProfileStats userId={user.id} />
            <div className="flex items-center justify-between">
              <p className="text-[0.65rem] font-medium tracking-widest text-[#8B8880] uppercase">
                Activity
              </p>
              <div className="flex items-center gap-2.5">
                <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
                  <span className="h-2 w-2 rounded-[0.2rem] bg-[#FF5028]" />
                  Posted
                </span>
                <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
                  <span className="h-2 w-2 rounded-[0.2rem] bg-[#E6E4DE]" />
                  Missed
                </span>
                <span className="flex items-center gap-1 text-[0.56rem] text-[#8B8880]">
                  <span className="h-2 w-2 rounded-[0.2rem] ring-1 ring-[#FF5028]/50" />
                  Today
                </span>
              </div>
            </div>
        <StreakCalendarWeek userId={user.id} />
        <StreakGrid userId={user.id} userName={username} />
      </main>
      <Navbar />
    </>
  );
}
