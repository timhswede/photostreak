import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { login } from "@/lib/auth/actions";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthPage error={error}>
      <AuthForm
        title="Welcome back"
        description="Log in to keep your streak going."
        action={login}
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "email",
            placeholder: "you@example.com",
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            autoComplete: "current-password",
            aside: { href: "/forgot-password", label: "Forgot password?" },
          },
        ]}
        submitLabel="Log in"
        pendingLabel="Logging in…"
      />
    </AuthPage>
  );
}
