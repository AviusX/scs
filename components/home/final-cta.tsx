"use client";

import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-background py-32 sm:py-44">
      <div className="hairline-gold absolute top-0 right-[10%] left-[10%]" />
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8">
        <p className="kicker">An invitation</p>
        <TextReveal
          as="h2"
          className="font-display mt-5 text-4xl leading-tight text-ink sm:text-6xl"
        >
          Bring a sacred circle home
        </TextReveal>
        <FadeUp delay={0.1} className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
          <p>
            Each original is painted once, blessed with intention, and shipped
            with care — wherever in the world your walls may be.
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
