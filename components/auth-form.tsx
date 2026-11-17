"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AuthState } from "@/lib/auth/actions";

type AuthField = {
  name: string;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  placeholder?: string;
  // A small link shown beside the label, e.g. "Forgot your password?"
  aside?: { href: string; label: string };
};

export function AuthForm({
  title,
  description,
  action,
  fields,
  submitLabel,
  pendingLabel,
  footer,
}: {
  title: string;
  description: string;
  action: (state: AuthState, formData: FormData) => Promise<AuthState>;
  fields: AuthField[];
  submitLabel: string;
  pendingLabel: string;
  footer?: { prompt: string; href: string; label: string };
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
              {fields.map((field) => (
                <Field key={field.name}>
                  <div className="flex items-center">
                    <FieldLabel htmlFor={field.name}>{field.label}</FieldLabel>
                    {field.aside ? (
                      <Link
                        href={field.aside.href}
                        className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {field.aside.label}
                      </Link>
                    ) : null}
                  </div>
                  <Input
                    id={field.name}
                    name={field.name}
                    type={field.type}
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    required
                  />
                </Field>
              ))}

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
          {footer.prompt}{" "}
          <Link
            href={footer.href}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {footer.label}
          </Link>
        </p>
      ) : null}
    </Card>
  );
}
