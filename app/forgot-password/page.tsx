import Link from "next/link";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthPage } from "@/components/auth/auth-page";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { requestPasswordReset } from "@/lib/auth/actions";

export default function Page() {
  return (
    <AuthPage>
      <AuthForm
        title="Reset your password"
        description="Enter your email and we'll send you a link to choose a new password."
        action={requestPasswordReset}
        submitLabel="Send reset link"
        pendingLabel="Sending…"
        footer={
          <>
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Back to log in
            </Link>
          </>
        }
      >
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
          />
        </Field>
      </AuthForm>
    </AuthPage>
  );
}
