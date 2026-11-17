import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { requestPasswordReset } from "@/lib/auth/actions";

export default function Page() {
  return (
    <AuthPage>
      <AuthForm
        title="Reset your password"
        description="Enter your email and we'll send you a link to choose a new password."
        action={requestPasswordReset}
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "email",
            placeholder: "you@example.com",
          },
        ]}
        submitLabel="Send reset link"
        pendingLabel="Sending…"
        footer={{
          prompt: "Remembered it?",
          href: "/login",
          label: "Back to log in",
        }}
      />
    </AuthPage>
  );
}
