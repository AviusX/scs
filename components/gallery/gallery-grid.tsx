"use client";

import { useRef } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";
import type { ArtworkListItem } from "@/lib/data/types";
import { ArtworkCard } from "@/components/artwork/artwork-card";
import { MandalaOrnament } from "@/components/ui/mandala-ornament";

export function GalleryGrid({ works }: { works: ArtworkListItem[] }) {
  const gridRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const grid = gridRef.current;
      if (!grid || works.length === 0) return;
      gsap.fromTo(
        grid.children,
        { y: 44, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.9,
          stagger: { each: 0.07, grid: "auto" },
          ease: "power3.out",
          clearProps: "transform",
        },
      );
    },
    { scope: gridRef, dependencies: [works.map((w) => w.id).join(",")] },
  );

  if (works.length === 0) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <div className="ornament size-32 opacity-40">
          <MandalaOrnament seed={97} rings={4} className="size-full" />
        </div>
        <p className="font-display mt-8 text-2xl text-ink">The circle is empty — for now</p>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
          No mandalas match this search. Try different words, or clear the
          filters to see the whole collection.
        </p>
      </div>
    );
  }

  return (
    <div ref={gridRef} className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {works.map((work, i) => (
        <ArtworkCard key={work.id} artwork={work} priority={i < 3} />
      ))}
    </div>
  );
}
