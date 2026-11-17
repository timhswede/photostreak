import { AuthForm } from "@/components/auth-form";
import { AuthPage } from "@/components/auth-page";
import { updatePassword } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";

// Reached from the reset email via /auth/callback, which signs the user in.
export default async function Page() {
  await requireUser();

  return (
    <AuthPage>
      <AuthForm
        title="Choose a new password"
        description="You'll stay logged in on this device."
        action={updatePassword}
        fields={[
          {
            name: "password",
            label: "New password",
            type: "password",
            autoComplete: "new-password",
          },
          {
            name: "confirm",
            label: "Confirm new password",
            type: "password",
            autoComplete: "new-password",
          },
        ]}
        submitLabel="Update password"
        pendingLabel="Updating…"
      />
    </AuthPage>
  );
}
