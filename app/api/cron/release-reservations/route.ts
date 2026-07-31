import { connection, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Reservation sweeper (Vercel Cron / manual invocation).
 *
 * Expired holds are already released lazily by reserve_artworks_for_checkout
 * and eagerly by the provider's session-expired webhook; this sweeper is the
 * final safety net when a webhook is lost, so stale "held" pieces return to
 * the wall without waiting for the next purchase attempt.
 */
export async function GET(request: Request) {
  // Runs at request time only — never during build prerendering.
  await connection();

  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.rpc("release_expired_reservations");
  if (error) {
    console.error("release_expired_reservations failed:", error.message);
    return NextResponse.json({ error: "Sweep failed" }, { status: 500 });
  }

  const released = Number(data ?? 0);
  if (released > 0) {
    revalidateTag("artworks", { expire: 0 });
  }
  return NextResponse.json({ released });
}
