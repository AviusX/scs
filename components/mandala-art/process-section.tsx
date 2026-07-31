"use client";

import { TextReveal, FadeUp } from "@/components/motion/reveal";

const STEPS = [
  {
    n: "01",
    title: "Intention",
    body: "Each work begins in stillness. A mood, a state of mind, or a theme chooses the mandala — its colours, its openness, its centre.",
  },
  {
    n: "02",
    title: "The ground",
    body: "Surfaces are prepared with devotion: two coats of gesso on MDF or canvas, white for luminous colour, black for dot work that glows.",
  },
  {
    n: "03",
    title: "The first dot",
    body: "The bindu is placed. From this single point every ring, petal, and line will unfold in strict radial symmetry.",
  },
  {
    n: "04",
    title: "Repetition as prayer",
    body: "Hours of steady, breathing repetition — acrylics, fineliners, coloured pencils — each mark a small act of attention.",
  },
  {
    n: "05",
    title: "Sealing the circle",
    body: "A final varnish protects the work. Closed circles rest in completion; open circles keep growing beyond their edge.",
  },
];

export function ProcessSection() {
  return (
    <section className="bg-background py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <p className="kicker">The process</p>
        <TextReveal
          as="h2"
          className="font-display mt-4 max-w-xl text-4xl leading-tight text-ink sm:text-5xl"
        >
          How a mandala is born
        </TextReveal>

        <FadeUp stagger className="mt-16 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step) => (
            <div key={step.n} className="relative">
              <span className="font-display text-5xl text-accent/40">{step.n}</span>
              <div className="hairline-gold mt-4 mb-5 w-14" />
              <h3 className="font-display text-xl text-ink">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </div>
          ))}
        </FadeUp>
      </div>
    </section>
  );
}
