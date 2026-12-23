import { tryCreateThumbnail } from "@/lib/streak/create-thumbnail";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

// Retries photos that still have no thumbnail.
export async function POST(request: Request) {
  const secret = process.env.THUMBNAILS_SECRET;
  if (!secret || request.headers.get("Authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { data: paths, error } =
    await createAdminClient().rpc("pending_thumbnails");
  if (error) {
    console.error("Failed to list pending thumbnails", {
      error: error.message,
    });
    return Response.json({ error: error.message }, { status: 500 });
  }

  let failed = 0;
  for (const path of paths) {
    if (!(await tryCreateThumbnail(path))) failed++;
  }
  return Response.json({ processed: paths.length - failed, failed });
}
