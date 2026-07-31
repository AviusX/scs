"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { Testimonial } from "@/lib/data/types";
import { TransitionLink } from "@/components/motion/page-transition";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";

/** Rotating single-quote spotlight with a soft crossfade. */
export function TestimonialStrip({ testimonials }: { testimonials: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  const quoteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (testimonials.length < 2) return;
    const id = setInterval(() => {
      const el = quoteRef.current;
      const next = () => setIndex((i) => (i + 1) % testimonials.length);
      if (!el || prefersReducedMotion()) {
        next();
        return;
      }
      gsap.to(el, {
        autoAlpha: 0,
        y: -14,
        duration: 0.45,
        ease: "power2.in",
        onComplete: () => {
          next();
          gsap.fromTo(
            el,
            { autoAlpha: 0, y: 16 },
            { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" },
          );
        },
      });
    }, 6500);
    return () => clearInterval(id);
  }, [testimonials.length]);

  if (testimonials.length === 0) return null;
  const current = testimonials[index];

  return (
    <section className="relative overflow-hidden bg-primary py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.1]">
        <div className="size-[60rem] animate-slow-spin-reverse">
          <MandalaOrnament
            seed={17}
            rings={7}
            strokeColor="var(--th-accent)"
            dotColor="var(--th-on-primary)"
            className="size-full"
          />
        </div>
      </div>

      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-5 text-center sm:px-8">
        <p className="kicker text-accent!">Voices of collectors</p>
        <div ref={quoteRef} className="mt-8 min-h-44 sm:min-h-36">
          <blockquote className="font-display-italic text-2xl leading-relaxed text-on-primary sm:text-3xl">
            “{current.quote}”
          </blockquote>
          <p className="mt-6 text-sm tracking-[0.2em] text-on-primary/70 uppercase">
            {current.author}
            {current.location ? ` · ${current.location}` : ""}
          </p>
        </div>

        <TransitionLink
          href="/testimonials"
          className="mt-10 rounded-full border border-on-primary/30 bg-on-primary/10 px-7 py-3 text-sm text-on-primary backdrop-blur-sm transition-colors duration-300 hover:border-on-primary/50 hover:bg-on-primary/20"
        >
          Read all testimonials
        </TransitionLink>
      </div>
    </section>
  );
}
