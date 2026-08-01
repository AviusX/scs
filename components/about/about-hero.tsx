"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

/** Typographic intro — no imagery, the mandala itself is the portrait. */
export function AboutHero() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const section = sectionRef.current;
      if (!section) return;

      gsap.to(section.querySelector("[data-ornament]"), {
        rotation: 90,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.8,
        },
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-background pt-40 pb-24 sm:pt-48 sm:pb-32"
    >
      <div
        data-ornament
        className="ornament pointer-events-none absolute top-1/2 right-[-18%] size-[42rem] -translate-y-1/2 opacity-40 sm:right-[-6%] sm:size-[52rem]"
      >
        <MandalaOrnament seed={41} rings={8} className="size-full" />
      </div>

      <div className="relative mx-auto max-w-4xl px-5 sm:px-8">
        <p className="kicker">The Artist</p>
        <TextReveal
          as="h1"
          className="font-display mt-5 max-w-2xl text-5xl leading-[1.05] text-ink sm:text-7xl"
        >
          A soul, <span className="font-display-italic text-primary">a prayer</span>
        </TextReveal>
        <FadeUp
          delay={0.15}
          className="mt-8 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
        >
          <p>
            Ruby Bhatnagar paints under the name{" "}
            <em className="font-display-italic text-ink">Roohi Ek Ardaas</em> —
            a soul, a prayer. Self-taught and devotional in practice, she works
            in sacred geometry: mandalas built dot by dot, line by line, as a
            way of listening inward.
          </p>
        </FadeUp>
      </div>
    </section>
  );
}
