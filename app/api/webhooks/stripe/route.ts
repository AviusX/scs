import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { stripeProvider } from "@/lib/payments/providers/stripe";
import type { NormalizedWebhookEvent } from "@/lib/payments/types";

/**
 * Stripe webhook endpoint.
 *
 * Every verified event is journaled in payment_webhook_events (unique on
 * provider + event id) before processing, so at-least-once delivery can never
 * double-apply. Handlers delegate to the SECURITY DEFINER database functions,
 * which are themselves idempotent. A processing failure returns 500 so the
 * provider retries; the journal row stays unprocessed until a retry succeeds.
 */

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

async function resolvePaymentId(
  admin: AdminClient,
  ids: { paymentId?: string | null; providerCheckoutId?: string | null; providerPaymentId?: string | null },
): Promise<string | null> {
  if (ids.paymentId) return ids.paymentId;

  let query = admin.from("payments").select("id").limit(1);
  if (ids.providerCheckoutId) {
    query = query.eq("provider_checkout_id", ids.providerCheckoutId);
  } else if (ids.providerPaymentId) {
    query = query.eq("provider_payment_id", ids.providerPaymentId);
  } else {
    return null;
  }
  const { data, error } = await query;
  if (error) throw new Error(`Payment lookup failed: ${error.message}`);
  return data?.[0]?.id ?? null;
}

async function handleEvent(
  admin: AdminClient,
  event: NormalizedWebhookEvent,
  payload: unknown,
): Promise<void> {
  switch (event.kind) {
    case "checkout_completed": {
      const paymentId = await resolvePaymentId(admin, event);
      if (!paymentId) {
        // A session this environment never created (e.g. another sandbox).
        return;
      }
      const { error } = await admin.rpc("complete_payment", {
        p_payment_id: paymentId,
        p_provider_payment_id: event.providerPaymentId,
        p_customer_email: event.customerEmail,
        p_shipping_address: event.shippingAddress ?? null,
        p_raw: payload,
      });
      if (error) throw new Error(`complete_payment failed: ${error.message}`);
      // Sold pieces must leave the catalogue immediately, not on next visit.
      revalidateTag("artworks", { expire: 0 });
      return;
    }

    case "checkout_released": {
      const paymentId = await resolvePaymentId(admin, event);
      if (!paymentId) return;
      const { error } = await admin.rpc("release_checkout", {
        p_payment_id: paymentId,
        p_new_status: event.newStatus,
      });
      if (error) throw new Error(`release_checkout failed: ${error.message}`);
      revalidateTag("artworks", { expire: 0 });
      return;
    }

    case "refund_updated": {
      const paymentId = await resolvePaymentId(admin, event);
      // Retry via 500: the refund may be racing the completion event.
      if (!paymentId) {
        throw new Error(
          `No payment found for refund ${event.providerRefundId} (pi: ${event.providerPaymentId})`,
        );
      }
      const { error } = await admin.rpc("apply_refund", {
        p_payment_id: paymentId,
        p_provider: "stripe",
        p_provider_refund_id: event.providerRefundId,
        p_amount_minor: event.amountMinor,
        p_currency: event.currency,
        p_status: event.status,
        p_reason: event.reason,
      });
      if (error) throw new Error(`apply_refund failed: ${error.message}`);
      return;
    }

    case "ignored":
      return;
  }
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  let parsed;
  try {
    parsed = await stripeProvider.parseWebhook(rawBody, signature);
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  const { error: journalError } = await admin
    .from("payment_webhook_events")
    .upsert(
      {
        provider: "stripe",
        provider_event_id: parsed.providerEventId,
        type: parsed.type,
        payload: parsed.payload,
      },
      { onConflict: "provider,provider_event_id", ignoreDuplicates: true },
    );
  if (journalError) {
    console.error("Webhook journaling failed:", journalError.message);
    return NextResponse.json({ error: "Journaling failed" }, { status: 500 });
  }

  const { data: journalRows } = await admin
    .from("payment_webhook_events")
    .select("id, processed_at")
    .eq("provider", "stripe")
    .eq("provider_event_id", parsed.providerEventId)
    .limit(1);
  const journal = journalRows?.[0];

  if (journal?.processed_at) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    await handleEvent(admin, parsed.event, parsed.payload);
  } catch (err) {
    console.error(`Stripe webhook ${parsed.providerEventId} (${parsed.type}) failed:`, err);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  if (journal) {
    const { error: markError } = await admin
      .from("payment_webhook_events")
      .update({ processed_at: new Date().toISOString() })
      .eq("id", journal.id);
    // The work is already committed, so still return 200 — but a stuck
    // unprocessed row means the next retry re-runs the (idempotent) handler.
    if (markError) {
      console.warn(
        `Could not mark webhook ${parsed.providerEventId} processed: ${markError.message}`,
      );
    }
  }

  return NextResponse.json({ received: true });
}
