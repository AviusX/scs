import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.waitForTimeout(2500);

// Client-side navigate like a real user (page transition veil)
await page.click('nav >> text=The Art');
await page.waitForURL("**/mandala-art");
await page.waitForTimeout(2500);

const lenisState = () =>
  page.evaluate(() => {
    const l = window.__lenis;
    return {
      scrollY: Math.round(window.scrollY),
      animated: Math.round(l?.animatedScroll ?? -1),
      target: Math.round(l?.targetScroll ?? -1),
      limit: Math.round(l?.limit ?? -1),
      docScrollHeight: document.documentElement.scrollHeight,
      isStopped: l?.isStopped,
      isLocked: l?.isLocked,
    };
  });

console.log("after nav:", JSON.stringify(await lenisState()));

// wheel through the page, watching for stalls
let last = -1;
for (let i = 0; i < 60; i++) {
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(220);
  const s = await lenisState();
  const stalled = Math.abs(s.scrollY - last) < 2;
  if (stalled || i % 10 === 0) console.log(`step ${i}:`, JSON.stringify(s), stalled ? "<-- STALL" : "");
  if (stalled && s.scrollY < s.limit - 10) {
    console.log("TRAPPED at", s.scrollY, "limit", s.limit);
    await page.screenshot({ path: ".audit/trap.png" });
    break;
  }
  if (s.scrollY >= s.limit - 4) {
    console.log("reached end at step", i);
    break;
  }
  last = s.scrollY;
}
await browser.close();
