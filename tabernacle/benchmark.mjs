// Count actual WebGPU presentations. requestAnimationFrame alone would report
// display refresh even if the viewer had stopped drawing completely.
import { chromium } from "playwright";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
process.env.PORT = "0";
const { server } = await import("./serve.mjs");
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: [
    "--enable-features=Vulkan",
    "--window-position=-2800,-2400",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
  ],
});
const duration = Number(process.env.SECONDS_PER_CASE || 10) * 1000;
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on("pageerror", console.error);
  await p.addInitScript(() => {
    const get = GPUCanvasContext.prototype.getCurrentTexture;
    window.presentations = [];
    let last = -1;
    GPUCanvasContext.prototype.getCurrentTexture = function () {
      const t = document.timeline.currentTime;
      if (t !== last && this.canvas.id === "world") {
        window.presentations.push(t);
        last = t;
      }
      return get.call(this);
    };
  });
  const base = "http://127.0.0.1:" + server.address().port + "/en/tabernacle/";
  const report = { version: browser.version(), duration, loads: [], runs: [] };
  async function load(query = "") {
    await p.goto(base + query);
    await p.waitForFunction(() => window.presentations.length >= 1);
    return p.evaluate(async () => {
      const a = await navigator.gpu.requestAdapter({
        powerPreference: "high-performance",
      });
      if (a.isFallbackAdapter) throw Error("Hardware required");
      return {
        gpu: a.info.architecture,
        firstFrame: Math.round(window.presentations[0]),
        bytes: [
          ...performance.getEntriesByType("navigation"),
          ...performance.getEntriesByType("resource"),
        ].reduce((n, e) => n + e.transferSize, 0),
      };
    });
  }
  report.loads.push(await load(), await load());
  console.log(report.loads);
  const cases = [
    ["aerial", ""],
    ["courtyard", ""],
    ["holy-place", "?place=holy-place"],
    ["most-holy-place", "?place=most-holy-place"],
    ["ceremony", "?ceremony=atonement&step=household"],
    ["idle", ""],
    ["inspection", "?object=bronze-altar"],
  ];
  for (const [name, query] of cases) {
    await load(query);
    if (name === "courtyard")
      await p
        .locator('[data-action="in"]')
        .first()
        .click({ clickCount: 5, delay: 40 });
    if (process.env.LIGHT === "night") await p.click('[data-action="night"]');
    await p.waitForTimeout(Number(process.env.WARMUP || 2) * 1000);
    const run = await p.evaluate(
      async ({ duration, name }) => {
        // Turn the view the way a steady drag would.
        const world = document.querySelector("#world");
        const drag = (type, x) =>
          world.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerId: 1,
              pointerType: "mouse",
              button: 0,
              buttons: 1,
              clientX: x,
              clientY: 500,
            }),
          );
        world.setPointerCapture = () => {};
        const moving = !["idle", "inspection", "ceremony"].includes(name);
        const start = performance.now();
        window.presentations.length = 0;
        if (moving) drag("pointerdown", 900);
        while (performance.now() - start < duration) {
          const elapsed = performance.now() - start;
          if (moving) drag("pointermove", 900 + 380 * Math.sin(elapsed / 900));
          await new Promise(requestAnimationFrame);
        }
        if (moving) drag("pointerup", 900);
        const times = window.presentations;
        const gaps = times
          .slice(1)
          .map((t, i) => t - times[i])
          .sort((a, b) => a - b);
        return {
          name,
          fps: +((times.length * 1000) / (performance.now() - start)).toFixed(
            1,
          ),
          p95ms: +(gaps[Math.floor(0.95 * gaps.length)] || 0).toFixed(1),
          over50ms: gaps.filter(n => n > 50.1).length,
          metrics: document.querySelector("#metrics").textContent,
        };
      },
      { duration, name },
    );
    console.log(run);
    report.runs.push(run);
  }
  await writeFile(
    process.env.REPORT || "benchmark.json",
    JSON.stringify(report, null, 2) + "\n",
  );
} finally {
  await browser.close();
  server.close();
}
