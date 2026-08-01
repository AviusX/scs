/**
 * Brand mandala drawings as plain SVG strings.
 *
 * These are deliberate compositions rather than the generative
 * `MandalaOrnament` component: an identity mark has to be the same drawing
 * every time and stay legible down to 16px. Consumed only by
 * scripts/generate-brand-assets.mjs, whose output is committed.
 */

const r2 = (n) => Math.round(n * 100) / 100;

function dotRing(c, radius, count, fill, dotRadius, opacity = 1) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    out += `<circle cx="${r2(c + Math.cos(a) * radius)}" cy="${r2(c + Math.sin(a) * radius)}" r="${dotRadius}" fill="${fill}" opacity="${opacity}"/>`;
  }
  return out;
}

function tickRing(c, radius, count, length, stroke, width, opacity = 1) {
  let out = "";
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    out += `<line x1="${r2(c + cos * radius)}" y1="${r2(c + sin * radius)}" x2="${r2(c + cos * (radius + length))}" y2="${r2(c + sin * (radius + length))}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
  }
  return out;
}

function petalRing(c, radius, count, length, stroke, width, opacity = 1) {
  const w = length * 0.42;
  let out = "";
  for (let i = 0; i < count; i++) {
    const angle = r2((i / count) * 360);
    const d =
      `M 0 ${r2(-radius)} C ${r2(w)} ${r2(-radius - length * 0.45)}, ${r2(w)} ${r2(-radius - length)}, 0 ${r2(-radius - length)}` +
      ` C ${r2(-w)} ${r2(-radius - length)}, ${r2(-w)} ${r2(-radius - length * 0.45)}, 0 ${r2(-radius)} Z`;
    out += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}" transform="rotate(${angle} ${c} ${c}) translate(${c} ${c})"/>`;
  }
  return out;
}

/** The full ornamental mandala used as artwork in the share card. */
export function ornamentMandalaSvg(accent = "#b08a34", primary = "#2b2350") {
  const c = 300;
  const body = [
    `<circle cx="${c}" cy="${c}" r="7" fill="${accent}"/>`,
    `<circle cx="${c}" cy="${c}" r="20" fill="none" stroke="${accent}" stroke-width="2"/>`,
    dotRing(c, 44, 12, accent, 4),
    petalRing(c, 66, 16, 36, accent, 1.6, 0.9),
    `<circle cx="${c}" cy="${c}" r="126" fill="none" stroke="${primary}" stroke-width="1.4" stroke-dasharray="4 9" opacity="0.75"/>`,
    dotRing(c, 152, 32, accent, 4, 0.95),
    petalRing(c, 168, 24, 30, accent, 1.3, 0.7),
    `<circle cx="${c}" cy="${c}" r="214" fill="none" stroke="${accent}" stroke-width="2"/>`,
    tickRing(c, 222, 48, 14, primary, 1.6, 0.55),
    dotRing(c, 252, 64, accent, 2.6, 0.85),
    `<circle cx="${c}" cy="${c}" r="276" fill="none" stroke="${accent}" stroke-width="1" opacity="0.55"/>`,
  ].join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">${body}</svg>`;
}
