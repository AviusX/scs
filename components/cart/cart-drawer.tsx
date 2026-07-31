"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useCart, type CartItem } from "@/lib/cart/cart-context";
import { noticeMessage, useCartValidation } from "@/lib/cart/use-cart-validation";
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

function CartDrawerItem({
  item,
  onRemove,
  onNavigate,
}: {
  item: CartItem;
  onRemove: () => void;
  onNavigate: () => void;
}) {
  return (
    <li className="flex gap-4 border-b border-border py-5 last:border-b-0">
      <div className="relative size-16 shrink-0 overflow-hidden rounded-sm bg-background-deep">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt={item.title}
            fill
            sizes="64px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center p-2 opacity-60">
            <MandalaOrnament seed={item.slug.length * 13} rings={4} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <TransitionLink
          href={`/gallery/${item.slug}`}
          onClick={onNavigate}
          className="font-display text-base text-ink transition-colors hover:text-accent-deep"
        >
          {item.title}
        </TransitionLink>
        <p className="kicker mt-1">{item.categoryName}</p>
        <p className="mt-2 text-sm text-ink-muted">
          {formatPrice(item.amountMinor, item.currency)}
        </p>
        <button
          type="button"
          onClick={onRemove}
          className="mt-2 text-xs text-ink-faint transition-colors hover:text-danger"
        >
          Remove
        </button>
      </div>
    </li>
  );
}

function CartDrawerEmpty({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
      <div className="size-28 opacity-40">
        <MandalaOrnament seed={42} rings={5} />
      </div>
      <p className="mt-6 font-display text-xl text-ink">Your circle is empty</p>
      <TransitionLink
        href="/gallery"
        onClick={onNavigate}
        className="btn-outline mt-6 px-6 py-3 text-sm"
      >
        Discover the originals
      </TransitionLink>
    </div>
  );
}

export function CartDrawer() {
  const { items, count, isOpen, closeCart, removeItem } = useCart();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { removed, blocked, checking, revalidate } = useCartValidation(isOpen);

  const currencyTotals = useMemo(() => totalsByCurrency(items), [items]);
  const mixedCurrencies = currencyTotals.size > 1;
  const notices = [...removed, ...blocked];

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, closeCart]);

  const proceedToCheckout = () => {
    setError(null);
    startTransition(async () => {
      if (!(await revalidate())) return;
      const result = await startCheckoutAction(items.map((i) => i.id));
      if (result.url) {
        window.location.assign(result.url);
      } else {
        setError(result.error ?? "Something went wrong. Please try again.");
        void revalidate();
      }
    });
  };

  return (
    <div
      className={`fixed inset-0 z-[200] transition-opacity duration-500 ${
        isOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
      aria-hidden={!isOpen}
      // Removes the hidden drawer's buttons/links from the tab order.
      inert={!isOpen}
    >
      <button
        type="button"
        aria-label="Close cart"
        onClick={closeCart}
        className="absolute inset-0 bg-primary/40 backdrop-blur-sm"
      />

      <div
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-surface-elevated transition-transform duration-500 ease-[var(--ease-sacred)] ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role={isOpen ? "dialog" : undefined}
        aria-modal={isOpen || undefined}
        aria-label={isOpen ? "Shopping cart" : undefined}
      >
        <header className="flex items-start justify-between gap-4 border-b border-border px-6 py-6">
          <div>
            <h2 className="font-display text-2xl text-ink">Your circle</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {count === 0
                ? "No originals selected"
                : `${count} original${count === 1 ? "" : "s"}`}
            </p>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close"
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-ink transition-colors hover:border-border-strong hover:text-accent-deep"
          >
            ✕
          </button>
        </header>

        {items.length === 0 ? (
          <CartDrawerEmpty onNavigate={closeCart} />
        ) : (
          <>
            <ul
              data-lenis-prevent
              className="flex-1 overflow-y-auto overscroll-contain px-6"
            >
              {items.map((item) => (
                <CartDrawerItem
                  key={item.id}
                  item={item}
                  onRemove={() => removeItem(item.id)}
                  onNavigate={closeCart}
                />
              ))}
            </ul>

            <footer className="border-t border-border px-6 py-6">
              {notices.length > 0 && (
                <div
                  role="status"
                  className="mb-5 rounded-md border border-accent/40 bg-accent-soft/40 px-4 py-3"
                >
                  <ul className="space-y-1.5 text-xs leading-relaxed text-ink-muted">
                    {notices.map((notice) => (
                      <li key={notice.id}>{noticeMessage(notice)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="hairline-gold mb-5" />

              <div className="space-y-2">
                {mixedCurrencies ? (
                  Array.from(currencyTotals.entries()).map(([currency, total]) => (
                    <div key={currency} className="flex items-baseline justify-between">
                      <span className="text-sm text-ink-muted">
                        Subtotal ({currency.toUpperCase()})
                      </span>
                      <span className="font-display text-xl text-ink">
                        {formatPrice(total, currency)}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm text-ink-muted">Total</span>
                    <span className="font-display text-2xl text-ink">
                      {formatPrice(
                        currencyTotals.values().next().value ?? 0,
                        currencyTotals.keys().next().value ?? "usd",
                      )}
                    </span>
                  </div>
                )}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-ink-faint">
                Shipping included · Each piece is one of a kind
              </p>

              <button
                type="button"
                onClick={proceedToCheckout}
                disabled={pending || checking || blocked.length > 0}
                className="mt-5 w-full rounded-full bg-primary py-4 text-sm font-semibold tracking-wide text-on-primary transition-all duration-300 hover:bg-primary-deep hover:shadow-[0_14px_44px_-14px_var(--th-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {pending
                  ? "Preparing your checkout…"
                  : checking
                    ? "Checking availability…"
                    : "Proceed to checkout"}
              </button>

              {error && (
                <p role="alert" className="mt-3 text-sm text-danger">
                  {error}
                </p>
              )}

              <TransitionLink
                href="/cart"
                onClick={closeCart}
                className="mt-4 block text-center text-sm text-ink-muted transition-colors hover:text-accent-deep"
              >
                View cart page
              </TransitionLink>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
