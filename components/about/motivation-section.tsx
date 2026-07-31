"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

/** Centered narrative — the inward journey behind every mandala. */
export function MotivationSection() {
  return (
    <section className="relative bg-background py-28 sm:py-36">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-5 text-center sm:px-8">
        <div className="ornament size-14 opacity-80">
          <MandalaOrnament seed={9} rings={3} className="size-full" />
        </div>

        <p className="kicker mt-8">Motivation &amp; inspiration</p>
        <TextReveal
          as="h2"
          className="font-display mt-4 text-4xl leading-tight text-ink sm:text-5xl"
        >
          Every line holds meaning
        </TextReveal>

        <FadeUp className="mt-7 space-y-5 text-base leading-relaxed text-ink-muted sm:text-lg">
          <p>
            Her art reflects an inward journey. Each mandala is both
            contemplation and manifestation, shaped by stillness, focus, and
            intention. The steady flow of dots, the symmetry of form, and the
            balance of colour evoke the movement of thought and breath.
          </p>
          <p>
            Patience becomes a form of devotion; repetition, a method of
            attaining clarity. She believes art can open a path toward harmony
            between the inner and the divine —{" "}
            <em className="font-display-italic text-ink">
              every line holds meaning, every circle suggests wholeness, every
              hue carries an energy of purpose
            </em>
            .
          </p>
        </FadeUp>

        <div className="hairline-gold mt-12 w-24" />
      </div>
    </section>
  );
}
