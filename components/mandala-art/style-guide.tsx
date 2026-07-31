"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { TextReveal, FadeUp } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

interface StyleDetail {
  slug: string;
  name: string;
  seed: number;
  essence: string;
  body: string;
  example: string;
  specialty?: boolean;
}

const STYLES: StyleDetail[] = [
  {
    slug: "ornate",
    name: "Ornate",
    seed: 31,
    essence: "Discipline meeting exuberance",
    body: "Ornate mandalas explore the splendour of intricate design and the precision of structure. Evolving from a single point, they grow into layered compositions informed by Persian and Islamic ornamentation — rich hues building into a complex interplay of line and depth, each layer increasing the sense of order and rhythm.",
    example: "As in “The Ornate Mandala” — purples and blues over white gesso, accented with warm yellow and orange.",
  },
  {
    slug: "traditional",
    name: "Traditional",
    seed: 47,
    essence: "The quiet order of ancient diagrams",
    body: "Traditional mandalas honour the classical grammar of sacred geometry: lotus petals, concentric rings, and forms drawn from centuries of contemplative practice. They are the closest to the mandala's origins as an instrument of meditation — balanced, symmetrical, serene.",
    example: "Lotus forms and chakra rings, painted in the palettes of dawn and devotion.",
  },
  {
    slug: "dot",
    name: "Dot",
    seed: 59,
    essence: "Stillness turned into gentle motion",
    body: "Dot mandalas blossom through countless individually placed dots, arranged in floral motifs and soft gradations. The technique demands extraordinary patience — thousands of steady breaths, one dot at a time — blending structured pattern with nature's fluid grace.",
    example: "As in “The Botanical Dot Mandala” — pinks and whites blooming against black gesso.",
  },
  {
    slug: "thematic",
    name: "Thematic",
    seed: 73,
    essence: "Her most unique creations",
    body: "Thematic mandalas are Roohi Ek Ardaas's specialty and her most distinctive work: mandalas that carry a story within the circle. A peacock's iridescence becomes jewel-like ornament; Shiva and Shakti meet at the centre of a Shri Chakra. Here the mandala stops being only geometry and becomes narrative, devotion, and portrait at once.",
    example: "As in “The Peacock Mandala” and “The Shiva Shakti Mandala”.",
    specialty: true,
  },
];

export function StyleGuide() {
  return (
    <section className="texture-grain relative bg-background-deep py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="kicker">The four styles</p>
        <TextReveal
          as="h2"
          className="font-display mt-4 max-w-2xl text-4xl leading-tight text-ink sm:text-5xl"
        >
          Four ways a circle can speak
        </TextReveal>

        <div className="mt-16 space-y-6">
          {STYLES.map((style, i) => (
            <FadeUp key={style.slug} delay={0.05 * i}>
              <div
                className={`group relative grid items-center gap-8 overflow-hidden rounded-lg border p-8 sm:p-10 md:grid-cols-[auto_1fr_auto] ${
                  style.specialty
                    ? "border-accent/50 bg-surface-elevated shadow-[0_30px_80px_-50px_var(--th-accent)]"
                    : "border-border bg-surface"
                }`}
              >
                {style.specialty && (
                  <span className="absolute top-6 right-6 rounded-full bg-accent px-3.5 py-1.5 text-[0.6rem] font-semibold tracking-[0.2em] text-on-accent uppercase">
                    The artist&apos;s specialty
                  </span>
                )}

                <div className="ornament size-28 shrink-0 transition-transform duration-700 ease-[var(--ease-bloom)] group-hover:rotate-90 sm:size-36">
                  <MandalaOrnament seed={style.seed} rings={5} className="size-full" />
                </div>

                <div className="min-w-0">
                  <p className="text-[0.65rem] tracking-[0.26em] text-accent-deep uppercase">
                    {style.essence}
                  </p>
                  <h3 className="font-display mt-2 text-3xl text-ink">{style.name}</h3>
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
                    {style.body}
                  </p>
                  <p className="font-display-italic mt-3 text-sm text-ink-faint">{style.example}</p>
                </div>

                <TransitionLink
                  href={`/gallery?category=${style.slug}`}
                  data-cursor-label="Browse"
                  className="justify-self-start rounded-full border border-border-strong px-6 py-3 text-xs font-medium tracking-[0.18em] whitespace-nowrap text-ink uppercase transition-colors duration-300 hover:border-accent hover:text-accent-deep md:justify-self-end"
                >
                  See {style.name}
                </TransitionLink>
              </div>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  );
}
