"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useCart, type CartItem } from "@/lib/cart/cart-context";
import { startCheckoutAction } from "@/lib/payments/actions";
import { formatPrice } from "@/lib/pricing/format";
import { TransitionLink } from "@/components/motion/page-transition";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";

function totalsByCurrency(items: CartItem[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const item of items) {
    map.set(item.currency, (map.get(item.currency) ?? 0) + item.amountMinor);
  }
  return map;
}

function CartPageSkeleton() {
  return (
    <div className="mt-12 animate-pulse space-y-6">
      {[0, 1].map((i) => (
        <div key={i} className="flex gap-6 border-b border-border pb-8">
          <div className="size-24 shrink-0 rounded-sm bg-background-deep" />
          <div className="flex-1 space-y-3 pt-1">
            <div className="h-5 w-2/3 rounded-sm bg-background-deep" />
            <div className="h-3 w-1/4 rounded-sm bg-background-deep" />
            <div className="h-4 w-1/5 rounded-sm bg-background-deep" />
          </div>
        </div>
      ))}
    </div>
  );
}

function CartPageItem({
  item,
  onRemove,
}: {
  item: CartItem;
  onRemove: () => void;
}) {
  return (
    <li className="flex gap-6 border-b border-border py-8 last:border-b-0">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-sm bg-background-deep">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.title}
            fill
            sizes="96px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center p-3 opacity-60">
            <MandalaOrnament seed={item.slug.length * 13} rings={4} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <TransitionLink
          href={`/gallery/${item.slug}`}
          className="font-display text-xl text-ink transition-colors hover:text-accent-deep"
        >
          {item.title}
        </TransitionLink>
        <p className="kicker mt-1.5">{item.categoryName}</p>
        <p className="mt-3 text-base text-ink-muted">
          {formatPrice(item.amountMinor, item.currency)}
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="mt-3 text-xs text-ink-faint transition-colors hover:text-danger"
        >
          Remove
        </button>
      </div>
    </li>
  );
}

function CartPageEmpty() {
  return (
    <div className="mt-20 flex flex-col items-center text-center">
      <div className="size-36 opacity-40">
        <MandalaOrnament seed={42} rings={5} />
      </div>
      <p className="mt-8 font-display text-2xl text-ink">Your circle is empty</p>
      <TransitionLink
        href="/gallery"
        className="mt-8 rounded-full border border-border-strong px-8 py-3.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent-deep"
      >
        Discover the originals
      </TransitionLink>
    </div>
  );
}

function CancelledNotice() {
  const params = useSearchParams();
  if (params.get("checkout") !== "cancelled") return null;
  return (
    <div className="mt-8 rounded-md border border-accent/40 bg-accent-soft/40 px-6 py-4 text-sm leading-relaxed text-ink-muted">
      Your checkout was cancelled — nothing was charged, and your circle is
      exactly as you left it.
    </div>
  );
}

export function CartPageContent() {
  const { items, hydrated, removeItem } = useCart();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const currencyTotals = useMemo(() => totalsByCurrency(items), [items]);
  const mixedCurrencies = currencyTotals.size > 1;

  const proceedToCheckout = () => {
    setError(null);
    startTransition(async () => {
      const result = await startCheckoutAction(items.map((i) => i.id));
      if (result.url) {
        window.location.assign(result.url);
      } else {
        setError(result.error ?? "Something went wrong. Please try again.");
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-6 pt-36 pb-28">
      <p className="kicker">Your collection</p>
      <h1 className="mt-3 font-display text-4xl text-ink md:text-5xl">Your circle</h1>

      <CancelledNotice />

      {!hydrated ? (
        <CartPageSkeleton />
      ) : items.length === 0 ? (
        <CartPageEmpty />
      ) : (
        <>
          <ul className="mt-12">
            {items.map((item) => (
              <CartPageItem
                key={item.id}
                item={item}
                onRemove={() => removeItem(item.id)}
              />
            ))}
          </ul>

          <div className="mt-10 rounded-md border border-border bg-surface p-8">
            <div className="hairline-gold mb-6" />

            <div className="space-y-2">
              {mixedCurrencies ? (
                Array.from(currencyTotals.entries()).map(([currency, total]) => (
                  <div key={currency} className="flex items-baseline justify-between">
                    <span className="text-sm text-ink-muted">
                      Subtotal ({currency.toUpperCase()})
                    </span>
                    <span className="font-display text-2xl text-ink">
                      {formatPrice(total, currency)}
                    </span>
                  </div>
                ))
              ) : (
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-ink-muted">Total</span>
                  <span className="font-display text-3xl text-ink">
                    {formatPrice(
                      currencyTotals.values().next().value ?? 0,
                      currencyTotals.keys().next().value ?? "usd",
                    )}
                  </span>
                </div>
              )}
            </div>

            <p className="mt-4 text-sm text-ink-faint">
              Shipping included · Each piece is one of a kind
            </p>

            <button
              type="button"
              onClick={proceedToCheckout}
              disabled={pending}
              className="mt-7 w-full rounded-full bg-primary py-4 text-sm font-semibold tracking-wide text-on-primary transition-all duration-300 hover:bg-primary-deep hover:shadow-[0_14px_44px_-14px_var(--th-primary)] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-12"
            >
              {pending ? "Preparing your checkout…" : "Proceed to checkout"}
            </button>

            {error && <p className="mt-4 text-sm text-danger">{error}</p>}

            <TransitionLink
              href="/gallery"
              className="mt-6 inline-block text-sm text-ink-muted transition-colors hover:text-accent-deep"
            >
              Continue browsing
            </TransitionLink>
          </div>
        </>
      )}
    </div>
  );
}
