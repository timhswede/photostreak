import Link from "next/link";
import { Header } from "@/components/header";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center font-sans dark:bg-black">
      <Header />
      <main className="mx-auto flex flex-1 w-full max-w-xl flex-col justify-center gap-4 py-32 px-6 bg-white dark:bg-black md:px-10">
        <h1 className="text-4xl font-bold tracking-tight">
          Show Up Every Day.
        </h1>
        <p className="text-lg leading-8 text-muted-foreground">
          One prompt. One photo. Keep the streak alive. 
          <br />
          Build a habit and improve your photograpy.
        </p>
        <div className="flex flex-col gap-2 self-start pt-5 sm:flex-row">
          <Button nativeButton={false} render={<Link href="/dashboard" />}>
            Get started
          </Button>
          <Button
            nativeButton={false}
            variant="outline"
            render={<Link href="/login" />}
          >
            I already have an account
          </Button>
        </div>
      </main>
      <Navbar />
    </div>
  );
}
