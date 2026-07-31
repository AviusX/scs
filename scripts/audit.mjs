/**
 * Dev-only site audit: screenshots every page (desktop + mobile), captures
 * console/page/network errors, simulates wheel scrolling to detect scroll
 * traps, and walks the Studio admin area behind a real login.
 *
 * Usage: bun scripts/audit.mjs [baseUrl] [--section=public|scroll|studio]
 */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.argv[2]?.startsWith("http") ? process.argv[2] : "http://localhost:3000";
const sectionArg = process.argv.find((a) => a.startsWith("--section="))?.split("=")[1];
const OUT = ".audit";
mkdirSync(OUT, { recursive: true });

const PUBLIC_PAGES = [
  ["home", "/"],
  ["gallery", "/gallery"],
  ["artwork", "/gallery/peacock-mandala"],
  ["about", "/about"],
  ["art", "/mandala-art"],
  ["testimonials", "/testimonials"],
  ["cart", "/cart"],
  ["login", "/studio/login"],
  ["404", "/does-not-exist"],
];

const issues = [];

function watch(page, label) {
  page.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning") {
      const text = msg.text();
      // Ignore noisy dev-only chatter
      if (text.includes("Download the React DevTools")) return;
      issues.push(`[${label}] console.${msg.type()}: ${text.slice(0, 300)}`);
    }
  });
  page.on("pageerror", (err) => issues.push(`[${label}] pageerror: ${String(err).slice(0, 300)}`));
  page.on("requestfailed", (req) => {
    const f = req.failure()?.errorText ?? "";
    if (f.includes("ERR_ABORTED")) return; // navigation aborts are fine
    issues.push(`[${label}] requestfailed ${req.url().slice(0, 120)}: ${f}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      issues.push(`[${label}] HTTP ${res.status()} ${res.url().slice(0, 140)}`);
    }
  });
}

async function slowScrollThrough(page, label, { step = 480, settle = 260, max = 80 } = {}) {
  // Wheel-based scroll like a real user; detect positions where scroll stalls.
  let last = -1;
  let stalls = 0;
  for (let i = 0; i < max; i++) {
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(settle);
    const { y, maxY } = await page.evaluate(() => ({
      y: window.scrollY,
      maxY: document.documentElement.scrollHeight - window.innerHeight,
    }));
    if (y >= maxY - 4) return { reachedEnd: true, stalls };
    if (Math.abs(y - last) < 2) {
      stalls++;
      issues.push(`[${label}] SCROLL STALL at y=${Math.round(y)} (attempt ${i})`);
      if (stalls >= 3) return { reachedEnd: false, stalls, stuckAt: y };
    } else {
      stalls = 0;
    }
    last = y;
  }
  return { reachedEnd: false, stalls };
}

async function auditPublic(browser, viewport, tag) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  for (const [name, path] of PUBLIC_PAGES) {
    const label = `${name}-${tag}`;
    watch(page, label);
    try {
      await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(2200); // let entrance animations play
      await page.screenshot({ path: `${OUT}/${label}-top.png` });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(1400);
      await page.screenshot({ path: `${OUT}/${label}-bottom.png` });
      await page.evaluate(() => window.scrollTo(0, 0));
    } catch (e) {
      issues.push(`[${label}] NAVIGATION FAILED: ${String(e).slice(0, 200)}`);
    }
  }
  await ctx.close();
}

async function auditScroll(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  for (const [name, path] of [["home", "/"], ["art", "/mandala-art"], ["about", "/about"]]) {
    const label = `scroll-${name}`;
    watch(page, label);
    await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForTimeout(2500);
    const result = await slowScrollThrough(page, label);
    console.log(label, JSON.stringify(result));
    // mid-scroll overlap screenshots for the home page
    if (name === "home") {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(800);
      for (let i = 1; i <= 8; i++) {
        await page.mouse.wheel(0, 900);
        await page.waitForTimeout(700);
        await page.screenshot({ path: `${OUT}/home-scroll-${i}.png` });
      }
    }
  }
  await ctx.close();
}

async function auditStudio(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  watch(page, "studio");
  await page.goto(BASE + "/studio/login", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/studio-login.png` });

  const email = process.env.AUDIT_EMAIL ?? "roohi.noorie@gmail.com";
  const password = process.env.AUDIT_PASSWORD ?? "SacredCircles-Studio-2026";
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  try {
    await page.waitForURL("**/studio", { timeout: 15000 });
  } catch {
    issues.push(`[studio] LOGIN did not navigate to /studio (still at ${page.url()})`);
    await page.screenshot({ path: `${OUT}/studio-login-failed.png` });
    await ctx.close();
    return;
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/studio-dashboard.png`, fullPage: true });

  for (const tab of ["artworks", "artworks/new", "categories", "tags", "testimonials", "orders"]) {
    await page.goto(`${BASE}/studio/${tab}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/studio-${tab.replace("/", "-")}.png`, fullPage: true });
  }
  await ctx.close();
}

const browser = await chromium.launch({ channel: "chrome", headless: true });

if (!sectionArg || sectionArg === "public") {
  await auditPublic(browser, { width: 1440, height: 900 }, "desktop");
  await auditPublic(browser, { width: 390, height: 844 }, "mobile");
}
if (!sectionArg || sectionArg === "scroll") await auditScroll(browser);
if (!sectionArg || sectionArg === "studio") await auditStudio(browser);

await browser.close();

console.log("\n===== ISSUES (" + issues.length + ") =====");
for (const i of [...new Set(issues)]) console.log(i);
