"use client";

import { ReactLenis, useLenis } from "lenis/react";
import { useEffect, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion/gsap";

function LenisGsapBridge() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    if (process.env.NODE_ENV === "development") {
      (window as unknown as Record<string, unknown>).__lenis = lenis;
    }
    lenis.on("scroll", ScrollTrigger.update);
    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    // Page height changes after load — streamed Suspense content, fonts,
    // images, pin-spacers, route changes. Watching the body keeps Lenis's
    // scroll limit and every ScrollTrigger position in sync with reality;
    // otherwise wheel scrolling dead-ends at a stale limit.
    let raf = 0;
    let lastHeight = document.body.scrollHeight;
    const ro = new ResizeObserver(() => {
      const height = document.body.scrollHeight;
      if (Math.abs(height - lastHeight) < 2) return;
      lastHeight = height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        lenis.resize();
        ScrollTrigger.refresh();
      });
    });
    ro.observe(document.body);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      gsap.ticker.remove(update);
      lenis.off("scroll", ScrollTrigger.update);
    };
  }, [lenis]);

  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (reduced) return <>{children}</>;

  return (
    <ReactLenis
      root
      options={{
        autoRaf: false,
        // Tuned to stay smooth without trailing the wheel: at lerp 0.105 the
        // page visibly kept moving after input stopped, which reads as lag.
        lerp: 0.16,
        duration: 0.9,
        smoothWheel: true,
        wheelMultiplier: 1.15,
        touchMultiplier: 1.6,
        anchors: true,
      }}
    >
      <LenisGsapBridge />
      {children}
    </ReactLenis>
  );
}
