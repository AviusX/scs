"use client";

import { useState, useTransition } from "react";
import type { ArtworkDetail } from "@/lib/data/types";
import { resolveImageUrl } from "@/lib/images/resolve";
import { formatPrice } from "@/lib/pricing/format";
import { useCart } from "@/lib/cart/cart-context";
import { startCheckoutAction } from "@/lib/payments/actions";
import { TransitionLink } from "@/components/motion/page-transition";

export function PurchasePanel({ artwork }: { artwork: ArtworkDetail }) {
  const { has, addItem } = useCart();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const inCart = has(artwork.id);
  const price = artwork.price;

  const buyNow = () => {
    setError(null);
    startTransition(async () => {
      const result = await startCheckoutAction([artwork.id]);
      if (result.url) {
        window.location.assign(result.url);
      } else {
        setError(result.error ?? "Something went wrong. Please try again.");
      }
    });
  };

  if (artwork.status === "sold") {
    return (
      <div className="rounded-md border border-border bg-background-deep p-7">
        <p className="font-display text-xl text-ink">This mandala has found its home</p>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          Every original is painted exactly once. Explore the gallery to find the
          circle meant for you.
        </p>
        <TransitionLink
          href="/gallery"
          className="mt-5 inline-block rounded-full border border-border-strong px-6 py-3 text-sm text-ink transition-colors hover:border-accent hover:text-accent-deep"
        >
          Browse available originals
        </TransitionLink>
      </div>
    );
  }

  if (artwork.status === "reserved") {
    return (
      <div className="rounded-md border border-accent/40 bg-accent-soft/40 p-7">
        <p className="font-display text-xl text-ink">Held in another collector&apos;s hands</p>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          Someone is completing a purchase of this original right now. If their
          checkout lapses, it will return here within the hour.
        </p>
      </div>
    );
  }

  return (
    <div>
      {price && (
        <p className="font-display text-4xl text-ink">
          {formatPrice(price.amountMinor, price.currency)}
          <span className="ml-3 align-middle text-xs tracking-[0.2em] text-ink-faint uppercase">
            Shipping included
          </span>
        </p>
      )}

      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={buyNow}
          disabled={pending || !price}
          data-cursor-label="Buy"
          className="flex-1 rounded-full bg-primary px-8 py-4 text-sm font-semibold tracking-wide text-on-primary transition-all duration-300 hover:bg-primary-deep hover:shadow-[0_14px_44px_-14px_var(--th-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Preparing your checkout…" : "Buy now"}
        </button>
        <button
          type="button"
          disabled={inCart || !price}
          onClick={() =>
            price &&
            addItem({
              id: artwork.id,
              slug: artwork.slug,
              title: artwork.title,
              categoryName: artwork.categoryName,
              imageUrl: resolveImageUrl(artwork.images[0] ?? null),
              amountMinor: price.amountMinor,
              currency: price.currency,
            })
          }
          className="flex-1 rounded-full border border-border-strong px-8 py-4 text-sm font-medium tracking-wide text-ink transition-colors duration-300 hover:border-accent hover:text-accent-deep disabled:cursor-default disabled:opacity-60"
        >
          {inCart ? "In your cart" : "Add to cart"}
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-danger">{error}</p>}

      <ul className="mt-8 space-y-2.5 border-t border-border pt-6 text-sm text-ink-muted">
        <li className="flex items-center gap-3">
          <span className="size-1.5 rounded-full bg-accent" />
          One-of-a-kind original — painted once, never reproduced
        </li>
        <li className="flex items-center gap-3">
          <span className="size-1.5 rounded-full bg-accent" />
          Carefully packed and shipped worldwide, tracking included
        </li>
        <li className="flex items-center gap-3">
          <span className="size-1.5 rounded-full bg-accent" />
          Secure payment via Stripe — cards, wallets, and local methods
        </li>
      </ul>
    </div>
  );
}
