// A temporary browser profile lets Linux desktops opt into Vulkan for this visit.
import { once } from "node:events";
import { chromium } from "playwright";
process.env.PORT ??= "0";
const { server } = await import("./serve.mjs");
await once(server, "listening");
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.CHANNEL || "chrome",
    headless: false,
    args: process.platform === "linux" ? ["--enable-features=Vulkan"] : [],
  });
  const page = await browser.newPage({ viewport: null });
  const closed = new Promise(resolve => page.once("close", resolve));
  await page.goto(
    "http://127.0.0.1:" + server.address().port + "/en/tabernacle/",
  );
  await closed;
} finally {
  await browser?.close();
  server.close();
}
