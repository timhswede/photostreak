import { Navbar } from "@/components/navbar";
import { requireUser } from "@/lib/auth/session";
import { logout } from "@/lib/auth/actions";
import { LogoutButton } from "@/components/logout-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StreakCalendar } from "@/components/streak/streak-calendar";
import { StreakGrid } from "@/components/streak/streak-grid";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <>
      <Navbar />
      <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
        <div className="w-full max-w-sm">
          <Card>
            <CardHeader>
              <CardTitle>Your account</CardTitle>
              <CardDescription>You are signed in.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <dl className="grid gap-1 text-sm">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium">{user.email}</dd>
                <dt className="mt-3 text-muted-foreground">User ID</dt>
                <dd className="break-all font-mono text-xs text-muted-foreground">
                  {user.id}
                </dd>
              </dl>

              <form action={logout}>
                <LogoutButton />
              </form>
            </CardContent>
          </Card>
          <StreakGrid userId={user.id} userName={user.email} />
          <StreakCalendar userId={user.id} />
        </div>
      </div>
    </>
  );
}
