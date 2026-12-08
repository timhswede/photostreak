// Deletes photos no entry points at. Called nightly by the
// cleanup-orphan-photos pg_cron job with the CLEANUP_SECRET as bearer token.
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKET = "photos";
const BATCH = 1000;

Deno.serve(async (req) => {
  const secret = Deno.env.get("CLEANUP_SECRET");
  if (!secret || req.headers.get("Authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  let deleted = 0;
  while (true) {
    const { data: paths, error } = await supabase.rpc("orphaned_photos", {
      p_limit: BATCH,
    });
    if (error) return failure("list", error, deleted);
    if (!paths.length) break;

    const { data: removed, error: removeError } = await supabase.storage
      .from(BUCKET)
      .remove(paths);
    if (removeError) return failure("remove", removeError, deleted);

    deleted += removed.length;
    // Stop if nothing could be removed, so a stuck file can't loop forever.
    if (removed.length === 0 || paths.length < BATCH) break;
  }

  console.log("Deleted orphaned photos", { deleted });
  return Response.json({ deleted });
});

function failure(step: string, error: { message: string }, deleted: number) {
  console.error(`Orphaned photo cleanup failed to ${step}`, {
    error: error.message,
    deleted,
  });
  return Response.json({ error: error.message, deleted }, { status: 500 });
}
