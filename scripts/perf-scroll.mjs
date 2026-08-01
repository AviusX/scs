/**
 * Presented-frame scroll profiler.
 *
 * Counting requestAnimationFrame deltas measures how often the main thread gets
 * called back, which stays pinned at the display refresh rate even while the
 * compositor is dropping frames on the floor. This reads Chromium's own frame
 * pipeline out of a trace instead, so a dropped frame is counted where it
 * actually happens, and attributes the cost to the thread that paid it.
 *
 * Scrolling is driven by Input.synthesizeScrollGesture rather than discrete
 * wheel ticks, because Lenis reacts to every wheel event and a tidy one-tick-
 * per-frame stream is nothing like a trackpad flick.
 *
 * Usage:
 *   bun scripts/perf-scroll.mjs [baseUrl] [options]
 *
 * Options:
 *   --path=/                page to profile                  (default /)
 *   --from=0                scroll position to start from     (default 0)
 *   --to=2200               scroll position to reach          (default 2200)
 *   --speed=1800            gesture speed in px/s             (default 1800)
 *   --trials=3              measured runs per ablation        (default 3)
 *   --ablations=a,b,c       which ablations to run            (default baseline)
 *   --browser=chromium      chromium | chrome | brave | edge | arc
 *   --list                  print the ablation registry and exit
 *   --discover              dump a trace event histogram (for tuning categories)
 *   --keep                  write raw traces into .perf/
 *   --analyze=file.json     read an existing trace (e.g. exported from the
 *                           DevTools Performance panel) and report on it
 */
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const hit = argv.find((a) => a.startsWith(`--${name}=`));
  return hit === undefined ? fallback : hit.slice(name.length + 3);
};
const has = (name) => argv.includes(`--${name}`);
const num = (name, fallback) => Number(flag(name, fallback));

const BASE = argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const PATHNAME = flag("path", "/");
const FROM = num("from", 0);
const TO = num("to", 2200);
const SPEED = num("speed", 1800);
const TRIALS = num("trials", 3);
const VIEWPORT = { width: num("width", 1512), height: num("height", 945) };
const DSF = num("dsf", 2);

const BROWSER_PATHS = {
  chromium: undefined,
  chrome: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  brave: "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  edge: "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  arc: "/Applications/Arc.app/Contents/MacOS/Arc",
};

/**
 * Every ablation is applied from outside the app, so measuring never requires
 * editing (and rebuilding) the site. `needsDevHooks` marks the ones that reach
 * for window.__ScrollTrigger / window.__lenis, which lib/motion/gsap.ts and
 * components/motion/smooth-scroll.tsx only expose in development.
 */
const ABLATIONS = {
  baseline: {
    label: "baseline (nothing removed)",
    apply: async () => {},
  },

  "no-header-blur": {
    label: "header backdrop-filter removed",
    async apply(page) {
      await page.addStyleTag({
        content: `header, header * { backdrop-filter: none !important;
                  -webkit-backdrop-filter: none !important; }
                  header { background: var(--th-background) !important; }`,
      });
    },
  },

  "no-canvas": {
    label: "hero WebGL canvas hidden",
    async apply(page) {
      await page.addStyleTag({ content: `canvas { display: none !important; }` });
    },
  },

  "no-fanout": {
    label: "hero scroll fan-out disabled",
    needsDevHooks: true,
    async apply(page) {
      return page.evaluate(() => {
        const found = window.__ScrollTrigger.getAll().filter((t) => t.vars.scrub === 0.4);
        found.forEach((t) => t.kill());
        return found.length;
      });
    },
  },

  "no-pin": {
    label: "featured gallery pin disabled",
    needsDevHooks: true,
    async apply(page) {
      return page.evaluate(() => {
        const found = window.__ScrollTrigger.getAll().filter((t) => t.vars.pin);
        found.forEach((t) => t.kill(true));
        return found.length;
      });
    },
  },

  "no-card-parallax": {
    label: "featured gallery per-card y parallax removed (pin kept)",
    needsDevHooks: true,
    async apply(page) {
      return page.evaluate(() => {
        const pinned = window.__ScrollTrigger.getAll().find((t) => t.vars.pin);
        if (!pinned?.animation?.getChildren) return 0;
        // child 0 is the track's x translation; the rest are the card y tweens
        const children = pinned.animation.getChildren(false, true, true);
        const cardTweens = children.slice(1);
        cardTweens.forEach((t) => t.kill());
        return cardTweens.length;
      });
    },
  },

  "no-lenis": {
    label: "Lenis smooth scroll destroyed (native scroll)",
    needsDevHooks: true,
    async apply(page) {
      return page.evaluate(() => {
        if (!window.__lenis) return 0;
        window.__lenis.destroy();
        return 1;
      });
    },
  },

  "no-text-halo": {
    label: ".text-halo text-shadows removed (everywhere)",
    async apply(page) {
      await page.addStyleTag({
        content: `.text-halo { text-shadow: none !important; }`,
      });
    },
  },

  "no-halo-header": {
    label: ".text-halo removed in the fixed header only",
    async apply(page) {
      await page.addStyleTag({
        content: `header .text-halo { text-shadow: none !important; }`,
      });
    },
  },

  "no-halo-hero": {
    label: ".text-halo removed in the hero only",
    async apply(page) {
      await page.addStyleTag({
        content: `main > section:first-of-type .text-halo { text-shadow: none !important; }`,
      });
    },
  },

  "halo-one-layer": {
    label: ".text-halo reduced from three blurred shadows to one",
    async apply(page) {
      await page.addStyleTag({
        content: `.text-halo { text-shadow: 0 0 8px var(--th-background) !important; }`,
      });
    },
  },

  "halo-two-layer": {
    label: ".text-halo without its widest (36px) shadow",
    async apply(page) {
      await page.addStyleTag({
        content: `.text-halo { text-shadow: 0 0 8px var(--th-background),
                   0 0 20px var(--th-background) !important; }`,
      });
    },
  },

  "promote-hero": {
    label: "hero copy promoted to its own layer (halo untouched)",
    async apply(page) {
      await page.addStyleTag({
        content: `[data-hero-content] { will-change: transform, opacity; }`,
      });
    },
  },

  "promote-header": {
    label: "header promoted to its own layer (halo untouched)",
    async apply(page) {
      await page.addStyleTag({ content: `header { will-change: transform; }` });
    },
  },

  "promote-both": {
    label: "hero copy + header promoted (halo untouched)",
    async apply(page) {
      await page.addStyleTag({
        content: `[data-hero-content] { will-change: transform, opacity; }
                  header { will-change: transform; }`,
      });
    },
  },

  "promote+two-layer": {
    label: "hero copy promoted + halo down to two shadows",
    async apply(page) {
      await page.addStyleTag({
        content: `[data-hero-content] { will-change: transform, opacity; }
                  .text-halo { text-shadow: 0 0 8px var(--th-background),
                    0 0 20px var(--th-background) !important; }`,
      });
    },
  },

  "promote+one-layer": {
    label: "hero copy promoted + halo down to one shadow",
    async apply(page) {
      await page.addStyleTag({
        content: `[data-hero-content] { will-change: transform, opacity; }
                  .text-halo { text-shadow: 0 0 10px var(--th-background) !important; }`,
      });
    },
  },

  "no-hero-text-tween": {
    label: "hero copy scroll tween (yPercent + autoAlpha) disabled",
    needsDevHooks: true,
    async apply(page) {
      return page.evaluate(() => {
        const found = window.__ScrollTrigger.getAll().filter((t) => t.vars.start === "28% top");
        found.forEach((t) => t.kill());
        return found.length;
      });
    },
  },

  "no-grain": {
    label: ".texture-grain feTurbulence overlay removed",
    async apply(page) {
      await page.addStyleTag({
        content: `.texture-grain::after { display: none !important; }`,
      });
    },
  },

  "no-spin": {
    label: "infinite slow-spin SVG animations stopped",
    async apply(page) {
      await page.addStyleTag({
        content: `.animate-slow-spin, .animate-slow-spin-reverse,
                  [class*="animate-slow-spin"] { animation: none !important; }`,
      });
    },
  },
};

if (has("list")) {
  console.log("Ablations:");
  for (const [id, a] of Object.entries(ABLATIONS)) {
    console.log(`  ${id.padEnd(18)} ${a.label}${a.needsDevHooks ? "  [needs dev server]" : ""}`);
  }
  process.exit(0);
}

/*
 * "-*" turns off Chromium's defaults so the trace stays small enough to parse
 * quickly; everything after it is opted back in.
 *   disabled-by-default-devtools.timeline.frame -> DroppedFrame / DrawFrame
 *   viz, cc, gpu                                -> raster + compositor work
 *   toplevel                                    -> per-thread busy time
 */
const CATEGORIES = [
  "-*",
  "devtools.timeline",
  "disabled-by-default-devtools.timeline",
  "disabled-by-default-devtools.timeline.frame",
  "benchmark",
  "viz",
  "cc",
  "gpu",
  "toplevel",
  "latencyInfo",
  "blink",
  "pipeline",
  "disabled-by-default-pipeline",
];

function threadKey(e) {
  return `${e.pid}:${e.tid}`;
}

function parseTrace(buffer) {
  const raw = JSON.parse(buffer.toString("utf8"));
  const events = Array.isArray(raw) ? raw : (raw.traceEvents ?? []);

  const threads = new Map();
  for (const e of events) {
    if (e.ph === "M" && e.name === "thread_name") threads.set(threadKey(e), e.args?.name);
  }

  const byName = new Map();
  const busyByThread = new Map();
  const pipelineStates = new Map();
  let dropped = 0;
  let drawn = 0;
  let rasterUs = 0;
  // Chromium's own smoothness signal: a frame the compositor gave up on that
  // the viewer would actually notice, as opposed to one where nothing needed
  // drawing in the first place.
  let smoothnessDropped = 0;
  let scrollingFrames = 0;

  for (const e of events) {
    if (e.ph === "M") continue;
    const bump = (map, key, dur) => {
      const cur = map.get(key) ?? { n: 0, us: 0 };
      cur.n += 1;
      cur.us += dur ?? 0;
      map.set(key, cur);
    };
    bump(byName, e.name, e.dur);

    if (e.name === "DroppedFrame") dropped += 1;
    else if (e.name === "DrawFrame") drawn += 1;
    else if (e.name === "RasterTask") rasterUs += e.dur ?? 0;

    const reporter = e.name === "PipelineReporter" ? e.args?.frame_reporter : undefined;
    if (reporter?.state) {
      pipelineStates.set(reporter.state, (pipelineStates.get(reporter.state) ?? 0) + 1);
      // A frame counts as jank when the compositor itself says so. In practice
      // these come through as STATE_PRESENTED_PARTIAL rather than STATE_DROPPED
      // — the frame went out, but without the update it was supposed to carry —
      // and their count matches DevTools' own DroppedFrame markers exactly.
      if (reporter.affects_smoothness) smoothnessDropped += 1;
      if (reporter.state !== "STATE_NO_UPDATE_DESIRED") scrollingFrames += 1;
    }

    // toplevel X events are the per-thread task slices; nested work is inside
    // them, so summing only these avoids double counting.
    if (e.ph === "X" && typeof e.cat === "string" && e.cat.includes("toplevel") && e.dur) {
      const name = threads.get(threadKey(e)) ?? threadKey(e);
      busyByThread.set(name, (busyByThread.get(name) ?? 0) + e.dur);
    }
  }

  return {
    events, byName, busyByThread, pipelineStates,
    dropped, drawn, rasterUs, smoothnessDropped, scrollingFrames,
  };
}

const ms = (us) => +(us / 1000).toFixed(1);

function summarize(parsed, wallMs) {
  const busy = {};
  for (const [thread, us] of parsed.busyByThread) {
    if (us < 1000) continue; // ignore threads that barely ran
    busy[thread] = ms(us);
  }
  const presented = parsed.pipelineStates.get("STATE_PRESENTED_ALL") ?? 0;
  const partial = [...parsed.pipelineStates.entries()]
    .filter(([k]) => k.startsWith("STATE_PRESENTED_PARTIAL"))
    .reduce((n, [, v]) => n + v, 0);
  const pipelineDropped = parsed.pipelineStates.get("STATE_DROPPED") ?? 0;

  return {
    wallMs: Math.round(wallMs),
    droppedFrames: parsed.dropped,
    drawnFrames: parsed.drawn,
    pipeline: {
      presented,
      partial,
      dropped: pipelineDropped,
      janky: parsed.smoothnessDropped,
      updating: parsed.scrollingFrames,
    },
    rasterMs: ms(parsed.rasterUs),
    busyMs: busy,
  };
}

/**
 * Report on a trace we did not record ourselves — most usefully one exported
 * from the DevTools Performance panel in a browser we cannot drive, complete
 * with that profile's extensions and GPU settings.
 */
function analyzeFile(path) {
  const parsed = parseTrace(readFileSync(path));
  const summary = summarize(parsed, 0);
  console.log(`trace: ${path}`);
  console.log(`  janky frames (compositor-reported): ${summary.pipeline.janky}`);
  console.log(`  DroppedFrame markers:               ${summary.droppedFrames}`);
  console.log(`  frames carrying an update:          ${summary.pipeline.updating}`);
  console.log(`  DrawFrame:                          ${summary.drawnFrames}`);
  console.log(`  raster:                             ${summary.rasterMs}ms`);
  console.log(`  thread busy: ${JSON.stringify(summary.busyMs)}`);
  const drop = summary.pipeline.janky || summary.droppedFrames;
  const total = summary.pipeline.updating || summary.drawnFrames;
  if (total) console.log(`  => ${((drop / total) * 100).toFixed(1)}% of frames janked`);
}

if (flag("analyze", null)) {
  analyzeFile(flag("analyze", null));
  process.exit(0);
}

async function main() {
  const exe = BROWSER_PATHS[flag("browser", "chromium")];
  if (exe === undefined && flag("browser", "chromium") !== "chromium") {
    throw new Error(`unknown --browser=${flag("browser", "")}`);
  }
  const browser = await chromium.launch({ headless: false, executablePath: exe });

  const wanted = flag("ablations", "baseline")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const id of wanted) {
    if (!ABLATIONS[id]) throw new Error(`unknown ablation "${id}" (try --list)`);
  }

  // The equivalent of eyeballing chrome://gpu: if compositing or rasterization
  // has fallen back to software, every other number here means something else.
  try {
    const browserCdp = await browser.newBrowserCDPSession();
    const info = await browserCdp.send("SystemInfo.getInfo");
    const status = Object.fromEntries(
      Object.entries(info.gpu?.featureStatus ?? {}).filter(([k]) =>
        ["gpu_compositing", "rasterization", "multiple_raster_threads", "webgl", "webgl2", "canvas"].includes(k),
      ),
    );
    const gl = info.gpu?.devices?.[0];
    console.log(`gpu: ${gl?.deviceString || gl?.vendorString || "unknown"}`);
    console.log(`gpu features: ${JSON.stringify(status)}`);
  } catch (err) {
    console.log(`gpu: could not read SystemInfo (${err.message})`);
  }

  const url = new URL(PATHNAME, BASE).toString();
  console.log(`profiling ${url}`);
  console.log(`  scroll ${FROM} -> ${TO} at ${SPEED}px/s, ${TRIALS} trials, ` +
    `${VIEWPORT.width}x${VIEWPORT.height} @${DSF}x, browser=${flag("browser", "chromium")}`);

  const results = {};

  for (const id of wanted) {
    const ablation = ABLATIONS[id];
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: DSF });
    const cdp = await page.context().newCDPSession(page);

    await page.goto(url, { waitUntil: "load" });
    await page.waitForTimeout(500);
    const hasDevHooks = await page.evaluate(() => Boolean(window.__ScrollTrigger));
    if (ablation.needsDevHooks && !hasDevHooks) {
      console.log(`\n[${id}] SKIPPED — needs the dev server's window.__ScrollTrigger hook`);
      await page.close();
      continue;
    }
    // let the mandala finish assembling so we never measure the entrance
    await page.waitForTimeout(6000);

    const applied = await ablation.apply(page);
    console.log(`\n[${id}] ${ablation.label}` +
      (typeof applied === "number" ? ` (affected ${applied})` : ""));

    // Warm: images decode, pin spacers build, reveals fire, shaders compile.
    // Anything measured before this is first-visit cost, not steady state.
    for (let i = 0; i < 2; i++) {
      await scrollGesture(cdp, page, 0, 6000, 6000);
      await page.waitForTimeout(800);
      await resetTo(page, 0);
    }

    const trials = [];
    for (let t = 0; t < TRIALS; t++) {
      await resetTo(page, FROM);
      await browser.startTracing(page, { categories: CATEGORIES });
      const started = Date.now();
      await scrollGesture(cdp, page, FROM, TO, SPEED);
      const wallMs = Date.now() - started;
      const buffer = await browser.stopTracing();
      const parsed = parseTrace(buffer);

      if (has("discover") && t === 0) dumpDiscovery(id, parsed);
      if (has("keep")) {
        mkdirSync(".perf", { recursive: true });
        writeFileSync(`.perf/${id}-trial${t}.json`, buffer);
      }

      const summary = summarize(parsed, wallMs);
      summary.endedAt = await page.evaluate(() => Math.round(window.scrollY));
      trials.push(summary);
      console.log(`   trial ${t}: ${JSON.stringify(summary)}`);
    }

    results[id] = trials;
    await page.close();
  }

  report(results);
  await browser.close();
}

async function resetTo(page, y) {
  await page.evaluate((top) => {
    if (window.__lenis?.scrollTo) window.__lenis.scrollTo(top, { immediate: true });
    else window.scrollTo(0, top);
  }, y);
  await page.waitForTimeout(1200);
}

let scrollSign = -1;

async function scrollGesture(cdp, page, from, to, speed) {
  const distance = Math.max(1, to - from);
  const before = await page.evaluate(() => window.scrollY);
  await cdp.send("Input.synthesizeScrollGesture", {
    x: Math.round(VIEWPORT.width / 2),
    y: Math.round(VIEWPORT.height / 2),
    xDistance: 0,
    yDistance: scrollSign * distance,
    speed,
    gestureSourceType: "mouse",
    preventFling: true,
  });
  await page.waitForTimeout(250);
  const after = await page.evaluate(() => window.scrollY);
  // yDistance sign convention has flipped between Chromium versions; if the
  // page went the wrong way, remember it and retry once.
  if (after <= before && before < to - 10) {
    scrollSign *= -1;
    await cdp.send("Input.synthesizeScrollGesture", {
      x: Math.round(VIEWPORT.width / 2),
      y: Math.round(VIEWPORT.height / 2),
      xDistance: 0,
      yDistance: scrollSign * distance,
      speed,
      gestureSourceType: "mouse",
      preventFling: true,
    });
    await page.waitForTimeout(250);
  }
}

function dumpDiscovery(id, parsed) {
  console.log(`   --- discovery for ${id} ---`);
  console.log(`   threads: ${[...parsed.busyByThread.keys()].join(", ")}`);
  const top = [...parsed.byName.entries()]
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 30)
    .map(([name, v]) => `${name}=${v.n}${v.us ? `/${ms(v.us)}ms` : ""}`);
  console.log(`   events: ${top.join("  ")}`);
  if (parsed.pipelineStates.size) {
    console.log(`   pipeline states: ${JSON.stringify([...parsed.pipelineStates])}`);
  }
  console.log(`   --- end discovery ---`);
}

function median(list) {
  const s = [...list].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function report(results) {
  console.log("\n================ medians across trials ================");
  const rows = [];
  for (const [id, trials] of Object.entries(results)) {
    if (!trials.length) continue;
    const threads = new Set(trials.flatMap((t) => Object.keys(t.busyMs)));
    // Brave strips the frame-reporter telemetry, so fall back to the
    // DroppedFrame / DrawFrame markers, which agree with it where both exist.
    rows.push({
      ablation: id,
      janky: median(trials.map((t) => t.pipeline.janky || t.droppedFrames)),
      updating: median(trials.map((t) => t.pipeline.updating || t.drawnFrames)),
      rasterMs: median(trials.map((t) => t.rasterMs)),
      gpuMs: median(trials.map((t) => t.busyMs.CrGpuMain ?? 0)),
      rasterThreadMs: median(trials.map((t) => t.busyMs.ThreadPoolForegroundWorker ?? 0)),
      rendererMs: median(trials.map((t) => t.busyMs.CrRendererMain ?? 0)),
      busy: Object.fromEntries(
        [...threads].map((th) => [th, median(trials.map((t) => t.busyMs[th] ?? 0))]),
      ),
    });
  }
  const baseline = rows.find((r) => r.ablation === "baseline");
  for (const r of rows) {
    const pct = r.updating ? ((r.janky / r.updating) * 100).toFixed(1) : "n/a";
    const delta =
      baseline && r !== baseline ? `  (${r.janky - baseline.janky >= 0 ? "+" : ""}${r.janky - baseline.janky} vs baseline)` : "";
    console.log(
      `${r.ablation.padEnd(18)} janky=${String(r.janky).padStart(4)}/${String(r.updating).padEnd(4)} ` +
        `(${pct}%)  raster=${String(r.rasterMs).padStart(6)}ms  gpuMain=${String(r.gpuMs).padStart(6)}ms  ` +
        `rasterPool=${String(r.rasterThreadMs).padStart(6)}ms  renderer=${String(r.rendererMs).padStart(6)}ms${delta}`,
    );
  }
  mkdirSync(".perf", { recursive: true });
  writeFileSync(".perf/results.json", JSON.stringify(results, null, 2));
  console.log("\nraw per-trial results written to .perf/results.json");
}

await main();
