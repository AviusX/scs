"use client";

import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP, prefersReducedMotion } from "@/lib/motion/gsap";

/**
 * Scrollytelling anatomy of a mandala: a sticky SVG draws itself in four
 * stages — bindu, the circle, petals and rings, the living whole — while the
 * narrative steps scroll past it.
 */

const STEPS = [
  {
    title: "The bindu",
    kicker: "Stage one",
    body: "Every mandala begins with a single point — the bindu. In tantric thought it is the seed of the universe, the moment before creation. Ruby sits with this point in silence before the first drop of paint touches the surface. Intention gathers here.",
  },
  {
    title: "The circle",
    kicker: "Stage two",
    body: "From the point, a circle. Mandala is Sanskrit for “circle”, but the word carries more than geometry: wholeness, continuity, the bond between self and cosmos. A closed circle speaks of completion and the peace of moksha; an open circle evokes potential and growth.",
  },
  {
    title: "Petals and rings",
    kicker: "Stage three",
    body: "Symmetry unfolds ring by ring — lotus petals, dots, and ornament repeating around the centre. The steady flow of repetition mirrors the movement of thought and breath. Patience becomes devotion; repetition becomes clarity.",
  },
  {
    title: "The living whole",
    kicker: "Stage four",
    body: "Complete, the mandala begins to move — not on the surface, but in the viewer. Geometry reveals the balance of the self, and creation becomes an act of devotion. Every hue carries an energy of purpose; every line holds meaning.",
  },
];

// Rounded to two decimals: raw trig differs in its last bits between server
// and client JS engines, causing hydration attribute mismatches.
const r2 = (n: number) => Math.round(n * 100) / 100;

function AnatomySvg() {
  const c = 200;

  const petals = (r: number, count: number, len: number, w: number, key: string) =>
    Array.from({ length: count }, (_, i) => (
      <path
        key={`${key}-${i}`}
        d={`M 0 ${-r} C ${w} ${-r - len * 0.45}, ${w} ${-r - len}, 0 ${-r - len} C ${-w} ${-r - len}, ${-w} ${-r - len * 0.45}, 0 ${-r} Z`}
        fill="none"
        stroke="var(--th-accent)"
        strokeWidth={1.1}
        transform={`rotate(${(i / count) * 360} ${c} ${c}) translate(${c} ${c})`}
      />
    ));

  const dots = (r: number, count: number, dotR: number, key: string, color = "var(--th-primary)") =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      return (
        <circle
          key={`${key}-${i}`}
          cx={r2(c + Math.cos(a) * r)}
          cy={r2(c + Math.sin(a) * r)}
          r={dotR}
          fill={i % 2 === 0 ? "var(--th-accent)" : color}
        />
      );
    });

  return (
    <svg viewBox="0 0 400 400" className="size-full" aria-hidden>
      {/* Stage 1 — bindu */}
      <g data-stage="1">
        <circle cx={c} cy={c} r={4} fill="var(--th-accent)" />
        <circle
          data-draw
          cx={c}
          cy={c}
          r={12}
          fill="none"
          stroke="var(--th-accent)"
          strokeWidth={1}
        />
      </g>

      {/* Stage 2 — the circle */}
      <g data-stage="2">
        <circle
          data-draw
          cx={c}
          cy={c}
          r={182}
          fill="none"
          stroke="var(--th-primary)"
          strokeWidth={1.4}
        />
        <circle
          data-draw
          cx={c}
          cy={c}
          r={172}
          fill="none"
          stroke="var(--th-accent)"
          strokeWidth={0.8}
          strokeDasharray="3 7"
        />
      </g>

      {/* Stage 3 — petals and rings */}
      <g data-stage="3">
        <g data-sub>{petals(30, 8, 34, 13, "p1")}</g>
        <g data-sub>{dots(78, 24, 2.6, "d1")}</g>
        <g data-sub>{petals(88, 16, 38, 11, "p2")}</g>
        <g data-sub>{dots(138, 40, 2.2, "d2", "var(--th-rose)")}</g>
      </g>

      {/* Stage 4 — the living whole */}
      <g data-stage="4">
        <g data-sub>{petals(140, 24, 30, 8, "p3")}</g>
        <g data-sub>{dots(158, 56, 1.8, "d3", "var(--th-teal)")}</g>
        <g data-sub>
          {Array.from({ length: 48 }, (_, i) => {
            const a = (i / 48) * Math.PI * 2;
            return (
              <line
                key={`t-${i}`}
                x1={r2(c + Math.cos(a) * 182)}
                y1={r2(c + Math.sin(a) * 182)}
                x2={r2(c + Math.cos(a) * 188)}
                y2={r2(c + Math.sin(a) * 188)}
                stroke="var(--th-accent)"
                strokeWidth={0.9}
              />
            );
          })}
        </g>
      </g>
    </svg>
  );
}

export function MandalaAnatomy() {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const svgWrap = root.querySelector<HTMLElement>("[data-anatomy-svg]");
      if (!svgWrap) return;

      const stages = [1, 2, 3, 4].map((n) =>
        svgWrap.querySelector<SVGGElement>(`[data-stage="${n}"]`),
      );

      if (prefersReducedMotion()) return; // CSS default shows everything

      // Prepare: hide all stages; set up line-drawing on data-draw circles
      stages.forEach((g) => g && gsap.set(g, { autoAlpha: 0 }));
      svgWrap.querySelectorAll<SVGCircleElement>("[data-draw]").forEach((el) => {
        const len = 2 * Math.PI * Number(el.getAttribute("r"));
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
      });

      const showStage = (n: number) => {
        const g = stages[n - 1];
        if (!g) return;
        gsap.to(g, { autoAlpha: 1, duration: 0.5, overwrite: "auto" });
        g.querySelectorAll<SVGCircleElement>("[data-draw]").forEach((el) => {
          gsap.to(el, { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", overwrite: "auto" });
        });
        const subs = g.querySelectorAll("[data-sub]");
        if (subs.length) {
          gsap.fromTo(
            subs,
            { autoAlpha: 0, scale: 0.92, transformOrigin: "200px 200px" },
            {
              autoAlpha: 1,
              scale: 1,
              duration: 0.9,
              stagger: 0.22,
              ease: "power3.out",
              overwrite: "auto",
            },
          );
        }
      };

      const hideStage = (n: number) => {
        const g = stages[n - 1];
        if (!g) return;
        gsap.to(g, { autoAlpha: 0, duration: 0.4, overwrite: "auto" });
        g.querySelectorAll<SVGCircleElement>("[data-draw]").forEach((el) => {
          const len = 2 * Math.PI * Number(el.getAttribute("r"));
          gsap.to(el, { strokeDashoffset: len, duration: 0.5, overwrite: "auto" });
        });
      };

      root.querySelectorAll<HTMLElement>("[data-step]").forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: "top 62%",
          end: "bottom 38%",
          onEnter: () => showStage(i + 1),
          onLeaveBack: () => hideStage(i + 1),
        });
      });

      // Gentle perpetual rotation once stage 4 is reached
      const spin = gsap.to(svgWrap, {
        rotation: 360,
        duration: 160,
        repeat: -1,
        ease: "none",
        paused: true,
      });
      ScrollTrigger.create({
        trigger: root.querySelector<HTMLElement>('[data-step="3"]'),
        start: "top 62%",
        onEnter: () => spin.play(),
        onLeaveBack: () => spin.pause(),
      });

      // Step text emphasis
      root.querySelectorAll<HTMLElement>("[data-step]").forEach((step) => {
        gsap.fromTo(
          step,
          { autoAlpha: 0.25 },
          {
            autoAlpha: 1,
            duration: 0.5,
            scrollTrigger: {
              trigger: step,
              start: "top 70%",
              end: "bottom 30%",
              toggleActions: "play reverse play reverse",
            },
          },
        );
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="grid gap-10 md:grid-cols-2 md:gap-16">
        {/* Sticky mandala */}
        <div className="relative hidden md:block">
          <div className="sticky top-0 flex h-svh items-center">
            <div data-anatomy-svg className="aspect-square w-full max-w-xl">
              <AnatomySvg />
            </div>
          </div>
        </div>

        {/* Mobile: static complete mandala */}
        <div className="md:hidden">
          <div className="ornament mx-auto aspect-square w-3/4 max-w-xs">
            <AnatomySvg />
          </div>
        </div>

        {/* Steps */}
        <div className="flex flex-col md:py-[32vh]">
          {STEPS.map((step, i) => (
            <div
              key={step.title}
              data-step={i}
              className="flex min-h-[55vh] flex-col justify-center py-16 md:min-h-[72vh]"
            >
              <p className="kicker">{step.kicker}</p>
              <h3 className="font-display mt-3 text-3xl text-ink sm:text-4xl">{step.title}</h3>
              <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
