"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

/** Museum wall-label styling for her solo exhibition debut. */
export function ExhibitionsSection() {
  return (
    <section className="texture-grain relative overflow-hidden bg-background-deep py-28 sm:py-36">
      <div className="pointer-events-none absolute -top-24 -left-24 size-72 opacity-20">
        <MandalaOrnament seed={64} rings={6} className="size-full" />
      </div>

      <div className="relative mx-auto max-w-4xl px-5 sm:px-8">
        <p className="kicker">Exhibitions</p>
        <TextReveal
          as="h2"
          className="font-display mt-4 text-4xl leading-tight text-ink sm:text-5xl"
        >
          Her solo debut
        </TextReveal>

        <FadeUp delay={0.1} className="mt-12">
          <div className="rounded-lg border border-border-strong bg-surface p-8 sm:p-12">
            <div className="flex flex-col gap-1">
              <p className="text-[0.65rem] tracking-[0.28em] text-accent-deep uppercase">
                25 – 27 November 2025
              </p>
              <h3 className="font-display-italic mt-2 text-2xl leading-snug text-ink sm:text-3xl">
                Sacred Circles — A Solo Exhibition of Paintings
              </h3>
            </div>

            <div className="hairline-gold my-8 w-full" />

            <dl className="grid grid-cols-1 gap-6 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-[0.65rem] tracking-[0.2em] text-ink-faint uppercase">
                  Venue
                </dt>
                <dd className="mt-2 leading-relaxed text-ink">
                  Tavern Hall, Gaiety Theatre
                  <br />
                  The Mall, Shimla, HP
                </dd>
              </div>
              <div>
                <dt className="text-[0.65rem] tracking-[0.2em] text-ink-faint uppercase">
                  Organised by
                </dt>
                <dd className="mt-2 leading-relaxed text-ink">
                  Mahsu Art Society Shimla
                  <br />
                  (MASS)
                </dd>
              </div>
              <div>
                <dt className="text-[0.65rem] tracking-[0.2em] text-ink-faint uppercase">
                  Curated by
                </dt>
                <dd className="mt-2 leading-relaxed text-ink">
                  Dr. Bhader Singh
                  <br />
                  Founder, MASS
                </dd>
              </div>
            </dl>

            <div className="hairline-gold my-8 w-full" />

            <blockquote className="font-display-italic text-lg leading-relaxed text-ink-muted sm:text-xl">
              &ldquo;Ruby&rsquo;s mandalas reveal a refined command of line,
              colour, and form. They explore cycles, balance, and the
              interplay of energy and stillness&hellip; Each work converts
              meticulous craft into a visual language that reaches beyond the
              immediate, connecting the intimate with the transcendent.&rdquo;
            </blockquote>
            <p className="mt-4 text-[0.7rem] tracking-[0.18em] text-accent-deep uppercase">
              — Dr. Bhader Singh, Founder, MASS
            </p>
          </div>
        </FadeUp>
      </div>
    </section>
  );
}
