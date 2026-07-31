"use client";

import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

/** Closing invitation to browse the collection, styled after final-cta.tsx. */
export function TestimonialsCta() {
  return (
    <section className="relative overflow-hidden bg-background-deep py-32 sm:py-44">
      <div className="hairline-gold absolute top-0 right-[10%] left-[10%]" />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8">
        <p className="kicker">Your wall, next</p>
        <TextReveal
          as="h2"
          className="font-display mt-5 text-4xl leading-tight text-ink sm:text-6xl"
        >
          Find the circle that finds you
        </TextReveal>
        <FadeUp
          delay={0.1}
          className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
        >
          <p>
            Every original is painted once. Browse the collection and bring
            one home.
          </p>
        </FadeUp>
        <FadeUp delay={0.2} className="mt-10">
          <TransitionLink
            href="/gallery"
            data-cursor-label="View"
            className="inline-block rounded-full bg-accent px-10 py-4 text-sm font-semibold tracking-wide text-on-accent transition-all duration-300 hover:bg-accent-deep hover:shadow-[0_16px_50px_-16px_var(--th-accent)]"
          >
            Browse the originals
          </TransitionLink>
        </FadeUp>
      </div>
    </section>
  );
}
