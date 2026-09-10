import { Providers } from "@/components/providers";
import { requireUser } from "@/lib/auth/session";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireUser();

  return <Providers>{children}</Providers>;
}
