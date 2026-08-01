/**
 * Renders the committed brand binaries: the favicon/app icons from
 * app/icon.svg, and the social share card used for every link preview.
 *
 * The share card is deliberately a static PNG rather than a next/og route.
 * Generated image routes render per request under Cache Components, and a
 * crawler like WhatsApp's gives you a very short window to answer — a plain
 * static asset is the fastest thing we can serve and costs nothing at runtime.
 *
 * Run with: node scripts/generate-brand-assets.mjs
 */
import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ornamentMandalaSvg } from "./brand/mandala-mark.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const PARCHMENT = "#f7f2e9";
const INK = "#1e1b2e";
const INK_MUTED = "#54506b";
const PRIMARY = "#2b2350";
const ACCENT = "#b08a34";
const ACCENT_INK = "#7d6425";
const ICON_BG = "#2b2350";

const SHARE_ALT =
  "Sacred Circles of the Soul — original mandala paintings by Ruby Bhatnagar, Roohi Ek Ardaas";

/* ------------------------------------------------------------------ icons */

async function rasterize(page, svg, size, { padding = 0, background = "transparent" } = {}) {
  const inner = size - padding * 2;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${background}">` +
      `<div style="width:${inner}px;height:${inner}px;display:flex">` +
      svg.replace('width="64" height="64"', `width="${inner}" height="${inner}"`) +
      `</div></body>`,
  );
  return page.screenshot({ omitBackground: background === "transparent" });
}

/** ICO container holding PNG-compressed entries (universally supported today). */
function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2); // palette size
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });

  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function generateIcons(page) {
  const source = await readFile(join(root, "app/icon.svg"), "utf8");
  // iOS and Android mask their own corners, so those variants ship full-bleed.
  const squared = source.replace(' rx="14"', "");

  const ico = [];
  for (const size of [16, 32, 48]) {
    ico.push({ size, data: await rasterize(page, source, size) });
  }
  await writeFile(join(root, "app/favicon.ico"), buildIco(ico));

  await writeFile(
    join(root, "app/apple-icon.png"),
    await rasterize(page, squared, 180, { background: ICON_BG }),
  );
  await writeFile(join(root, "public/icon-192.png"), await rasterize(page, source, 192));
  await writeFile(join(root, "public/icon-512.png"), await rasterize(page, source, 512));
  // Maskable icons get cropped to a safe zone, so the mark is inset and the
  // indigo runs to the edges for the launcher to crop into.
  await writeFile(
    join(root, "public/icon-maskable-512.png"),
    await rasterize(page, squared, 512, { padding: 96, background: ICON_BG }),
  );
}

/* ------------------------------------------------------------- share card */

function shareCardHtml() {
  // Note: the site's paper grain is deliberately left off. It is invisible at
  // the size these cards are actually viewed and doubled the PNG's weight,
  // which matters when WhatsApp drops previews over ~300KB.
  const mandala = ornamentMandalaSvg(ACCENT, PRIMARY);

  return `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,400&family=Figtree:wght@400;500;600&display=block" rel="stylesheet">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px; position: relative; overflow: hidden;
    background: ${PARCHMENT};
    font-family: Figtree, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .mandala {
    position: absolute; top: -108px; right: -232px;
    width: 860px; height: 860px; opacity: 0.5;
  }
  /* Parchment wash so the headline never fights the artwork */
  .wash {
    position: absolute; inset: 0;
    background: linear-gradient(100deg, ${PARCHMENT} 38%, rgba(247,242,233,0.86) 56%, rgba(247,242,233,0.12) 84%);
  }
  .content {
    position: relative; height: 100%; width: 790px;
    padding: 0 78px; display: flex; flex-direction: column; justify-content: center;
  }
  .kicker {
    display: flex; align-items: center; gap: 18px;
    font-size: 18px; font-weight: 600; letter-spacing: 0.32em;
    text-transform: uppercase; color: ${ACCENT_INK};
  }
  .kicker::before { content: ""; width: 48px; height: 1px; background: ${ACCENT}; }
  h1 {
    margin-top: 28px;
    font-family: Fraunces, serif; font-variation-settings: "opsz" 72;
    font-weight: 480; font-size: 92px; line-height: 1.02;
    letter-spacing: -0.018em; color: ${INK};
  }
  h1 em { display: block; font-style: italic; color: ${PRIMARY}; }
  p {
    margin-top: 28px; max-width: 585px;
    font-size: 26px; line-height: 1.5; color: ${INK_MUTED};
  }
  .byline {
    display: flex; align-items: center; gap: 13px;
    margin-top: 46px; font-size: 21px; color: ${INK};
  }
  .byline .bindu { width: 9px; height: 9px; border-radius: 50%; background: ${ACCENT}; }
  .byline .sep { color: #c9bda1; }
  .byline em {
    font-family: Fraunces, serif; font-variation-settings: "opsz" 72;
    font-style: italic;
  }
</style></head>
<body>
  <div class="mandala">${mandala}</div>
  <div class="wash"></div>
  <div class="content">
    <div class="kicker">Original Mandala Paintings</div>
    <h1>Sacred Circles<em>of the Soul</em></h1>
    <p>Sacred geometry painted in stillness, dot by dot — one-of-a-kind originals to collect.</p>
    <div class="byline">
      <span class="bindu"></span>
      <span>Ruby Bhatnagar</span>
      <span class="sep">·</span>
      <em>Roohi Ek Ardaas</em>
    </div>
  </div>
</body></html>`;
}

async function generateShareCard(page) {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.setContent(shareCardHtml(), { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot();

  for (const name of ["opengraph-image", "twitter-image"]) {
    await writeFile(join(root, `app/${name}.png`), png);
    await writeFile(join(root, `app/${name}.alt.txt`), SHARE_ALT);
  }
}

/* -------------------------------------------------------------------- run */

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

await generateIcons(page);
await generateShareCard(page);

await browser.close();
console.log(
  "brand assets written: favicon.ico, apple-icon.png, icon-192/512, icon-maskable-512, opengraph-image.png, twitter-image.png",
);
