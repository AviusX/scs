import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
await page.goto("http://localhost:3000/", { waitUntil: "networkidle" });
await page.waitForTimeout(3000);

const info = await page.evaluate(() => {
  const track = document.querySelector("[data-featured-card]")?.parentElement;
  const cards = document.querySelectorAll("[data-featured-card]");
  const imgs = [...document.querySelectorAll("[data-featured-card] img")].map((img) => ({
    src: img.currentSrc.slice(-60),
    w: img.getBoundingClientRect().width,
    complete: img.complete,
    naturalWidth: img.naturalWidth,
  }));
  const st = window.ScrollTrigger?.getAll?.().map((t) => ({
    trigger: t.trigger?.className?.toString().slice(0, 40),
    start: t.start,
    end: t.end,
    pin: !!t.pin,
  }));
  return {
    cardCount: cards.length,
    trackScrollWidth: track?.scrollWidth,
    trackClientWidth: track?.clientWidth,
    trackRectWidth: track?.getBoundingClientRect().width,
    innerWidth: window.innerWidth,
    imgs,
    st,
  };
});
console.log(JSON.stringify(info, null, 1));
console.log("--- first error full ---");
console.log(errors[0] ?? "none");
await browser.close();
