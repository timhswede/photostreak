import { Header } from "@/components/header";
import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/auth/session";
import { StreakUpload } from "@/components/streak/streak-upload";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { StreakPrompt } from "@/components/streak/streak-prompt";
import { StreakTimeLeft } from "@/components/streak/streak-time-left";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-8 p-6 md:p-10">
        <StreakPrompt />
        <StreakUpload userId={user.id} />
        <div className="mt-6">
          <StreakTimeLeft userId={user.id}/>
        </div>
        <StreakCalendarWeek userId={user.id} />
      </main>
      <Navbar />
    </>
  );
}
