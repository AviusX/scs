import "server-only";
import Stripe from "stripe";
import type {
  CreateProviderCheckoutParams,
  NormalizedWebhookEvent,
  ParsedWebhook,
  PaymentProviderAdapter,
  ProviderCheckout,
} from "@/lib/payments/types";

type AllowedCountry =
  Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry;

/** Markets we ship originals to today. Extend as shipping expands. */
const SHIPPING_COUNTRIES: AllowedCountry[] = [
  "US", "CA", "MX",
  "GB", "IE", "FR", "DE", "IT", "ES", "PT", "NL", "BE", "LU", "AT", "CH",
  "DK", "SE", "NO", "FI", "PL", "CZ", "GR",
  "IN", "AE", "SG", "JP", "AU", "NZ",
];

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

async function createCheckout(
  params: CreateProviderCheckoutParams,
): Promise<ProviderCheckout> {
  const stripe = getStripe();

  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      client_reference_id: params.paymentId,
      metadata: { payment_id: params.paymentId, order_id: params.orderId },
      payment_intent_data: {
        metadata: { payment_id: params.paymentId, order_id: params.orderId },
      },
      line_items: params.lineItems.map((item) => ({
        quantity: 1,
        price_data: {
          currency: item.currency,
          unit_amount: item.amountMinor,
          product_data: {
            name: item.title,
            // Stripe only accepts absolute https image URLs.
            ...(item.imageUrl?.startsWith("https://")
              ? { images: [item.imageUrl] }
              : {}),
            metadata: { artwork_id: item.artworkId },
          },
        },
      })),
      shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
      billing_address_collection: "auto",
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      expires_at: params.expiresAtUnix,
    },
    // Retried action calls can never create a second live session for the same payment.
    { idempotencyKey: `checkout-${params.paymentId}` },
  );

  if (!session.url) {
    throw new Error(`Stripe session ${session.id} has no redirect URL`);
  }
  return { providerCheckoutId: session.id, url: session.url };
}

function mapRefundStatus(status: string | null): "pending" | "succeeded" | "failed" {
  switch (status) {
    case "succeeded":
      return "succeeded";
    case "failed":
    case "canceled":
      return "failed";
    default:
      return "pending";
  }
}

function normalizeRefund(refund: Stripe.Refund): NormalizedWebhookEvent {
  return {
    kind: "refund_updated",
    providerPaymentId:
      typeof refund.payment_intent === "string"
        ? refund.payment_intent
        : (refund.payment_intent?.id ?? null),
    providerRefundId: refund.id,
    amountMinor: refund.amount,
    currency: refund.currency,
    status: mapRefundStatus(refund.status),
    reason: refund.reason ?? null,
  };
}

function normalizeEvent(event: Stripe.Event): NormalizedWebhookEvent {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      // A completed session with delayed payment settles later via
      // async_payment_succeeded/failed; keep the reservation until then.
      if (
        event.type === "checkout.session.completed" &&
        session.payment_status === "unpaid"
      ) {
        return { kind: "ignored" };
      }
      return {
        kind: "checkout_completed",
        paymentId: session.metadata?.payment_id ?? session.client_reference_id,
        providerCheckoutId: session.id,
        providerPaymentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : (session.payment_intent?.id ?? null),
        customerEmail: session.customer_details?.email ?? null,
        shippingAddress:
          session.collected_information?.shipping_details ??
          session.customer_details ??
          null,
      };
    }

    case "checkout.session.expired": {
      const session = event.data.object;
      return {
        kind: "checkout_released",
        newStatus: "expired",
        paymentId: session.metadata?.payment_id ?? session.client_reference_id,
        providerCheckoutId: session.id,
      };
    }

    case "checkout.session.async_payment_failed": {
      const session = event.data.object;
      return {
        kind: "checkout_released",
        newStatus: "failed",
        paymentId: session.metadata?.payment_id ?? session.client_reference_id,
        providerCheckoutId: session.id,
      };
    }

    // charge.refund.updated belongs here rather than with the charge events:
    // its data.object is a Refund, not a Charge (it is the legacy sibling of
    // refund.updated for certain payment methods). Accounts subscribed to both
    // deliver twice, which apply_refund absorbs — it upserts on the refund id.
    case "refund.created":
    case "refund.updated":
    case "refund.failed":
    case "charge.refund.updated":
      return normalizeRefund(event.data.object);

    default:
      return { kind: "ignored" };
  }
}

async function parseWebhook(
  rawBody: string,
  signature: string | null,
): Promise<ParsedWebhook> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  if (!signature) throw new Error("Missing stripe-signature header");

  const event = await getStripe().webhooks.constructEventAsync(
    rawBody,
    signature,
    secret,
  );

  return {
    providerEventId: event.id,
    type: event.type,
    payload: event,
    event: normalizeEvent(event),
  };
}

export const stripeProvider: PaymentProviderAdapter = {
  id: "stripe",
  createCheckout,
  parseWebhook,
};
