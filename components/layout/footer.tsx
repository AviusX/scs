"use client";

import { useSyncExternalStore } from "react";
import { TransitionLink } from "@/components/motion/page-transition";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";

const noopSubscribe = () => () => {};

function CopyrightYear() {
  // new Date() during prerender is disallowed by Cache Components, so the
  // year is a client-only external value with a static server fallback.
  const year = useSyncExternalStore(
    noopSubscribe,
    () => new Date().getFullYear(),
    () => 2026,
  );
  return <>{year}</>;
}

const FOOTER_NAV = [
  { href: "/gallery", label: "Gallery" },
  { href: "/mandala-art", label: "The Art" },
  { href: "/about", label: "The Artist" },
  { href: "/testimonials", label: "Testimonials" },
];

export function Footer() {
  return (
    <footer className="texture-grain relative overflow-hidden border-t border-border bg-background-deep">
      {/* Half-mandala rising from the bottom edge */}
      <div className="pointer-events-none absolute -bottom-[38rem] left-1/2 size-[76rem] -translate-x-1/2">
        <div className="ornament size-full animate-slow-spin">
          <MandalaOrnament seed={21} rings={8} className="size-full" />
        </div>
      </div>

      <div className="relative mx-auto max-w-7xl px-5 pt-16 pb-10 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-10 md:flex-row">
          <div className="max-w-sm">
            <p className="font-display text-2xl text-ink">Sacred Circles of the Soul</p>
            <p className="mt-1 text-[0.62rem] tracking-[0.3em] text-ink-faint uppercase">
              Mandala paintings by Roohi Ek Ardaas
            </p>
            <p className="mt-5 text-sm leading-relaxed text-ink-muted">
              Every line holds meaning, every circle suggests wholeness, and every
              hue carries an energy of purpose. Original mandala paintings, made in
              stillness — offered to your home.
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-3">
            {FOOTER_NAV.map((item) => (
              <TransitionLink
                key={item.href}
                href={item.href}
                className="text-sm text-ink-muted transition-colors hover:text-accent-deep"
              >
                {item.label}
              </TransitionLink>
            ))}
            <a
              href="mailto:roohi.noorie@gmail.com"
              className="text-sm text-ink-muted transition-colors hover:text-accent-deep"
            >
              Contact
            </a>
            <a
              href="https://instagram.com/roohi.noorie"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-ink-muted transition-colors hover:text-accent-deep"
            >
              Instagram
            </a>
          </nav>
        </div>

        <div className="hairline-gold mt-12" />

        <div className="mt-6 flex flex-col items-center justify-between gap-3 text-xs text-ink-faint sm:flex-row">
          <p>
            © <CopyrightYear /> Sacred Circles of the Soul · Ruby Bhatnagar
            “Roohi Ek Ardaas”
          </p>
          <TransitionLink href="/studio" className="transition-colors hover:text-ink-muted">
            Artist Studio
          </TransitionLink>
        </div>
      </div>
    </footer>
  );
}
