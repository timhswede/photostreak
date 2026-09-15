import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/auth/session";
import { StreakUpload } from "@/components/streak/streak-upload";
import { StreakEntries } from "@/components/streak/streak-entries";
import { StreakCalendar } from "@/components/streak/streak-calendar";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-8 p-6 pt-24 md:p-10">
        <StreakUpload userId={user.id} />
        <StreakEntries userId={user.id} />
        <StreakCalendar userId={user.id} />
      </main>
    </>
  );
}
