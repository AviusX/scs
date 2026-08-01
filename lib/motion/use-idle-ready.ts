"use client";

import { useEffect, useState } from "react";

/**
 * True once the main thread has gone idle after hydration.
 *
 * Used to hold back work that is invisible or unreachable during the first
 * moments of a visit — the WebGL hero scene, the custom cursor, the cart
 * drawer — so it competes with neither hydration nor the first paint.
 */
export function useIdleReady(timeout = 1800): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => setReady(true), { timeout });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => setReady(true), 400);
    return () => window.clearTimeout(timer);
  }, [timeout]);

  return ready;
}
