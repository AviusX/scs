import { chromium } from "playwright";

const BASE = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push("PAGEERROR: " + String(e)));

await page.goto(BASE + "/", { waitUntil: "networkidle", timeout: 30000 });
await page.waitForTimeout(3000);

const report = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll("main section, main > div").forEach((el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const kicker = el.querySelector(".kicker")?.textContent?.trim() ?? "";
    const h2 = el.querySelector("h2")?.textContent?.trim().slice(0, 40) ?? "";
    out.push({
      tag: el.tagName,
      cls: el.className.toString().slice(0, 60),
      label: kicker || h2 || el.id || "?",
      top: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
      opacity: cs.opacity,
      visibility: cs.visibility,
      display: cs.display,
    });
  });
  return {
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
    sections: out,
  };
});

console.log(JSON.stringify(report, null, 1));
console.log("\n--- console errors ---");
for (const e of errors) console.log(e.slice(0, 1200), "\n");
await browser.close();
