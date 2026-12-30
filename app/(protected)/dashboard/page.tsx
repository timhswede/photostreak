import { Header } from "@/components/layout/header";
import { Navbar } from "@/components/layout/navbar";
import { requireUser } from "@/lib/auth/session";
import { StreakDate } from "@/components/streak/streak-date";
import { StreakStatus } from "@/components/streak/streak-status";
import { PromptTomorrow } from "@/components/streak/prompt-tomorrow";
import { StreakUpload } from "@/components/upload/streak-upload";

export default async function HomePage() {
  const user = await requireUser();

  return (
    <>
      <Header aside={<StreakDate />} />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-6 pt-2 pb-10 md:px-10">
        <StreakStatus userId={user.id} />
        <StreakUpload userId={user.id} />
        <PromptTomorrow userId={user.id} />
      </main>
      <Navbar />
    </>
  );
}
