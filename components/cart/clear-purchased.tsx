"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart/cart-context";

/** Drops just-purchased artworks from the local cart after checkout. */
export function ClearPurchased({ artworkIds }: { artworkIds: string[] }) {
  const { hydrated, removeItem } = useCart();

  useEffect(() => {
    if (!hydrated) return;
    for (const id of artworkIds) removeItem(id);
  }, [hydrated, artworkIds, removeItem]);

  return null;
}
