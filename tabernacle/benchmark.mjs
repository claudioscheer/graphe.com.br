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
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 30,
    downloadThroughput: 3125000,
    uploadThroughput: 3125000,
  });
  page.on("pageerror", console.error);
  await page.goto(
    "http://127.0.0.1:" + server.address().port + "/en/tabernacle/",
  );
  await page.waitForSelector("#pins button:not([hidden])");
  const cold = await page.evaluate(async () => {
    const elapsed = performance.now();
    const bytes = [
      ...performance.getEntriesByType("navigation"),
      ...performance.getEntriesByType("resource"),
    ].reduce((n, e) => n + e.transferSize, 0);
    const adapter = await navigator.gpu.requestAdapter({
      powerPreference: "high-performance",
    });
    return {
      elapsed,
      bytes,
      vendor: adapter.info.vendor,
      gpu: adapter.info.architecture,
      software: adapter.info.isFallbackAdapter,
    };
  });
  if (cold.software) throw Error("Hardware required");
  const data = { version: browser.version(), cold, runs: [] };
  console.log(cold);
  await page.waitForTimeout(15000);
  for (const light of ["day", "night"]) {
    await page.click("[data-action=" + light + "]");
    for (let i = 0; i < 3; i++) {
      const run = await page.evaluate(async () => {
        const action = name =>
          document.querySelector("[data-action=" + name + "]").click();
        const key = (type, code) =>
          window.dispatchEvent(new KeyboardEvent(type, { code }));
        action("reset");
        const events = [
          [2, () => action("first")],
          [4, () => action("east-gate")],
          [8, () => action("close")],
          [9, () => key("keydown", "KeyW")],
          [15, () => key("keyup", "KeyW")],
          [16, () => action("third")],
          [19, () => key("keydown", "KeyW")],
          [24, () => key("keyup", "KeyW")],
          [26, () => action("bronze-altar")],
          [30, () => action("close")],
          [31, () => action("fly")],
          [33, () => key("keydown", "KeyE")],
          [35, () => key("keyup", "KeyE")],
          [37, () => action("reset")],
          [39, () => key("keydown", "KeyW")],
          [41, () => key("keyup", "KeyW")],
          [43, () => action("bronze-basin")],
          [48, () => action("close")],
          [49, () => action("reset")],
          [51, () => action("third")],
          [53, () => key("keydown", "KeyW")],
          [58, () => key("keyup", "KeyW")],
          [59, () => action("reset")],
        ];
        const times = [];
        let last = await new Promise(requestAnimationFrame),
          start = last;
        while (last - start < 60000) {
          const now = await new Promise(requestAnimationFrame);
          times.push(now - last);
          last = now;
          if (events.length && now - start >= events[0][0] * 1000)
            events.shift()[1]();
        }
        times.sort((a, b) => a - b);
        return {
          frames: times.length,
          medianFps: 1000 / times[times.length >> 1],
          p95: times[Math.floor(times.length * 0.95)],
          max: times.at(-1),
          slowFrames: times.filter(n => n > 34).length,
          metrics: document.querySelector("#metrics").textContent,
        };
      });
      console.log(light, run);
      data.runs.push({ light, ...run });
      await writeFile("benchmark.json", JSON.stringify(data, null, 2) + "\n");
    }
  }
} finally {
  await browser.close();
  server.close();
}
