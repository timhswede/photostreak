"use client";

import { useActionState, useRef, useState } from "react";
import { Settings } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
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
import { logout, updateEmail } from "@/lib/auth/actions";
import { updateAvatar, updateUsername } from "@/lib/profile/actions";
import { useStreakClock } from "@/lib/streak/hooks/use-streak-clock";
import {
  compressPhoto,
  deletePhoto,
  uploadPhoto,
} from "@/lib/streak/upload-photo";

export function ProfileSettings({
  userId,
  username,
  email,
  avatarPath,
}: {
  userId: string;
  username: string;
  email: string;
  avatarPath: string | null;
}) {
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
            Profile picture, email, username and timezone.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col divide-y">
          <AvatarPicker
            userId={userId}
            username={username}
            avatarPath={avatarPath}
          />
          <Section title="Email">
            <FieldForm
              action={updateEmail}
              value={email}
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
            />
          </Section>
          <Section title="Username">
            <FieldForm
              action={updateUsername}
              value={username}
              name="username"
              label="Username"
              autoComplete="username"
            />
          </Section>
          <Section title="Timezone">
            <TimezoneInfo />
          </Section>
          <Section title="Sign out">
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

/** The current profile photo, with a menu to upload a new one or remove it. */
function AvatarPicker({
  userId,
  username,
  avatarPath,
}: {
  userId: string;
  username: string;
  avatarPath: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);

  async function run(task: () => Promise<void>) {
    setPending(true);
    setError(null);
    try {
      await task();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Couldn't change your photo. Try again.",
      );
    } finally {
      setPending(false);
    }
  }

  const upload = (file: File) =>
    run(async () => {
      const compressed = await compressPhoto(file, 512);
      const path = await uploadPhoto(compressed, userId, "avatar-");
      const result = await updateAvatar(path);
      if (result.error) {
        await deletePhoto(path).catch(() => {});
        throw new Error(result.error);
      }
    });

  const remove = () =>
    run(async () => {
      const result = await updateAvatar(null);
      if (result.error) throw new Error(result.error);
    });

  return (
    <section className="flex flex-col gap-2 px-6 py-5">
      <div className="flex items-center gap-4">
        <ProfileAvatar
          username={username}
          avatarPath={avatarPath}
          className={pending ? "animate-pulse" : undefined}
        />
        <p className="min-w-0 flex-1 text-sm font-medium">Profile picture</p>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => setMenuOpen(true)}
        >
          {pending ? "Saving…" : "Change photo"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Clear it so picking the same file again still fires onChange.
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
      </div>
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 overflow-hidden p-0 sm:max-w-xs"
        >
          <DialogTitle className="px-6 py-5 text-center text-base font-semibold">
            Change profile photo
          </DialogTitle>
          <DialogDescription className="sr-only">
            Upload a new profile photo or remove the current one.
          </DialogDescription>
          <div className="flex flex-col divide-y border-t text-sm">
            <button
              type="button"
              className="py-3.5 font-semibold text-primary hover:bg-muted"
              onClick={() => {
                // Open the picker inside the click: browsers block it later.
                inputRef.current?.click();
                setMenuOpen(false);
              }}
            >
              Upload photo
            </button>
            {avatarPath ? (
              <button
                type="button"
                className="py-3.5 font-semibold text-destructive hover:bg-muted"
                onClick={() => {
                  setMenuOpen(false);
                  void remove();
                }}
              >
                Remove current photo
              </button>
            ) : null}
            <button
              type="button"
              className="py-3.5 hover:bg-muted"
              onClick={() => setMenuOpen(false)}
            >
              Cancel
            </button>
          </div>
        </DialogContent>
      </Dialog>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

type FormState = { error?: string; message?: string } | undefined;

/** One input with a Save button, for a single account field. */
function FieldForm({
  action,
  value,
  name,
  label,
  type = "text",
  autoComplete,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  value: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <Input
          // A new input when the saved value changes: Base UI warns if an
          // uncontrolled input's defaultValue changes after mounting.
          key={value}
          name={name}
          type={type}
          defaultValue={value}
          aria-label={label}
          autoComplete={autoComplete}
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
