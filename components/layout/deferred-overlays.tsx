"use client";

import dynamic from "next/dynamic";
import { useIdleReady } from "@/lib/motion/use-idle-ready";

/**
 * Overlays that are decorative or unreachable on arrival: the custom cursor
 * only matters once the pointer moves, and the cart drawer only once someone
 * opens it. Keeping both out of the initial bundle and off the hydration path
 * buys back main-thread time during the first paint.
 */

const CustomCursor = dynamic(
  () => import("@/components/motion/custom-cursor").then((m) => m.CustomCursor),
  { ssr: false },
);

const CartDrawer = dynamic(
  () => import("@/components/cart/cart-drawer").then((m) => m.CartDrawer),
  { ssr: false },
);

export function DeferredOverlays() {
  const ready = useIdleReady();
  if (!ready) return null;

  return (
    <>
      <CustomCursor />
      <CartDrawer />
    </>
  );
}
