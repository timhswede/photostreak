"use client";

import { DateTime } from "luxon";

export function Header() {
  const today = DateTime.now().toFormat("cccc, LLLL d");

  return (
    <header className="top-0 z-100 mx-auto flex w-full max-w-xl items-center justify-between gap-6 bg-background px-6 py-4 md:px-10">
      <p className="text-[1.25rem] font-bold">PhotoStreak</p>
      <p className="text-[.825rem] text-muted-foreground">{today}</p>
    </header>
  );
}
