import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { StreakEntry } from "@/components/streak-entry";

export default async function HomePage() {
  const { user } = await requireUser();

  const supabase = await createClient();
  const { data: prompts } = await supabase
    .from("prompts")
    .select("id, prompt_date, prompt_text")
    .order("prompt_date", { ascending: false })
    .limit(50);

  return (
    <>
      <Navbar />
      <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-8 p-6 pt-24 md:p-10">
        <div>
          <h1 className="text-2xl font-semibold">Home</h1>
          <p className="text-muted-foreground">Signed in as {user.email}</p>
        </div>
        <StreakEntry userId={user.id} prompts={prompts ?? []} />
      </main>
    </>
  );
}
