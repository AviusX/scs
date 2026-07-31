"use client";

import { useRef } from "react";
import { gsap, SplitText, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";

type Tag = "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div" | "blockquote";

interface TextRevealProps {
  children: React.ReactNode;
  as?: Tag;
  className?: string;
  /** 'lines' (masked line rise) or 'chars' (character cascade) */
  mode?: "lines" | "chars";
  delay?: number;
  /** Play immediately instead of waiting for scroll into view */
  immediate?: boolean;
}

/** Serif-worthy text reveal: masked lines rising, or a soft character cascade. */
export function TextReveal({
  children,
  as: Comp = "div",
  className,
  mode = "lines",
  delay = 0,
  immediate = false,
}: TextRevealProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion()) return;

      const split = SplitText.create(el, {
        type: mode === "lines" ? "lines" : "chars,words",
        mask: mode === "lines" ? "lines" : undefined,
        autoSplit: true,
        // Text stays contiguous inside the line wrappers, so screen readers
        // read it naturally; the default aria-label lands on generic spans/divs
        // where ARIA prohibits it.
        aria: "none",
        onSplit(self) {
          const targets = mode === "lines" ? self.lines : self.chars;
          return gsap.from(targets, {
            yPercent: mode === "lines" ? 110 : 60,
            autoAlpha: mode === "lines" ? undefined : 0,
            rotate: mode === "lines" ? 2 : 0,
            transformOrigin: "0% 100%",
            duration: mode === "lines" ? 1.1 : 0.7,
            stagger: mode === "lines" ? 0.09 : 0.016,
            ease: "power4.out",
            delay,
            scrollTrigger: immediate
              ? undefined
              : { trigger: el, start: "top 88%", once: true },
          });
        },
      });
      return () => split.revert();
    },
    { scope: ref, dependencies: [mode, delay, immediate] },
  );

  return (
    // @ts-expect-error polymorphic ref
    <Comp ref={ref} className={className}>
      {children}
    </Comp>
  );
}

interface FadeUpProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Stagger direct children instead of animating the wrapper as one block */
  stagger?: boolean;
  distance?: number;
}

/** Soft fade-and-rise on scroll into view. */
export function FadeUp({
  children,
  className,
  delay = 0,
  stagger = false,
  distance = 36,
}: FadeUpProps) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion()) return;

      const targets = stagger ? Array.from(el.children) : el;
      gsap.from(targets, {
        y: distance,
        autoAlpha: 0,
        duration: 1.05,
        stagger: stagger ? 0.12 : 0,
        ease: "power3.out",
        delay,
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    },
    { scope: ref, dependencies: [delay, stagger, distance] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
