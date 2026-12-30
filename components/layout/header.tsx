import Link from "next/link";

export function Header({ aside }: { aside?: React.ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-6 px-6 py-4 md:px-10">
      <Link href="/" className="text-xl font-bold tracking-tight">
        PhotoStreak
      </Link>
      {aside}
    </header>
  );
}
