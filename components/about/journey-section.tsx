"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

/** Two-column narrative: her journey from childhood play to sacred geometry. */
export function JourneySection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const section = sectionRef.current;
      if (!section) return;

      gsap.to(section.querySelector("[data-ornament]"), {
        rotation: -110,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.9,
        },
      });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      className="texture-grain relative overflow-hidden bg-background-deep py-28 sm:py-36"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 md:grid-cols-[1.1fr_0.9fr] md:gap-16">
        <div>
          <p className="kicker">Her journey</p>
          <TextReveal
            as="h2"
            className="font-display mt-4 text-4xl leading-tight text-ink sm:text-5xl"
          >
            From bedsheets and dupattas to sacred geometry
          </TextReveal>
          <FadeUp className="mt-6 space-y-4 text-base leading-relaxed text-ink-muted sm:text-lg">
            <p>
              Ruby Bhatnagar&rsquo;s practice unfolds at the intersection of
              devotion, pattern, and meditative rhythm. A self-taught artist,
              she began painting as a child, finding joy in transforming
              simple fabrics — bed sheets, dupattas — into spaces of
              imagination and reflection.
            </p>
            <p>
              What started as play gradually became a spiritual pursuit. Over
              time, her work evolved into an engagement with sacred geometry,
              where the mandala functions not only as an artistic form but as
              a language of the spirit.
            </p>
          </FadeUp>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-sm">
          <div
            data-ornament
            className="ornament absolute inset-0 opacity-70"
          >
            <MandalaOrnament
              seed={53}
              rings={8}
              strokeColor="var(--th-primary)"
              dotColor="var(--th-accent)"
              className="size-full"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
