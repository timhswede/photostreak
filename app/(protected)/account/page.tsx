import { Header } from "@/components/header";
import { Navbar } from "@/components/navbar";
import { ProfileHeader } from "@/components/profile/profile-header";
import { ProfileStats } from "@/components/profile/profile-stats";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { StreakDate } from "@/components/streak/streak-date";
import { StreakGrid } from "@/components/streak/streak-grid";
import { StreakLegend } from "@/components/streak/streak-legend";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Account" };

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
      <Header aside={<StreakDate />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 pt-2 pb-10 md:px-10">
        <ProfileHeader userId={user.id} username={username} />
        <ProfileStats userId={user.id} />
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[0.6875rem] leading-4 font-medium tracking-widest text-muted-foreground uppercase">
              Activity
            </h2>
            <StreakLegend />
          </div>
          <StreakCalendarWeek userId={user.id} />
        </section>
        <StreakGrid userId={user.id} userName={username} />
      </main>
      <Navbar />
    </>
  );
}
