"use client";

import { useCart } from "@/lib/cart/cart-context";

export function CartButton() {
  const { count, hydrated, openCart } = useCart();

  return (
    <button
      type="button"
      aria-label={`Open cart${count > 0 ? ` (${count} item${count === 1 ? "" : "s"})` : ""}`}
      onClick={openCart}
      data-cursor
      className="relative flex size-10 items-center justify-center rounded-full border border-border text-ink transition-colors hover:border-accent hover:text-accent-deep"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="size-[18px]"
        aria-hidden
      >
        <path d="M6 8h12l-1.2 11.2a1.6 1.6 0 0 1-1.6 1.4H8.8a1.6 1.6 0 0 1-1.6-1.4L6 8Z" />
        <path d="M9 8V6.8a3 3 0 0 1 6 0V8" />
      </svg>
      {hydrated && count > 0 && (
        <span className="absolute -top-1 -right-1 flex size-[18px] items-center justify-center rounded-full bg-accent text-[0.6rem] font-bold text-on-accent">
          {count}
        </span>
      )}
    </button>
  );
}
