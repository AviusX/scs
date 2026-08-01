"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import type { ArtworkListItem } from "@/lib/data/types";
import { ArtworkCard } from "@/components/artwork/artwork-card";
import { TextReveal } from "@/components/motion/reveal";
import { TransitionLink } from "@/components/motion/page-transition";

/**
 * Pinned horizontal gallery: the section holds while the featured originals
 * glide past, each drifting at a slightly different rate (parallax within
 * the row). Falls back to native horizontal scroll on touch/small screens.
 */
export function FeaturedWorks({ works }: { works: ArtworkListItem[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const section = sectionRef.current;
      const track = trackRef.current;
      if (!section || !track || works.length === 0) return;

      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const distance = () => track.scrollWidth - window.innerWidth;

        // One scrubbed timeline drives both the track and the per-card
        // parallax. Separate ScrollTriggers per card meant N+1 progress
        // calculations on every scroll frame for motion that shares an
        // identical start and end.
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            // <main> is a flex container, where GSAP defaults pinSpacing to
            // false — without explicit spacing the next section scrolls up
            // over the pinned gallery.
            pinSpacing: true,
            scrub: 0.5,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            // Pinning this section pushes everything below it down by the pin
            // distance. Refreshing it first means the reveal triggers in later
            // sections measure against the spaced-out layout, not the raw one.
            refreshPriority: 1,
          },
        });

        tl.to(track, { x: () => -distance() }, 0);

        // Inner parallax: images drift against the track direction
        const cards = track.querySelectorAll("[data-featured-card]");
        cards.forEach((card, i) => {
          tl.fromTo(
            card,
            { y: i % 2 === 0 ? 0 : 34 },
            { y: i % 2 === 0 ? 34 : 0 },
            0,
          );
        });

        return () => {
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [works.length] },
  );

  if (works.length === 0) return null;

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-background py-20 md:h-svh md:py-0">
      <div className="flex h-full flex-col justify-center">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <p className="kicker">The collection</p>
          <TextReveal
            as="h2"
            className="font-display mt-4 max-w-2xl text-4xl leading-tight text-ink sm:text-5xl"
          >
            Originals, painted once and only once
          </TextReveal>
        </div>

        <div className="mt-12 overflow-x-auto pb-4 md:mt-16 md:overflow-visible md:pb-0">
          <div
            ref={trackRef}
            className="flex w-max items-start gap-6 px-5 sm:px-8 md:gap-10 md:pr-[38vw]"
          >
            {works.map((work) => (
              <div
                key={work.id}
                data-featured-card
                className="w-[74vw] shrink-0 sm:w-[46vw] md:w-[30vw] lg:w-[26vw]"
              >
                {/* No priority: the hero is a full viewport tall, so nothing
                    in this gallery is ever above the fold. Fetching these
                    eagerly put ~600KB of artwork in front of the hero's own
                    paint. */}
                <ArtworkCard
                  artwork={work}
                  sizes="(max-width: 640px) 74vw, (max-width: 1024px) 46vw, 28vw"
                />
              </div>
            ))}

            <div className="flex w-[70vw] shrink-0 items-center justify-center self-stretch sm:w-[40vw] md:w-[24vw]">
              <TransitionLink
                href="/gallery"
                data-cursor-label="All"
                className="group flex flex-col items-center gap-4 text-center"
              >
                <span className="flex size-28 items-center justify-center rounded-full border border-border-strong transition-all duration-500 group-hover:scale-105 group-hover:border-accent">
                  <span className="font-display text-base text-ink transition-colors group-hover:text-accent-deep">
                    View all
                  </span>
                </span>
                <span className="text-[0.65rem] tracking-[0.28em] text-ink-faint uppercase">
                  Enter the gallery
                </span>
              </TransitionLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
