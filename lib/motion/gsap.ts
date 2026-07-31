"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

gsap.defaults({ ease: "power3.out", duration: 1 });

if (process.env.NODE_ENV === "development" && typeof window !== "undefined") {
  // Expose for scripts/audit.mjs and manual DevTools debugging.
  (window as unknown as Record<string, unknown>).__ScrollTrigger = ScrollTrigger;
}

export { gsap, ScrollTrigger, SplitText, useGSAP };

/** True when the user prefers reduced motion (safe on server: returns false). */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
