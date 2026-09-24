import { Header } from "@/components/header";
import { Navbar } from "@/components/navbar";
import { LoginForm } from "@/components/login-form";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <Header />
      <div className="flex flex-1 w-full items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          {error ? (
            <p
              role="alert"
              className="mb-4 rounded-md border border-destructive/50 px-4 py-3 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}
          <LoginForm />
        </div>
      </div>
      <Navbar />
    </>
  );
}
