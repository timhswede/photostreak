import { Header } from "@/components/header";
import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/auth/session";
import { StreakUpload } from "@/components/streak/streak-upload";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { StreakDate } from "@/components/streak/streak-date";
import { StreakPrompt } from "@/components/streak/streak-prompt";
import { StreakTimeLeft } from "@/components/streak/streak-time-left";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <Header aside={<StreakDate />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 pt-2 pb-10 md:px-10">
        <StreakPrompt />
        <StreakUpload userId={user.id} />
        <StreakTimeLeft userId={user.id} />
        <StreakCalendarWeek userId={user.id} />
      </main>
      <Navbar />
    </>
  );
}
