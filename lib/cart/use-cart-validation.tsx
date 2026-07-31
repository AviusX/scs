"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useCart, type CartItemVerdict } from "@/lib/cart/cart-context";
import { validateCartAction } from "@/lib/payments/actions";

type Issue = NonNullable<CartItemVerdict["issue"]>;

export interface CartNotice {
  id: string;
  title: string;
  issue: Issue;
}

const MESSAGES: Record<Issue, (title: string) => string> = {
  sold: (t) => `“${t}” has found its home and was removed from your circle.`,
  missing: (t) => `“${t}” is no longer in the gallery and was removed from your circle.`,
  unavailable: (t) => `“${t}” is no longer available and was removed from your circle.`,
  held: (t) => `“${t}” is being bought by someone else right now. If their checkout lapses it will free up shortly.`,
  no_price: (t) => `“${t}” isn't priced for your region yet, so it can't be checked out from here.`,
};

export function noticeMessage(notice: CartNotice): string {
  return MESSAGES[notice.issue](notice.title);
}

/**
 * Keeps a cart honest against the live catalogue: prunes pieces that sold while
 * the cart sat in localStorage, refreshes prices to the visitor's region, and
 * reports the pieces that are only temporarily unbuyable so checkout can be
 * held closed instead of failing at the Stripe redirect.
 */
export function useCartValidation(active: boolean) {
  const { items, hydrated, reconcile } = useCart();
  const [removed, setRemoved] = useState<CartNotice[]>([]);
  const [blocked, setBlocked] = useState<CartNotice[]>([]);
  const [checking, setChecking] = useState(false);

  const lastSignature = useRef<string | null>(null);

  const check = useCallback(
    async (ids: string[]): Promise<boolean> => {
    if (ids.length === 0) {
      setBlocked([]);
      return true;
    }

    setChecking(true);
    try {
      const result = await validateCartAction(ids);
      // An infrastructure hiccup shouldn't strand a visitor: let them proceed
      // and rely on the reservation RPC, which is the real authority.
      if (result.error || !result.items) return true;

      const dropped = reconcile(result.items);
      // Pre-empt the signature the pruned cart will settle on, so dropping an
      // item doesn't immediately trigger a second round trip.
      lastSignature.current = ids
        .filter((id) => !dropped.some((d) => d.id === id))
        .sort()
        .join(",");

      if (dropped.length > 0) {
        setRemoved((prev) => [
          ...prev,
          ...dropped
            .filter((d) => !prev.some((p) => p.id === d.id))
            .map((d) => ({ id: d.id, title: d.title, issue: d.issue as Issue })),
        ]);
      }

      const stillBlocked = result.items
        .filter((v) => !v.ok && (v.issue === "held" || v.issue === "no_price"))
        .map((v) => ({ id: v.id, title: v.title, issue: v.issue as Issue }));
      setBlocked(stillBlocked);
      return stillBlocked.length === 0;
    } finally {
      setChecking(false);
    }
    },
    [reconcile],
  );

  const ids = items.map((i) => i.id);
  const signature = [...ids].sort().join(",");

  useEffect(() => {
    if (!active || !hydrated) return;
    if (lastSignature.current === signature) return;
    lastSignature.current = signature;
    void check(signature ? signature.split(",") : []);
  }, [active, hydrated, signature, check]);

  return {
    /** Pieces pruned from the cart, worth telling the visitor about. */
    removed,
    /** Pieces still in the cart that cannot be checked out yet. */
    blocked,
    checking,
    revalidate: useCallback(() => check(ids), [check, ids]),
  };
}
