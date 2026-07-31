"use client";

import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

/** Closing invitation, styled after components/home/final-cta.tsx. */
export function AboutCta() {
  return (
    <section className="relative overflow-hidden bg-background py-32 sm:py-44">
      <div className="hairline-gold absolute top-0 right-[10%] left-[10%]" />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8">
        <p className="kicker">Carry the practice forward</p>
        <TextReveal
          as="h2"
          className="font-display mt-5 text-4xl leading-tight text-ink sm:text-6xl"
        >
          Meet the work she has made
        </TextReveal>
        <FadeUp
          delay={0.1}
          className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
        >
          <p>
            From her first exhibition to the originals available today, every
            piece carries the same intention — stillness, made visible.
          </p>
        </FadeUp>
        <FadeUp
          delay={0.2}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <TransitionLink
            href="/gallery"
            data-cursor-label="View"
            className="inline-block rounded-full bg-accent px-10 py-4 text-sm font-semibold tracking-wide text-on-accent transition-all duration-300 hover:bg-accent-deep hover:shadow-[0_16px_50px_-16px_var(--th-accent)]"
          >
            See her originals
          </TransitionLink>
          <TransitionLink
            href="/mandala-art"
            className="group inline-flex items-center gap-2 rounded-full border border-border-strong px-10 py-4 text-sm font-medium tracking-wide text-ink transition-colors duration-300 hover:border-accent hover:text-accent-deep"
          >
            Understand the art
            <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </TransitionLink>
        </FadeUp>
      </div>
    </section>
  );
}
