import { Header } from "@/components/layout/header";
import { Navbar } from "@/components/layout/navbar";

// Shared frame for the login, sign-up and password pages.
export function AuthPage({
  error,
  children,
}: {
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="flex w-full flex-1 items-center justify-center p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-4">
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          {children}
        </div>
      </main>
      <Navbar />
    </>
  );
}
