"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

/** Typographic intro for the testimonials page. */
export function TestimonialsHero() {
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
      className="relative overflow-hidden bg-background pt-40 pb-20 sm:pt-48 sm:pb-24"
    >
      <div
        data-ornament
        className="ornament pointer-events-none absolute top-1/2 left-[-18%] size-[40rem] -translate-y-1/2 opacity-35 sm:left-[-6%] sm:size-[48rem]"
      >
        <MandalaOrnament seed={29} rings={7} className="size-full" />
      </div>

      <div className="relative mx-auto max-w-3xl px-5 text-center sm:px-8">
        <p className="kicker">Testimonials</p>
        <TextReveal
          as="h1"
          className="font-display mx-auto mt-5 max-w-2xl text-5xl leading-[1.05] text-ink sm:text-6xl"
        >
          What collectors feel
        </TextReveal>
        <FadeUp
          delay={0.15}
          className="mx-auto mt-7 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
        >
          <p>
            Each original leaves her studio in the Himalayan foothills and
            finds a wall somewhere else in the world. These are the words
            collectors have shared once a mandala came home.
          </p>
        </FadeUp>
      </div>
    </section>
  );
}
