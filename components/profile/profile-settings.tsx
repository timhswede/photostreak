"use client";

import { useActionState } from "react";
import { Settings } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { logout } from "@/lib/auth/actions";
import { updateUsername, type ProfileState } from "@/lib/profile/actions";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";

export function ProfileSettings({ username }: { username: string }) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Settings"
            className="text-muted-foreground"
          />
        }
      >
        <Settings className="size-5" />
      </DialogTrigger>
      <DialogContent className="max-h-[90svh] gap-0 overflow-y-auto p-0 sm:max-w-md">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle className="text-base font-semibold">
            Settings
          </DialogTitle>
          <DialogDescription className="sr-only">
            Username, timezone and account settings.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col divide-y">
          <Section title="Username">
            <UsernameForm username={username} />
          </Section>
          <Section title="Timezone">
            <TimezoneInfo />
          </Section>
          <Section title="Account">
            <form action={logout}>
              <LogoutButton />
            </form>
          </Section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 px-6 py-5">
      <h3 className="text-sm font-medium">{title}</h3>
      {children}
    </section>
  );
}

function UsernameForm({ username }: { username: string }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(
    updateUsername,
    undefined,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          name="username"
          defaultValue={username}
          aria-label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
      {state?.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : state?.message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

function TimezoneInfo() {
  const { timezone, pendingTimezone } = useStreakClock();

  return (
    <p className="text-sm text-muted-foreground">
      Your days run on{" "}
      <span className="font-medium text-foreground">
        {timezone.replaceAll("_", " ")}
      </span>{" "}
      time. It follows your device automatically
      {pendingTimezone
        ? `, and switches to ${pendingTimezone.timezone.replaceAll("_", " ")} when today ends.`
        : " when you travel, starting the day after."}
    </p>
  );
}
