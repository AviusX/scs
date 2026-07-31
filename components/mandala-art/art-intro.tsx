"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";

export function ArtIntro() {
  return (
    <section className="relative overflow-hidden bg-background pt-40 pb-24 sm:pt-48 sm:pb-32">
      <div className="pointer-events-none absolute -top-[26rem] left-1/2 size-[52rem] -translate-x-1/2">
        <div className="ornament size-full animate-slow-spin opacity-[0.14]">
          <MandalaOrnament seed={41} rings={8} className="size-full" />
        </div>
      </div>

      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
        <p className="kicker">The art</p>
        <TextReveal
          as="h1"
          className="font-display mt-5 text-5xl leading-[1.05] text-ink sm:text-7xl"
        >
          The circle that contains everything
        </TextReveal>
        <FadeUp delay={0.15} className="mx-auto mt-8 max-w-2xl space-y-5 text-base leading-relaxed text-ink-muted sm:text-lg">
          <p>
            The word <em className="font-display-italic text-ink">mandala</em> comes from
            Sanskrit and means “circle”. To Roohi Ek Ardaas it signifies far more
            than a shape: wholeness, continuity, and the connection between self
            and cosmos. Every form and colour within a mandala carries meaning,
            revealing layers of presence, change, and contemplative depth.
          </p>
          <p>
            Each mandala she creates is unique — shapes and colours arise from
            specific moods, states of mind, or thematic influences. The mandala
            serves as a guide and a bridge: a space of stillness where geometry
            expresses the sacred.
          </p>
        </FadeUp>
        <div className="hairline-gold mx-auto mt-16 max-w-md" />
        <FadeUp delay={0.1} className="mt-8">
          <p className="text-[0.68rem] tracking-[0.3em] text-ink-faint uppercase">
            Scroll to watch one take form
          </p>
        </FadeUp>
      </div>
    </section>
  );
}
