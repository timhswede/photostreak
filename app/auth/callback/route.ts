import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
   const next = URL.parse(searchParams.get("next") ?? "/", origin);
  const destination = next?.origin === origin ? next : new URL("/", origin);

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
