import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Landing point for links in auth emails (sign-up confirmation, password
// reset). Exchanges the one-time code for a session, then continues to `next`.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  // Only follow same-site paths. Comparing origins after parsing also catches
  // tricks like "//evil.com" and "/\evil.com".
  const next = new URL(searchParams.get("next") ?? "/", origin);
  const destination = next.origin === origin ? next : new URL("/", origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(destination);
    }
  }

  const error = encodeURIComponent(
    "That link is invalid or has expired. Please try again.",
  );
  return NextResponse.redirect(new URL(`/login?error=${error}`, origin));
}
