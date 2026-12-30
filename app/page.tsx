import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-4 px-6 py-32 md:px-10">
        <h1 className="text-4xl font-bold tracking-tight">
          Show up every day.
        </h1>
        <p className="text-lg leading-8 text-muted-foreground">
          One prompt. One photo. Keep the streak alive.
          <br />
          Build a habit and improve your photography.
        </p>
        <div className="flex flex-col gap-2 self-start pt-5 sm:flex-row">
          <Button
            size="lg"
            nativeButton={false}
            render={<Link href="/login" />}
          >
            Log in
          </Button>
        </div>
      </main>
      <Navbar />
    </>
  );
}
