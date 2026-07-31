import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveImageUrl } from "@/lib/images/resolve";
import { stripeProvider } from "@/lib/payments/providers/stripe";
import type {
  CheckoutLineItem,
  PaymentProviderAdapter,
} from "@/lib/payments/types";

/**
 * Checkout orchestration. Order of operations:
 *
 *   1. reserve_artworks_for_checkout — one transaction that locks the
 *      originals, validates availability + regional prices, and creates the
 *      pending order/payment. All-or-none by construction.
 *   2. Provider checkout (hosted page) created with our payment id as the
 *      idempotency key and metadata.
 *   3. attach_provider_checkout — records the session id, moves the payment
 *      to 'processing'.
 *
 * If step 2 or 3 fails the reservation is released immediately, so a
 * provider outage can never leave artworks stuck in limbo.
 */

/** DB hold on the originals; slightly longer than the hosted session. */
const RESERVATION_MINUTES = 40;
/** Stripe requires sessions to live for at least 30 minutes. */
const CHECKOUT_LIFETIME_SECONDS = 31 * 60;

const provider: PaymentProviderAdapter = stripeProvider;

/** A checkout failure whose message is safe to show a visitor verbatim. */
export class CheckoutError extends Error {}

export function paymentsConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY && process.env.SUPABASE_SECRET_KEY,
  );
}

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

/** DB exceptions raised with P0001/P0002 carry visitor-friendly messages. */
function toCheckoutError(message: string): CheckoutError {
  const friendly =
    /no longer|already found|held in another|not available|No price is configured|no longer exist/i;
  return new CheckoutError(
    friendly.test(message)
      ? message
      : "We couldn't start your checkout. Please try again in a moment.",
  );
}

async function regionCurrency(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  regionCode: string,
): Promise<string> {
  const { data } = await admin
    .from("regions")
    .select("currency")
    .eq("code", regionCode)
    .maybeSingle();
  if (data?.currency) return data.currency;

  const { data: world } = await admin
    .from("regions")
    .select("currency")
    .eq("code", "WORLD")
    .maybeSingle();
  return world?.currency ?? "usd";
}

async function buildLineItems(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  orderId: string,
): Promise<CheckoutLineItem[]> {
  const { data: items, error } = await admin
    .from("order_items")
    .select("artwork_id, title_snapshot, amount_minor, currency")
    .eq("order_id", orderId);
  if (error || !items?.length) {
    throw new Error(`Could not load order items for ${orderId}: ${error?.message}`);
  }

  const { data: images } = await admin
    .from("artwork_images")
    .select("artwork_id, storage_provider, storage_path, public_url")
    .in(
      "artwork_id",
      items.map((i) => i.artwork_id),
    )
    .order("position", { ascending: true });

  const firstImage = new Map<string, string | null>();
  for (const img of images ?? []) {
    if (!firstImage.has(img.artwork_id)) {
      firstImage.set(
        img.artwork_id,
        resolveImageUrl({
          storageProvider: img.storage_provider,
          storagePath: img.storage_path,
          publicUrl: img.public_url,
          alt: "",
        }),
      );
    }
  }

  return items.map((item) => ({
    artworkId: item.artwork_id,
    title: item.title_snapshot,
    amountMinor: Number(item.amount_minor),
    currency: item.currency,
    imageUrl: firstImage.get(item.artwork_id) ?? null,
  }));
}

export async function startCheckout(
  artworkIds: string[],
  regionCode: string,
): Promise<{ url: string }> {
  const admin = createSupabaseAdminClient();
  const currency = await regionCurrency(admin, regionCode);

  const { data, error } = await admin.rpc("reserve_artworks_for_checkout", {
    p_artwork_ids: artworkIds,
    p_currency: currency,
    p_region_code: regionCode,
    p_provider: provider.id,
    p_reservation_minutes: RESERVATION_MINUTES,
  });
  if (error) throw toCheckoutError(error.message);

  const reservation = (
    data as { order_id: string; payment_id: string; amount_total_minor: number }[]
  )?.[0];
  if (!reservation) {
    throw new CheckoutError(
      "We couldn't start your checkout. Please try again in a moment.",
    );
  }

  const { order_id: orderId, payment_id: paymentId } = reservation;

  try {
    const lineItems = await buildLineItems(admin, orderId);

    const checkout = await provider.createCheckout({
      paymentId,
      orderId,
      currency,
      lineItems,
      successUrl: `${siteUrl()}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${siteUrl()}/cart?checkout=cancelled`,
      expiresAtUnix: Math.floor(Date.now() / 1000) + CHECKOUT_LIFETIME_SECONDS,
    });

    const { error: attachError } = await admin.rpc("attach_provider_checkout", {
      p_payment_id: paymentId,
      p_provider_checkout_id: checkout.providerCheckoutId,
    });
    if (attachError) {
      throw new Error(`attach_provider_checkout failed: ${attachError.message}`);
    }

    return { url: checkout.url };
  } catch (err) {
    // Free the originals right away rather than waiting for the sweeper.
    await admin
      .rpc("release_checkout", { p_payment_id: paymentId, p_new_status: "failed" })
      .then(({ error: releaseError }) => {
        if (releaseError) {
          console.error(
            `release_checkout failed for payment ${paymentId}: ${releaseError.message}`,
          );
        }
      });
    if (err instanceof CheckoutError) throw err;
    console.error("startCheckout failed:", err);
    throw new CheckoutError(
      "We couldn't start your checkout. Please try again in a moment.",
    );
  }
}
