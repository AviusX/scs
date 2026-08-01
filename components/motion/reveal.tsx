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
          // SplitText clips each line mask to its padding box, which cuts the
          // descenders off Fraunces' y/g/p at rest. Grow the clip box and pull
          // the extra height back out of the layout.
          for (const mask of self.masks) {
            const style = (mask as HTMLElement).style;
            style.paddingBottom = "0.24em";
            style.marginBottom = "-0.24em";
            style.paddingTop = "0.12em";
            style.marginTop = "-0.12em";
          }

          const targets = mode === "lines" ? self.lines : self.chars;
          // fromTo, not from: `from` reads the element's current state as the
          // end value, so a re-run that starts on an already-hidden element
          // would animate 0 -> 0 and strand it invisible.
          return gsap.fromTo(
            targets,
            {
              // 130 rather than 110: the line has to clear the enlarged clip
              // box above before it rises, or its ascenders peek out early.
              yPercent: mode === "lines" ? 130 : 60,
              autoAlpha: mode === "lines" ? undefined : 0,
              rotate: mode === "lines" ? 2 : 0,
              transformOrigin: "0% 100%",
            },
            {
            yPercent: 0,
            autoAlpha: mode === "lines" ? undefined : 1,
            rotate: 0,
            transformOrigin: "0% 100%",
            duration: mode === "lines" ? 0.85 : 0.55,
            stagger: mode === "lines" ? 0.07 : 0.012,
            ease: "power4.out",
            delay,
            scrollTrigger: immediate
              ? undefined
              : {
                  trigger: el,
                  // Slightly ahead of the fold so copy is already in motion by
                  // the time it is comfortably readable.
                  start: "top 92%",
                  // Not `once`: a jump that clears the whole range in a single
                  // update (anchor link, restored scroll position) kills a
                  // `once` trigger before it ever plays, stranding the text at
                  // opacity 0. Play-and-stay survives that.
                  toggleActions: "play none none none",
                },
            },
          );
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
      // fromTo, not from: `from` captures whatever the element currently looks
      // like as its end state, so a re-run over an already-faded element locks
      // it at opacity 0 forever.
      gsap.fromTo(
        targets,
        { y: distance, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.75,
          stagger: stagger ? 0.08 : 0,
          ease: "power3.out",
          delay,
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            toggleActions: "play none none none",
          },
        },
      );
    },
    { scope: ref, dependencies: [delay, stagger, distance] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
