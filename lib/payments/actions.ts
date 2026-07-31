"use server";

import { updateTag } from "next/cache";
import { resolveVisitorRegion } from "@/lib/pricing/region";
import {
  CheckoutError,
  paymentsConfigured,
  startCheckout,
  validateCart,
  type CartItemStatus,
} from "@/lib/payments/service";

export interface StartCheckoutResult {
  url?: string;
  error?: string;
}

export interface ValidateCartResult {
  items?: CartItemStatus[];
  error?: string;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Re-checks a cart against live availability and regional pricing so the UI can
 * prune sold pieces and correct stale prices before anyone reaches Stripe.
 */
export async function validateCartAction(
  artworkIds: string[],
): Promise<ValidateCartResult> {
  if (!Array.isArray(artworkIds) || artworkIds.length === 0) {
    return { items: [] };
  }
  if (artworkIds.length > 20 || !artworkIds.every((id) => UUID_RE.test(id))) {
    return { error: "Something in your selection looks off. Please refresh and try again." };
  }
  if (!paymentsConfigured()) {
    return {
      error:
        "Checkout is being prepared and will open soon. Please try again shortly.",
    };
  }

  try {
    const regionCode = await resolveVisitorRegion();
    return { items: await validateCart(artworkIds, regionCode) };
  } catch (err) {
    console.error("validateCartAction failed:", err);
    return { error: "We couldn't check your cart just now. Please try again in a moment." };
  }
}

/**
 * Starts an atomic checkout for the given artworks: reserves them all-or-none,
 * creates the hosted provider checkout, and returns the redirect URL.
 */
export async function startCheckoutAction(
  artworkIds: string[],
): Promise<StartCheckoutResult> {
  if (!Array.isArray(artworkIds) || artworkIds.length === 0) {
    return { error: "Nothing selected to purchase." };
  }
  if (artworkIds.length > 20 || !artworkIds.every((id) => UUID_RE.test(id))) {
    return { error: "Something in your selection looks off. Please refresh and try again." };
  }
  if (!paymentsConfigured()) {
    return {
      error:
        "Checkout is being prepared and will open soon. Please try again shortly.",
    };
  }

  try {
    const regionCode = await resolveVisitorRegion();
    const { url } = await startCheckout(artworkIds, regionCode);
    // The reserved pieces should read as "held" in the catalogue right away.
    updateTag("artworks");
    return { url };
  } catch (err) {
    if (err instanceof CheckoutError) {
      return { error: err.message };
    }
    console.error("startCheckoutAction failed:", err);
    return { error: "We couldn't start your checkout. Please try again in a moment." };
  }
}
