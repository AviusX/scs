import "server-only";

/**
 * Provider-agnostic payments contracts. The checkout service and webhook
 * route speak only these types; Stripe (and any future provider) implements
 * `PaymentProviderAdapter` and maps its own events into the normalized shape.
 */

export type PaymentProviderId = "stripe";

export interface CheckoutLineItem {
  artworkId: string;
  title: string;
  amountMinor: number;
  currency: string;
  imageUrl: string | null;
}

export interface CreateProviderCheckoutParams {
  /** Internal payment id (uuid) — the cross-provider source of truth. */
  paymentId: string;
  orderId: string;
  currency: string;
  lineItems: CheckoutLineItem[];
  successUrl: string;
  cancelUrl: string;
  /** Unix seconds when the hosted checkout should expire. */
  expiresAtUnix: number;
}

export interface ProviderCheckout {
  providerCheckoutId: string;
  url: string;
}

export type NormalizedWebhookEvent =
  | {
      kind: "checkout_completed";
      paymentId: string | null;
      providerCheckoutId: string | null;
      providerPaymentId: string | null;
      customerEmail: string | null;
      shippingAddress: unknown;
    }
  | {
      kind: "checkout_released";
      newStatus: "expired" | "failed";
      paymentId: string | null;
      providerCheckoutId: string | null;
    }
  | {
      kind: "refund_updated";
      providerPaymentId: string | null;
      providerRefundId: string;
      amountMinor: number;
      currency: string;
      status: "pending" | "succeeded" | "failed";
      reason: string | null;
    }
  | { kind: "ignored" };

export interface ParsedWebhook {
  providerEventId: string;
  type: string;
  payload: unknown;
  event: NormalizedWebhookEvent;
}

export interface PaymentProviderAdapter {
  id: PaymentProviderId;
  createCheckout(params: CreateProviderCheckoutParams): Promise<ProviderCheckout>;
  /** Verifies the webhook signature and normalizes the event. Throws if the signature is invalid. */
  parseWebhook(rawBody: string, signature: string | null): Promise<ParsedWebhook>;
}
