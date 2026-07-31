import { chromium } from "playwright";

const url = process.argv[2] ?? "http://localhost:3000/";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(3500);

const dump = () =>
  page.evaluate(() => {
    const ST = window.__ScrollTrigger;
    if (!ST) return "no ScrollTrigger exposed";
    return ST.getAll().map((t) => ({
      trigger: (t.trigger?.className || t.trigger?.tagName || "?").toString().slice(0, 48),
      start: Math.round(t.start),
      end: Math.round(t.end),
      pin: !!t.pin,
      progress: +t.progress.toFixed(2),
    }));
  });

console.log("after load:", JSON.stringify(await dump(), null, 1));

// simulate a resize/refresh cycle like fonts/images/devtools cause
await page.evaluate(() => window.__ScrollTrigger?.refresh());
await page.waitForTimeout(800);
console.log("after manual refresh:", JSON.stringify(await dump(), null, 1));

const spacer = await page.evaluate(() => {
  const el = document.querySelector(".pin-spacer");
  return el ? { height: el.getBoundingClientRect().height, style: el.getAttribute("style")?.slice(0, 200) } : null;
});
console.log("pin-spacer:", JSON.stringify(spacer));
await browser.close();
