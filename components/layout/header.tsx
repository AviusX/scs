"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap, useGSAP } from "@/lib/motion/gsap";
import { TransitionLink } from "@/components/motion/page-transition";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { CartButton } from "@/components/cart/cart-button";

const NAV = [
  { href: "/gallery", label: "Gallery" },
  { href: "/mandala-art", label: "The Art" },
  { href: "/about", label: "The Artist" },
  { href: "/testimonials", label: "Testimonials" },
] as const;

/**
 * usePathname is request-bound under cacheComponents, so it lives in this
 * Suspense-isolated watcher instead of the Header itself — keeping the app
 * shell prerenderable. The header renders without an active link for one
 * frame, then the watcher reports the real pathname.
 */
function PathnameWatcher({ onChange }: { onChange: (pathname: string) => void }) {
  const pathname = usePathname();
  useEffect(() => {
    onChange(pathname);
  }, [pathname, onChange]);
  return null;
}

export function Header() {
  const [pathname, setPathname] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track the route and close the mobile menu on navigation.
  const handlePathnameChange = useCallback((next: string) => {
    setPathname(next);
    setMenuOpen(false);
  }, []);

  useGSAP(
    () => {
      const menu = menuRef.current;
      if (!menu) return;
      if (menuOpen) {
        gsap.set(menu, { display: "flex" });
        gsap.fromTo(menu, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 });
        gsap.fromTo(
          menu.querySelectorAll("[data-menu-item]"),
          { y: 42, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, stagger: 0.07, duration: 0.7, ease: "power4.out", delay: 0.1 },
        );
      } else {
        gsap.to(menu, {
          autoAlpha: 0,
          duration: 0.3,
          onComplete: () => gsap.set(menu, { display: "none" }),
        });
      }
    },
    { dependencies: [menuOpen] },
  );

  return (
    <>
      <Suspense fallback={null}>
        <PathnameWatcher onChange={handlePathnameChange} />
      </Suspense>
      <header
        className={`fixed inset-x-0 top-0 z-[100] transition-all duration-500 ${
          scrolled
            ? "border-b border-border/70 bg-background/85 backdrop-blur-md"
            : "border-b border-transparent bg-gradient-to-b from-background/95 via-background/72 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:h-[4.5rem] sm:px-8">
          <TransitionLink href="/" className="group flex items-center gap-3">
            <span
              aria-hidden
              className="relative block size-9 animate-slow-spin [animation-duration:40s]"
            >
              <MandalaOrnament seed={3} rings={3} className="size-full" />
            </span>
            <span className="text-halo flex flex-col leading-none">
              <span className="font-display text-[0.95rem] tracking-wide text-ink sm:text-base">
                Sacred Circles of the Soul
              </span>
              <span className="mt-1 text-[0.58rem] tracking-[0.28em] text-ink-faint uppercase">
                Roohi Ek Ardaas
              </span>
            </span>
          </TransitionLink>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary">
            {NAV.map((item) => {
              const active = pathname !== "" && pathname.startsWith(item.href);
              return (
                <TransitionLink
                  key={item.href}
                  href={item.href}
                  className={`text-halo relative text-[0.8rem] tracking-[0.14em] uppercase transition-colors ${
                    active ? "text-accent-deep" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute -bottom-1.5 left-1/2 size-[3px] -translate-x-1/2 rounded-full bg-accent transition-opacity ${
                      active ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </TransitionLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <CartButton />
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex size-10 flex-col items-center justify-center gap-[5px] rounded-full border border-border transition-colors hover:border-accent md:hidden"
            >
              <span
                className={`block h-px w-4 bg-ink transition-transform duration-300 ${menuOpen ? "translate-y-[3px] rotate-45" : ""}`}
              />
              <span
                className={`block h-px w-4 bg-ink transition-transform duration-300 ${menuOpen ? "-translate-y-[3px] -rotate-45" : ""}`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen mobile menu */}
      <div
        ref={menuRef}
        className="fixed inset-0 z-[95] hidden flex-col items-center justify-center gap-2 bg-background/97 opacity-0 backdrop-blur-lg md:hidden"
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="ornament size-[130vw] animate-slow-spin opacity-[0.08]">
            <MandalaOrnament seed={11} rings={7} className="size-full" />
          </div>
        </div>
        {NAV.map((item) => (
          <div key={item.href} data-menu-item>
            <TransitionLink
              href={item.href}
              className="font-display block px-6 py-3 text-3xl text-ink transition-colors hover:text-accent-deep"
            >
              {item.label}
            </TransitionLink>
          </div>
        ))}
        <div data-menu-item className="mt-6">
          <span className="kicker">Roohi Ek Ardaas</span>
        </div>
      </div>
    </>
  );
}
