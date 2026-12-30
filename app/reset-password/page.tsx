import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
        submitLabel="Update password"
        pendingLabel="Updating…"
      >
        <Field>
          <FieldLabel htmlFor="password">New password</FieldLabel>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm">Confirm new password</FieldLabel>
          <Input
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
          />
        </Field>
      </AuthForm>
    </AuthPage>
  );
}
