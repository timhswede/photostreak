import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

// Bypasses RLS for background work
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
