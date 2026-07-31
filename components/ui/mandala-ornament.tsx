import type { CSSProperties } from "react";

/**
 * Trig results differ in their last bits across JS engines (Bun/JSC on the
 * server vs V8 in the browser), which causes hydration attribute mismatches.
 * Two decimals is far below visual precision in a 400-unit viewBox.
 */
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Deterministic PRNG so server and client render the same mandala. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface MandalaOrnamentProps {
  seed?: number;
  className?: string;
  style?: CSSProperties;
  /** Stroke/fill colors; default to theme accent + primary */
  strokeColor?: string;
  dotColor?: string;
  /** Number of concentric rings */
  rings?: number;
}

/**
 * Generative sacred-geometry mandala rendered as pure SVG.
 * Server-renderable, resolution independent, and different for every seed.
 * Sized by its container (width/height 100%).
 */
export function MandalaOrnament({
  seed = 7,
  className,
  style,
  strokeColor = "var(--th-accent)",
  dotColor = "var(--th-primary)",
  rings = 6,
}: MandalaOrnamentProps) {
  const rand = mulberry32(seed);
  const size = 400;
  const c = size / 2;
  const maxR = size / 2 - 8;
  const elements: React.ReactNode[] = [];

  // Center point — the bindu
  elements.push(<circle key="bindu" cx={c} cy={c} r={3.2} fill={strokeColor} />);
  elements.push(
    <circle key="bindu-ring" cx={c} cy={c} r={9} fill="none" stroke={strokeColor} strokeWidth={0.8} />,
  );

  for (let ring = 0; ring < rings; ring++) {
    const r = 22 + ((maxR - 22) * (ring + 1)) / rings;
    const kind = Math.floor(rand() * 4);
    const count = [8, 12, 16, 24, 32][Math.floor(rand() * 5)];
    const key = `ring-${ring}`;

    if (kind === 0) {
      // Ring of dots — a nod to the artist's dot mandalas
      const dotR = r2(1.4 + rand() * 2.2);
      const dots = Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        return (
          <circle
            key={i}
            cx={r2(c + Math.cos(a) * r)}
            cy={r2(c + Math.sin(a) * r)}
            r={dotR}
            fill={i % 2 === 0 ? strokeColor : dotColor}
            opacity={0.85}
          />
        );
      });
      elements.push(<g key={key}>{dots}</g>);
    } else if (kind === 1) {
      // Petal ring — vesica-shaped petals
      const petalLen = r2(12 + rand() * 16);
      const petalW = r2(petalLen * (0.34 + rand() * 0.2));
      const petals = Array.from({ length: count }, (_, i) => {
        const a = r2((i / count) * 360);
        return (
          <path
            key={i}
            d={`M 0 ${r2(-r)} C ${petalW} ${r2(-r - petalLen * 0.45)}, ${petalW} ${r2(-r - petalLen)}, 0 ${r2(-r - petalLen)} C ${-petalW} ${r2(-r - petalLen)}, ${-petalW} ${r2(-r - petalLen * 0.45)}, 0 ${r2(-r)} Z`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={0.9}
            transform={`rotate(${a} ${c} ${c}) translate(${c} ${c})`}
            opacity={0.8}
          />
        );
      });
      elements.push(<g key={key}>{petals}</g>);
    } else if (kind === 2) {
      // Plain / dashed circle
      const dashed = rand() > 0.5;
      elements.push(
        <circle
          key={key}
          cx={c}
          cy={c}
          r={r2(r)}
          fill="none"
          stroke={dotColor}
          strokeWidth={rand() > 0.7 ? 1.4 : 0.7}
          strokeDasharray={dashed ? `${r2(2 + rand() * 4)} ${r2(4 + rand() * 6)}` : undefined}
          opacity={0.65}
        />,
      );
    } else {
      // Radial tick marks
      const len = 5 + rand() * 9;
      const ticks = Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const x1 = r2(c + Math.cos(a) * r);
        const y1 = r2(c + Math.sin(a) * r);
        const x2 = r2(c + Math.cos(a) * (r + len));
        const y2 = r2(c + Math.sin(a) * (r + len));
        return (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={strokeColor} strokeWidth={0.8} opacity={0.7} />
        );
      });
      elements.push(<g key={key}>{ticks}</g>);
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className={className}
      style={style}
      aria-hidden
      focusable="false"
    >
      {elements}
    </svg>
  );
}
