"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

export function ArtistTeaser() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const section = sectionRef.current;
      if (!section) return;

      gsap.to(section.querySelector("[data-ornament]"), {
        rotation: 120,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.4,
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
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 md:grid-cols-2 md:gap-10">
        <div className="relative mx-auto aspect-square w-full max-w-md">
          <div data-ornament className="ornament absolute inset-0">
            <MandalaOrnament seed={13} rings={7} className="size-full" />
          </div>
          <div className="absolute inset-[18%] flex items-center justify-center rounded-full bg-surface shadow-[0_30px_80px_-40px_rgba(30,27,46,0.35)]">
            <div className="px-8 text-center sm:px-14">
              <p className="text-balance font-display-italic text-[clamp(1.15rem,1.6vw,1.45rem)] leading-[1.5] text-primary">
                Patience becomes a form of devotion, and repetition a method
                of attaining clarity.
              </p>
              <div className="hairline-gold mx-auto mt-4 w-10 sm:mt-6" />
              <p className="kicker mt-3 text-[0.6rem] sm:mt-4">Roohi Ek Ardaas</p>
            </div>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[21%] rounded-full border border-border/70"
          />
        </div>

        <div>
          <p className="kicker">The artist</p>
          <TextReveal
            as="h2"
            className="font-display mt-4 text-4xl leading-tight text-ink sm:text-5xl"
          >
            Ruby Bhatnagar, painting as Roohi Ek Ardaas
          </TextReveal>
          <FadeUp className="mt-6 space-y-4 text-base leading-relaxed text-ink-muted">
            <p>
              A self-taught artist from the Himalayan foothills, Ruby began as a
              child, turning bedsheets and dupattas into spaces of imagination.
              What started as play became a spiritual pursuit — an engagement
              with sacred geometry where the mandala is not only a form, but a
              language of the spirit.
            </p>
            <p>
              Her pen name, <em className="font-display-italic text-ink">Roohi Ek Ardaas</em> —
              “a soul, a prayer” — is the intention behind every piece.
            </p>
          </FadeUp>
          <FadeUp delay={0.15} className="mt-9">
            <TransitionLink
              href="/about"
              data-cursor-label="Meet"
              className="group inline-flex items-center gap-3 text-sm font-medium tracking-[0.14em] text-accent-deep uppercase"
            >
              Meet the artist
              <span className="h-px w-10 bg-accent transition-all duration-400 group-hover:w-16" />
            </TransitionLink>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
