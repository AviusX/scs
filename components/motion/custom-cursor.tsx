"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { gsap } from "@/lib/motion/gsap";

const POINTER_QUERY = "(pointer: fine)";
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToMedia(onChange: () => void) {
  const fine = window.matchMedia(POINTER_QUERY);
  const reduced = window.matchMedia(MOTION_QUERY);
  fine.addEventListener("change", onChange);
  reduced.addEventListener("change", onChange);
  return () => {
    fine.removeEventListener("change", onChange);
    reduced.removeEventListener("change", onChange);
  };
}

/**
 * Custom cursor: a small gold dot with a trailing dashed ring that rotates
 * slowly (a tiny mandala). Over labelled targets ([data-cursor-label]) a
 * crisp indigo medallion pops in with the label set in the display italic,
 * ringed by the dashed orbit. Fine pointers only.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const dashRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const enabled = useSyncExternalStore(
    subscribeToMedia,
    () =>
      window.matchMedia(POINTER_QUERY).matches &&
      !window.matchMedia(MOTION_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    if (!enabled) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    const dash = dashRef.current;
    const badge = badgeRef.current;
    const label = labelRef.current;
    if (!dot || !ring || !dash || !badge || !label) return;

    document.documentElement.classList.add("custom-cursor-active");
    gsap.set(badge, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power2.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power2.out" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.26, ease: "power3.out" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.26, ease: "power3.out" });

    let visible = false;

    const onMove = (e: MouseEvent) => {
      if (!visible) {
        visible = true;
        gsap.to([dot, ring], { autoAlpha: 1, duration: 0.3 });
      }
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    const onOver = (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest(
        "a, button, [role='button'], [data-cursor]",
      );
      const text = target?.getAttribute("data-cursor-label") ?? "";
      if (text) label.textContent = text; // keep last label during exit fade

      if (target && text) {
        // Labelled target: dashed orbit widens, medallion pops in crisp
        // (never scaled up from small text, so it stays sharp).
        gsap.to(dash, { scale: 3.1, opacity: 0.9, duration: 0.3, ease: "back.out(1.4)" });
        gsap.to(badge, { scale: 1, autoAlpha: 1, duration: 0.28, ease: "back.out(1.7)" });
        gsap.to(dot, { scale: 0, duration: 0.18 });
      } else if (target) {
        gsap.to(dash, { scale: 1.8, opacity: 1, duration: 0.24, ease: "back.out(1.6)" });
        gsap.to(badge, { scale: 0.4, autoAlpha: 0, duration: 0.18, ease: "power2.in" });
        gsap.to(dot, { scale: 0.5, duration: 0.2 });
      } else {
        gsap.to(dash, { scale: 1, opacity: 1, duration: 0.24 });
        gsap.to(badge, { scale: 0.4, autoAlpha: 0, duration: 0.18, ease: "power2.in" });
        gsap.to(dot, { scale: 1, duration: 0.2 });
      }
    };

    const onLeave = () => {
      visible = false;
      gsap.to([dot, ring], { autoAlpha: 0, duration: 0.3 });
    };

    const spin = gsap.to(dash, { rotation: 360, duration: 14, repeat: -1, ease: "none" });

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    return () => {
      document.documentElement.classList.remove("custom-cursor-active");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      spin.kill();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[9999]">
      <div
        ref={dotRef}
        className="invisible absolute -top-[3px] -left-[3px] size-1.5 rounded-full bg-accent opacity-0"
      />
      <div
        ref={ringRef}
        className="invisible absolute -top-4 -left-4 flex size-8 items-center justify-center opacity-0"
      >
        <div ref={dashRef} className="absolute inset-0 rounded-full border border-dashed border-accent" />
        <div
          ref={badgeRef}
          className="absolute top-1/2 left-1/2 flex size-[4.5rem] items-center justify-center rounded-full border border-accent/60 bg-primary/95 shadow-[0_10px_30px_-10px_rgba(30,27,46,0.55)]"
        >
          <span
            ref={labelRef}
            className="font-display-italic text-[0.78rem] tracking-wide text-on-primary"
          />
        </div>
      </div>
    </div>
  );
}
