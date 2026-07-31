"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap, prefersReducedMotion } from "@/lib/motion/gsap";
import type { ArtworkImageRef } from "@/lib/data/types";
import { resolveImageUrl } from "@/lib/images/resolve";

interface ArtworkGalleryProps {
  images: ArtworkImageRef[];
  title: string;
}

/** Crossfading main image + thumbnail rail + a fullscreen lightbox. */
export function ArtworkGallery({ images, title }: ArtworkGalleryProps) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const mainRef = useRef<HTMLDivElement>(null);

  const urls = images
    .map((img) => ({ url: resolveImageUrl(img), alt: img.alt || title }))
    .filter((i): i is { url: string; alt: string } => Boolean(i.url));

  const goTo = useCallback(
    (next: number) => {
      if (next === index) return;
      const el = mainRef.current;
      if (!el || prefersReducedMotion()) {
        setIndex(next);
        return;
      }
      gsap.to(el, {
        autoAlpha: 0,
        scale: 0.985,
        duration: 0.28,
        ease: "power2.in",
        onComplete: () => {
          setIndex(next);
          gsap.fromTo(
            el,
            { autoAlpha: 0, scale: 1.015 },
            { autoAlpha: 1, scale: 1, duration: 0.45, ease: "power2.out" },
          );
        },
      });
    },
    [index],
  );

  // Lightbox keyboard controls
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(false);
      if (e.key === "ArrowRight") goTo((index + 1) % urls.length);
      if (e.key === "ArrowLeft") goTo((index - 1 + urls.length) % urls.length);
    };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [lightbox, index, urls.length, goTo]);

  if (urls.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-md bg-background-deep">
        <span className="font-display text-xl text-ink-faint italic">{title}</span>
      </div>
    );
  }

  const current = urls[Math.min(index, urls.length - 1)];

  return (
    <div>
      <button
        type="button"
        onClick={() => setLightbox(true)}
        data-cursor-label="Zoom"
        aria-label="View image full screen"
        className="group relative block w-full overflow-hidden rounded-md bg-background-deep"
      >
        <div ref={mainRef} className="relative aspect-square">
          <Image
            src={current.url}
            alt={current.alt}
            fill
            priority
            sizes="(max-width: 1024px) 92vw, 55vw"
            className="object-cover transition-transform duration-1000 ease-[var(--ease-bloom)] group-hover:scale-[1.03]"
          />
        </div>
        <span className="pointer-events-none absolute inset-4 rounded-sm border border-accent/0 transition-all duration-500 group-hover:border-accent/50" />
      </button>

      {urls.length > 1 && (
        <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
          {urls.map((img, i) => (
            <button
              key={img.url}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`View image ${i + 1}`}
              aria-current={i === index}
              className={`relative size-20 shrink-0 overflow-hidden rounded-sm transition-all duration-300 ${
                i === index
                  ? "ring-2 ring-accent ring-offset-2 ring-offset-background"
                  : "opacity-60 hover:opacity-100"
              }`}
            >
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} — full screen view`}
          className="fixed inset-0 z-[8000] flex items-center justify-center bg-primary/97 backdrop-blur-sm"
          onClick={() => setLightbox(false)}
        >
          <div
            className="relative size-full max-h-[88svh] max-w-[92vw]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={current.url}
              alt={current.alt}
              fill
              sizes="92vw"
              quality={85}
              className="object-contain"
            />
          </div>

          {urls.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo((index - 1 + urls.length) % urls.length);
                }}
                className="absolute top-1/2 left-4 flex size-12 -translate-y-1/2 items-center justify-center rounded-full border border-on-primary/30 text-on-primary transition-colors hover:border-accent hover:text-accent"
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  goTo((index + 1) % urls.length);
                }}
                className="absolute top-1/2 right-4 flex size-12 -translate-y-1/2 items-center justify-center rounded-full border border-on-primary/30 text-on-primary transition-colors hover:border-accent hover:text-accent"
              >
                →
              </button>
            </>
          )}

          <button
            type="button"
            aria-label="Close full screen view"
            onClick={() => setLightbox(false)}
            className="absolute top-6 right-6 flex size-11 items-center justify-center rounded-full border border-on-primary/30 text-on-primary transition-colors hover:border-accent hover:text-accent"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
