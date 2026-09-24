import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/auth/session";
import { StreakUpload } from "@/components/streak/streak-upload";
import { StreakCalendarWeek } from "@/components/streak/streak-calendar-week";
import { StreakPrompt } from "@/components/streak/streak-prompt";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-8 p-6 pt-24 md:p-10">
        <StreakPrompt/>
        <StreakUpload userId={user.id} />
        <StreakCalendarWeek userId={user.id} />
      </main>
    </>
  );
}
