"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Category } from "@/lib/data/types";

interface GalleryFiltersProps {
  categories: Category[];
  /** Price bounds in whole currency units for the visitor's currency */
  currencySymbol: string;
}

/**
 * URL-driven search + filters: ?q= &category= &min= &max=
 * Search debounces 350ms; everything else applies immediately.
 */
export function GalleryFilters({ categories, currencySymbol }: GalleryFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const currentQ = searchParams.get("q") ?? "";
  const currentCategory = searchParams.get("category") ?? "";
  const currentMin = searchParams.get("min") ?? "";
  const currentMax = searchParams.get("max") ?? "";

  const [q, setQ] = useState(currentQ);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const apply = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      startTransition(() => {
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
      });
    },
    [router, pathname, searchParams],
  );

  // Debounced search sync
  useEffect(() => {
    if (q === currentQ) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => apply({ q }), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [q, currentQ, apply]);

  const hasFilters = Boolean(currentQ || currentCategory || currentMin || currentMax);

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="relative max-w-xl">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="pointer-events-none absolute top-1/2 left-5 size-[18px] -translate-y-1/2 text-ink-faint"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by title, feeling, style, or tag…"
          aria-label="Search artworks"
          className="w-full rounded-full border border-border bg-surface py-3.5 pr-6 pl-13 text-sm text-ink transition-colors outline-none placeholder:text-ink-faint focus:border-accent"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        {/* Category pills */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => apply({ category: "" })}
            className={`rounded-full px-4.5 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-all duration-300 ${
              !currentCategory
                ? "bg-primary text-on-primary"
                : "border border-border text-ink-muted hover:border-accent hover:text-ink"
            }`}
          >
            All
          </button>
          {categories.map((cat) => {
            const active = currentCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => apply({ category: active ? "" : cat.slug })}
                className={`rounded-full px-4.5 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-all duration-300 ${
                  active
                    ? "bg-primary text-on-primary"
                    : "border border-border text-ink-muted hover:border-accent hover:text-ink"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Price range */}
        <div className="flex items-center gap-2.5" role="group" aria-label="Filter by price">
          <span className="text-[0.65rem] tracking-[0.22em] text-ink-faint uppercase">Price</span>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-ink-faint">
              {currencySymbol}
            </span>
            <input
              type="number"
              min={0}
              defaultValue={currentMin}
              key={`min-${currentMin}`}
              onBlur={(e) => apply({ min: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && apply({ min: e.currentTarget.value })}
              placeholder="Min"
              aria-label="Minimum price"
              className="w-24 rounded-full border border-border bg-surface py-2 pr-3 pl-8 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-accent"
            />
          </div>
          <span className="h-px w-3 bg-border-strong" />
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs text-ink-faint">
              {currencySymbol}
            </span>
            <input
              type="number"
              min={0}
              defaultValue={currentMax}
              key={`max-${currentMax}`}
              onBlur={(e) => apply({ max: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && apply({ max: e.currentTarget.value })}
              placeholder="Max"
              aria-label="Maximum price"
              className="w-24 rounded-full border border-border bg-surface py-2 pr-3 pl-8 text-sm text-ink outline-none placeholder:text-ink-faint focus:border-accent"
            />
          </div>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              startTransition(() => router.replace(pathname, { scroll: false }));
            }}
            className="text-xs tracking-[0.16em] text-accent-deep uppercase underline-offset-4 hover:underline"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
