"use client";

import { MandalaOrnament } from "@/components/ui/mandala-ornament";
import { FadeUp } from "@/components/motion/reveal";
import type { Testimonial } from "@/lib/data/types";

function RatingDots({ rating }: { rating: number }) {
  return (
    <span className="mt-3 flex items-center gap-1 text-accent" aria-label={`${rating} out of 5`}>
      {Array.from({ length: rating }, (_, i) => (
        <span key={i} aria-hidden className="text-xs">
          ★
        </span>
      ))}
    </span>
  );
}

/** Elegant masonry wall of collector quotes, with a graceful empty state. */
export function TestimonialsWall({ testimonials }: { testimonials: Testimonial[] }) {
  if (testimonials.length === 0) {
    return (
      <section className="bg-background py-20 sm:py-28">
        <div className="mx-auto flex max-w-lg flex-col items-center px-5 text-center sm:px-8">
          <div className="ornament size-14 opacity-70">
            <MandalaOrnament seed={19} rings={3} className="size-full" />
          </div>
          <p className="font-display-italic mt-8 text-2xl text-ink-muted">
            The first voices are on their way.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-background pb-28 sm:pb-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <FadeUp stagger className="columns-1 gap-5 sm:columns-2 lg:columns-3">
          {testimonials.map((testimonial) => (
            <blockquote
              key={testimonial.id}
              className="mb-5 break-inside-avoid rounded-md border border-border bg-surface p-7 sm:p-8"
            >
              <p className="font-display-italic text-lg leading-relaxed text-ink sm:text-xl">
                &ldquo;{testimonial.quote}&rdquo;
              </p>
              <footer className="mt-6">
                <p className="kicker">
                  {testimonial.author}
                  {testimonial.location ? ` · ${testimonial.location}` : ""}
                </p>
                {testimonial.rating != null && testimonial.rating > 0 && (
                  <RatingDots rating={testimonial.rating} />
                )}
              </footer>
            </blockquote>
          ))}
        </FadeUp>
      </div>
    </section>
  );
}
