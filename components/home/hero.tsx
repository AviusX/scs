"use client";

import { useRef, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TransitionLink } from "@/components/motion/page-transition";

// Three.js stays out of the critical bundle; the SVG mandala below is the
// instant fallback until the WebGL scene streams in.
const HeroMandala = dynamic(
  () => import("@/components/home/hero-mandala").then((m) => m.HeroMandala),
  { ssr: false },
);

function riseDelay(seconds: number): CSSProperties {
  return { "--rise-delay": `${seconds}s` } as CSSProperties;
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const section = sectionRef.current;
      if (!section) return;

      // Text drifts up and thins out as the mandala dissolves
      gsap.to(section.querySelector("[data-hero-content]"), {
        yPercent: -18,
        autoAlpha: 0,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "28% top",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden"
    >
      {/* Static sacred-geometry fallback (visible for no-WebGL / reduced motion) */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="ornament size-[92vmin] opacity-25">
          <MandalaOrnament seed={5} rings={7} className="size-full" />
        </div>
      </div>

      <HeroMandala className="absolute inset-0" />

      <div
        data-hero-content
        className="pointer-events-none relative z-10 flex flex-col items-center px-6 text-center"
      >
        {/* Soft halo of the page background so the copy stays legible over
            the particle mandala; feathers out so the artwork stays present. */}
        <div
          aria-hidden
          className="absolute -inset-x-[16vw] -inset-y-[12vh] -z-10 bg-[radial-gradient(ellipse_55%_52%_at_center,var(--th-background)_18%,color-mix(in_srgb,var(--th-background)_72%,transparent)_52%,transparent_78%)]"
        />
        <p className="kicker hero-rise" style={riseDelay(0.05)}>
          Original mandala paintings · Roohi Ek Ardaas
        </p>

        <h1 className="font-display mt-6 max-w-5xl text-[clamp(2.6rem,8.5vw,6.5rem)] leading-[1.02] text-ink">
          <span className="hero-rise block" style={riseDelay(0.16)}>
            Sacred Circles
          </span>
          <span
            className="font-display-italic hero-rise block text-primary"
            style={riseDelay(0.3)}
          >
            of the Soul
          </span>
        </h1>

        <p
          className="hero-rise mt-7 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
          style={riseDelay(0.46)}
        >
          Every circle suggests wholeness. Every line holds meaning. One-of-a-kind
          mandalas painted in stillness, dot by dot — an inward journey you can
          bring home.
        </p>

        <div
          className="hero-rise pointer-events-auto mt-10 flex flex-wrap items-center justify-center gap-4"
          style={riseDelay(0.6)}
        >
          <TransitionLink
            href="/gallery"
            data-cursor-label="View"
            className="rounded-full bg-primary px-8 py-3.5 text-sm font-medium tracking-wide text-on-primary transition-all duration-300 hover:bg-primary-deep hover:shadow-[0_12px_40px_-12px_var(--th-primary)]"
          >
            Enter the Gallery
          </TransitionLink>
          <TransitionLink
            href="/mandala-art"
            className="group rounded-full border border-border-strong bg-background/70 px-8 py-3.5 text-sm font-medium tracking-wide text-ink backdrop-blur-sm transition-colors duration-300 hover:border-accent hover:text-accent-deep"
          >
            What is a Mandala?
            <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </TransitionLink>
        </div>
      </div>

      {/* Scroll cue — sits above the particle field with a soft scrim so it
          stays legible against the densest part of the mandala. */}
      <div
        className="hero-rise absolute bottom-0 left-1/2 z-10 flex w-full -translate-x-1/2 justify-center bg-gradient-to-t from-background/80 via-background/35 to-transparent pb-8 pt-16"
        style={riseDelay(0.9)}
      >
        <div className="flex flex-col items-center gap-2 text-ink-muted">
          <span className="text-[0.65rem] tracking-[0.3em] uppercase">Scroll</span>
          <span className="block h-10 w-px overflow-hidden bg-border-strong">
            <span className="scroll-cue-line block h-full w-full origin-top bg-accent" />
          </span>
        </div>
      </div>
    </section>
  );
}
