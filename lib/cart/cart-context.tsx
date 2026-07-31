"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

/**
 * Frontend-only cart (no customer accounts yet). Persisted to localStorage.
 * Every artwork is a unique original, so quantity is always 1 and adding an
 * item already in the cart is a no-op. Prices are captured at add-time for
 * display only — checkout always re-resolves authoritative prices server-side.
 */
export interface CartItem {
  id: string;
  slug: string;
  title: string;
  categoryName: string;
  imageUrl: string | null;
  amountMinor: number;
  currency: string;
}

/**
 * Server verdict for one cart line. Structurally matches CartItemStatus from
 * the payments service, redeclared here so this client module stays free of
 * server-only imports.
 */
export interface CartItemVerdict {
  id: string;
  title: string;
  ok: boolean;
  amountMinor: number | null;
  currency: string | null;
  issue?: "sold" | "held" | "unavailable" | "no_price" | "missing";
}

/** Lines that are gone for good rather than temporarily blocked. */
const REMOVABLE_ISSUES = new Set(["sold", "missing", "unavailable"]);

interface CartContextValue {
  items: CartItem[];
  count: number;
  hydrated: boolean;
  isOpen: boolean;
  has: (id: string) => boolean;
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  /** Drops sold/vanished lines and refreshes prices; returns the dropped ones. */
  reconcile: (verdicts: CartItemVerdict[]) => CartItemVerdict[];
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "scs-cart-v1";

/**
 * Module-level cart store consumed via useSyncExternalStore: the server
 * snapshot is an empty, un-hydrated cart; the first client read hydrates
 * from localStorage, and every mutation persists back synchronously.
 */
interface CartSnapshot {
  items: CartItem[];
  hydrated: boolean;
}

const serverSnapshot: CartSnapshot = { items: [], hydrated: false };

let snapshot: CartSnapshot | null = null;
const listeners = new Set<() => void>();

function readStorage(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    // corrupted or unavailable storage — start fresh
    return [];
  }
}

function getSnapshot(): CartSnapshot {
  if (!snapshot) snapshot = { items: readStorage(), hydrated: true };
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function updateItems(update: (prev: CartItem[]) => CartItem[]) {
  const prev = getSnapshot().items;
  const next = update(prev);
  if (next === prev) return;
  snapshot = { items: next, hydrated: true };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable (private mode) — cart lives in memory only
  }
  for (const listener of listeners) listener();
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { items, hydrated } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => serverSnapshot,
  );
  const [isOpen, setIsOpen] = useState(false);

  const addItem = useCallback((item: CartItem) => {
    updateItems((prev) =>
      prev.some((i) => i.id === item.id) ? prev : [...prev, item],
    );
    setIsOpen(true);
  }, []);

  const removeItem = useCallback((id: string) => {
    updateItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const reconcile = useCallback((verdicts: CartItemVerdict[]) => {
    const byId = new Map(verdicts.map((v) => [v.id, v]));
    const dropped = verdicts.filter(
      (v) => !v.ok && v.issue && REMOVABLE_ISSUES.has(v.issue),
    );
    const droppedIds = new Set(dropped.map((v) => v.id));

    updateItems((prev) => {
      let changed = false;
      const next: CartItem[] = [];
      for (const item of prev) {
        if (droppedIds.has(item.id)) {
          changed = true;
          continue;
        }
        const verdict = byId.get(item.id);
        if (
          verdict?.ok &&
          verdict.amountMinor !== null &&
          verdict.currency !== null &&
          (verdict.amountMinor !== item.amountMinor || verdict.currency !== item.currency)
        ) {
          changed = true;
          next.push({ ...item, amountMinor: verdict.amountMinor, currency: verdict.currency });
          continue;
        }
        next.push(item);
      }
      return changed ? next : prev;
    });

    return dropped;
  }, []);

  const clear = useCallback(() => updateItems(() => []), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const has = useCallback((id: string) => items.some((i) => i.id === id), [items]);

  const value = useMemo(
    () => ({
      items,
      count: items.length,
      hydrated,
      isOpen,
      has,
      addItem,
      removeItem,
      reconcile,
      clear,
      openCart,
      closeCart,
    }),
    [
      items,
      hydrated,
      isOpen,
      has,
      addItem,
      removeItem,
      reconcile,
      clear,
      openCart,
      closeCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
