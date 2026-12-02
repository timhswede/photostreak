"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldGroup } from "@/components/ui/field";
import type { AuthState } from "@/lib/auth/actions";

export function AuthForm({
  title,
  description,
  action,
  submitLabel,
  pendingLabel,
  footer,
  children,
}: {
  title: string;
  description: string;
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  submitLabel: string;
  pendingLabel: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    action,
    undefined,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {state?.message ? (
          <p
            role="status"
            className="rounded-xl bg-brand-subtle px-4 py-3 text-sm text-foreground"
          >
            {state.message}
          </p>
        ) : (
          <form action={formAction}>
            <FieldGroup className="gap-5">
              {children}

              {state?.error ? (
                <p role="alert" className="text-sm text-destructive">
                  {state.error}
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={pending}
              >
                {pending ? pendingLabel : submitLabel}
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
      {footer ? (
        <p className="px-6 text-center text-sm text-muted-foreground">
          {footer}
        </p>
      ) : null}
    </Card>
  );
}
