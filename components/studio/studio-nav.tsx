"use client";

import { usePathname } from "next/navigation";
import { TransitionLink } from "@/components/motion/page-transition";
import { signOutAction } from "@/lib/auth/actions";

const LINKS = [
  { href: "/studio", label: "Dashboard" },
  { href: "/studio/artworks", label: "Artworks" },
  { href: "/studio/categories", label: "Categories" },
  { href: "/studio/tags", label: "Tags" },
  { href: "/studio/testimonials", label: "Testimonials" },
  { href: "/studio/orders", label: "Orders" },
] as const;

export function StudioNav() {
  const pathname = usePathname();

  return (
    <div className="sticky top-16 z-40 border-b border-border bg-background/95 backdrop-blur-md sm:top-[4.5rem]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 overflow-x-auto px-6 py-3 sm:px-8">
        <nav className="flex items-center gap-6" aria-label="Studio">
          {LINKS.map((link) => {
            const active = link.href === "/studio" ? pathname === "/studio" : pathname.startsWith(link.href);
            return (
              <TransitionLink
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap text-[0.72rem] tracking-[0.16em] uppercase transition-colors ${
                  active ? "text-accent-deep" : "text-ink-muted hover:text-ink"
                }`}
              >
                {link.label}
              </TransitionLink>
            );
          })}
        </nav>
        <form action={signOutAction}>
          <button
            type="submit"
            className="whitespace-nowrap text-[0.7rem] tracking-[0.14em] text-ink-faint uppercase transition-colors hover:text-danger"
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
