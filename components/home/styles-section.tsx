"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

interface StyleEntry {
  slug: string;
  name: string;
  seed: number;
  blurb: string;
  specialty?: boolean;
}

const STYLES: StyleEntry[] = [
  {
    slug: "ornate",
    name: "Ornate",
    seed: 31,
    blurb:
      "Layered compositions informed by Persian and Islamic ornamentation — discipline meeting exuberance.",
  },
  {
    slug: "traditional",
    name: "Traditional",
    seed: 47,
    blurb:
      "Classic sacred geometry: lotus forms, concentric rings, and the quiet order of ancient diagrams.",
  },
  {
    slug: "dot",
    name: "Dot",
    seed: 59,
    blurb:
      "Countless hand-placed dots blooming into floral motifs — stillness turned into gentle motion.",
  },
  {
    slug: "thematic",
    name: "Thematic",
    seed: 73,
    blurb:
      "Her most unique creations: mandalas that tell a story — a peacock's iridescence, Shiva and Shakti in union.",
    specialty: true,
  },
];

export function StylesSection() {
  return (
    <section className="bg-background py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="kicker">Four languages of the circle</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <TextReveal
            as="h2"
            className="font-display max-w-xl text-4xl leading-tight text-ink sm:text-5xl"
          >
            Every mandala speaks in its own tongue
          </TextReveal>
          <TransitionLink
            href="/mandala-art"
            className="group mb-2 inline-flex items-center gap-3 text-sm font-medium tracking-[0.14em] text-accent-deep uppercase"
          >
            About the art
            <span className="h-px w-10 bg-accent transition-all duration-400 group-hover:w-16" />
          </TransitionLink>
        </div>

        <FadeUp stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STYLES.map((style) => (
            <TransitionLink
              key={style.slug}
              href={`/gallery?category=${style.slug}`}
              data-cursor-label="Browse"
              className="group relative flex flex-col overflow-hidden rounded-md border border-border bg-surface p-7 transition-all duration-500 hover:-translate-y-1.5 hover:border-accent/60 hover:shadow-[0_24px_60px_-30px_rgba(30,27,46,0.3)]"
            >
              {style.specialty && (
                <span className="absolute top-5 right-5 rounded-full bg-accent-soft px-3 py-1 text-[0.58rem] font-semibold tracking-[0.18em] text-accent-deep uppercase">
                  Her specialty
                </span>
              )}
              <div className="ornament size-24 transition-transform duration-700 ease-[var(--ease-bloom)] group-hover:rotate-45">
                <MandalaOrnament seed={style.seed} rings={4} className="size-full" />
              </div>
              <h3 className="font-display mt-7 text-2xl text-ink transition-colors duration-300 group-hover:text-accent-deep">
                {style.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{style.blurb}</p>
              <span className="mt-auto inline-block pt-6 text-[0.65rem] tracking-[0.24em] text-ink-faint uppercase transition-colors group-hover:text-accent-deep">
                Explore {style.name} →
              </span>
            </TransitionLink>
          ))}
        </FadeUp>
      </div>
    </section>
  );
}
