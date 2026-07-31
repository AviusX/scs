import type { Metadata } from "next";
import { Suspense } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { paymentsConfigured } from "@/lib/payments/service";
import { formatPrice } from "@/lib/pricing/format";
import { ClearPurchased } from "@/components/cart/clear-purchased";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TransitionLink } from "@/components/motion/page-transition";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

interface OrderSummary {
  status: string;
  currency: string;
  amountTotalMinor: number;
  customerEmail: string | null;
  items: { artworkId: string; title: string; amountMinor: number; currency: string }[];
}

async function loadOrder(sessionId: string): Promise<OrderSummary | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("payments")
    .select(
      `status, currency, amount_minor,
       orders ( status, customer_email, amount_total_minor,
                order_items ( artwork_id, title_snapshot, amount_minor, currency ) )`,
    )
    .eq("provider_checkout_id", sessionId)
    .maybeSingle();
  if (!data) return null;

  const order = Array.isArray(data.orders) ? data.orders[0] : data.orders;
  if (!order) return null;

  return {
    status: data.status,
    currency: data.currency,
    amountTotalMinor: Number(order.amount_total_minor),
    customerEmail: order.customer_email,
    items: (order.order_items ?? []).map(
      (item: {
        artwork_id: string;
        title_snapshot: string;
        amount_minor: number;
        currency: string;
      }) => ({
        artworkId: item.artwork_id,
        title: item.title_snapshot,
        amountMinor: Number(item.amount_minor),
        currency: item.currency,
      }),
    ),
  };
}

async function SuccessDetails({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;

  const order =
    sessionId && paymentsConfigured() ? await loadOrder(sessionId) : null;

  return (
    <>
      {order && (
        <ClearPurchased artworkIds={order.items.map((i) => i.artworkId)} />
      )}

      {order ? (
        <div className="mt-12 w-full max-w-xl rounded-md border border-border bg-surface p-8 text-left">
          <div className="hairline-gold mb-6" />
          <ul className="space-y-4">
            {order.items.map((item) => (
              <li
                key={item.artworkId}
                className="flex items-baseline justify-between gap-6"
              >
                <span className="font-display text-lg text-ink">{item.title}</span>
                <span className="shrink-0 text-sm text-ink-muted">
                  {formatPrice(item.amountMinor, item.currency)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-baseline justify-between border-t border-border pt-5">
            <span className="text-sm text-ink-muted">Total</span>
            <span className="font-display text-2xl text-ink">
              {formatPrice(order.amountTotalMinor, order.currency)}
            </span>
          </div>
          {order.customerEmail && (
            <p className="mt-5 text-sm text-ink-faint">
              A confirmation will reach you at {order.customerEmail}.
            </p>
          )}
        </div>
      ) : (
        <p className="mt-8 max-w-md text-sm leading-relaxed text-ink-muted">
          Your payment has been received. A confirmation with the details of
          your original is on its way to your inbox.
        </p>
      )}
    </>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  return (
    <main className="mx-auto flex max-w-4xl flex-col items-center px-6 pt-40 pb-32 text-center">
      <div className="size-28 text-accent">
        <MandalaOrnament seed={108} rings={5} />
      </div>

      <p className="kicker mt-10">Namaste — and thank you</p>
      <h1 className="mt-4 font-display text-4xl text-ink md:text-5xl">
        The circle has found its keeper
      </h1>
      <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted">
        Every original is painted exactly once. Yours is now being prepared
        with care — wrapped, blessed with good wishes, and shipped with
        tracking to your door.
      </p>

      <Suspense
        fallback={
          <p className="mt-8 text-sm text-ink-faint">
            Gathering the details of your order…
          </p>
        }
      >
        <SuccessDetails searchParams={searchParams} />
      </Suspense>

      <TransitionLink
        href="/gallery"
        className="mt-12 rounded-full border border-border-strong px-8 py-3.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent-deep"
      >
        Continue exploring the gallery
      </TransitionLink>
    </main>
  );
}
