import { sites } from "./checks.mjs";
import { sides, names } from "./.emit/camps.js";
import { garmentTitle, studies } from "./.emit/vestments.js";
import { meters } from "./.emit/text.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { PerspectiveCamera, Vector3 } from "three/webgpu";
import { Explorer } from "./.emit/explore.js";
import { stones } from "./.emit/stones.js";
import { ids, catalog, routes, ui } from "./.emit/text.js";
import { chromium } from "playwright";

process.env.PORT = "0";
const { server } = await import("./serve.mjs");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const hardware = process.env.HARDWARE === "1";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
  headless: !hardware,
  args: hardware
    ? ["--enable-features=Vulkan", "--window-position=-2800,-2200"]
    : [
        "--enable-unsafe-webgpu",
        "--use-angle=swiftshader",
        "--enable-features=Vulkan",
        "--use-vulkan=swiftshader",
      ],
});
const errors = [];
async function open(simulation, options = {}) {
  const page = await browser.newPage({
    viewport: { width: 980, height: 620 },
    ...options,
  });
  page.on("console", msg => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 240));
  });
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", r => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.setDefaultTimeout(20000);
  await page.addInitScript(mode => {
    window.contexts = [];
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      window.contexts.push(type);
      return get.call(this, type, ...args);
    };
    if (mode === "absent")
      Object.defineProperty(navigator, "gpu", { value: undefined });
    if (mode === "denied")
      Object.defineProperty(navigator, "gpu", {
        value: { requestAdapter: async () => null },
      });
    if (mode === "rejected")
      Object.defineProperty(navigator, "gpu", {
        value: {
          requestAdapter: async () => ({
            requestDevice: async () => {
              throw Error("test");
            },
          }),
        },
      });
    if (mode === "active") {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("blocked");
        },
      });
      const requestDevice = GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice = async function (options) {
        const device = await requestDevice.call(this, options);
        window.releaseGPU = () => device.destroy();
        return device;
      };
    }
  }, simulation);
  return page;
}
const button = (p, name, root = "") =>
  p.locator(root + ' [data-action="' + name + '"]:visible').first();
async function contexts(p) {
  const calls = await p.evaluate(() => window.contexts);
  assert(!calls.some(k => k.includes("webgl")), JSON.stringify(calls));
  return calls;
}
try {
  for (const [i, lang] of ["en", "pt", "es"].entries()) {
    const page = await open(["absent", "denied", "rejected"][i]);
    await page.goto(base + routes[lang].slice(0, -1));
    assert.equal(await page.locator("#status h2").innerText(), ui.gpu[lang]);
    assert.equal((await contexts(page)).length, 0);
    await button(page, "language").click();
    await button(page, "es").click();
    assert.equal(await page.locator("h1").innerText(), ui.title.es);
    await page.close();
  }
  console.log("WebGPU failure paths and direct routes passed");
  const p = await open("active", { reducedMotion: "reduce", hasTouch: true });
  const click = async (name, root) => button(p, name, root).click();
  await p.goto(base + "/pt/tabernaculo?object=bronze-basin");
  await p.waitForSelector("aside h2");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["bronze-basin"].name.pt,
  );
  await p.waitForFunction(() =>
    document.querySelector("#metrics").textContent.includes("FPS"),
  );
  await p.reload();
  await p.waitForSelector("aside h2");
  assert((await contexts(p)).includes("webgpu"));
  for (const lang of ["en", "es", "pt"]) {
    await click("language");
    await click(lang);
    assert.equal(p.url(), base + routes[lang] + "?object=bronze-basin");
    assert(
      (await p.locator("aside").innerText()).includes(
        catalog["bronze-basin"].note[lang],
      ),
    );
  }
  await p.goBack();
  assert.equal(await p.locator("html").getAttribute("lang"), "es");
  await click("night");
  await click("close");
  assert.equal(await button(p, "night").getAttribute("aria-pressed"), "true");
  await p.waitForSelector('#pins [data-action="east-gate"]:visible');
  const site = sites.find(s => s.id === "ephraim");
  const projection = new PerspectiveCamera(44, 980 / 620, 0.06, 1400);
  new Explorer(projection);
  const pt = new Vector3(site.x, 2, site.z).project(projection);
  const x = (1 + pt.x) * 490,
    y = (1 - pt.y) * 310;
  await p.mouse.move(x, y);
  await p.waitForSelector("#hover:not([hidden])");
  assert.equal(await p.locator("#hover").textContent(), "Efraín · Oeste");
  await p.mouse.click(x, y);
  assert.equal(await p.locator("#popup h2").innerText(), "Efraín · Oeste");
  await click("language");
  await click("pt");
  assert.equal(await p.locator("#popup h2").innerText(), "Efraim · Oeste");
  for (const side of sides) {
    await click(side.tribes[0], "#popup");
    assert(
      (await p.locator("#popup").innerText()).includes(names[side.near].pt),
    );
  }
  await click("dismiss");
  await click("language");
  await click("es");
  const marker = p.locator('#pins [data-action="east-gate"]');
  const beforeDrag = await marker.boundingBox();
  await p.mouse.move(580, 370);
  await p.mouse.down();
  await p.mouse.move(510, 370, { steps: 4 });
  await p.mouse.up();
  await p.waitForFunction(
    x =>
      Math.abs(
        document
          .querySelector('#pins [data-action="east-gate"]')
          .getBoundingClientRect().x - x,
      ) > 20,
    beforeDrag.x,
  );
  // Two fingers sideways on a touchpad also turn the view.
  const turned = await marker.boundingBox();
  for (let i = 0; i < 6; i++) await p.mouse.wheel(24, 2);
  await p.waitForFunction(
    x =>
      Math.abs(
        document
          .querySelector('#pins [data-action="east-gate"]')
          .getBoundingClientRect().x - x,
      ) > 10,
    turned.x,
  );
  assert.equal(
    await p
      .locator(
        '#touch,#roles,[data-action="roles"],[data-action="center"],[data-action="participate"]',
      )
      .count(),
    0,
  );
  await click("quality");
  await click("quality-performance");
  await click("quality");
  assert.equal(
    await button(p, "quality-performance").getAttribute("aria-pressed"),
    "true",
  );
  await click("quality-automatic");
  await click("reset");
  await click("east-gate", "#pins");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["east-gate"].name.es,
  );
  await p.keyboard.press("Escape");
  for (const id of ids) {
    await click("objects");
    await click(id, "#popup");
    assert.equal(await p.locator("aside h2").innerText(), catalog[id].name.es);
    if (catalog[id].size.length)
      assert(
        (await p.locator(".measure").innerText()).includes(
          meters(catalog[id].size, "es"),
        ),
      );
    else assert.equal(await p.locator(".measure").count(), 0);
    await p.mouse.move(440, 300);
    await p.mouse.wheel(0, -120);
    await click("close");
  }
  // The study views and inspection links keep the walk separate from
  // cutaways, including after a language change and browser navigation.
  const visit = async place => {
    if (await button(p, place, "#rooms").count()) await click(place, "#rooms");
    else {
      if (await button(p, "return").count()) await click("return");
      await click("study");
      await click(place, "#popup");
    }
    assert.equal(new URL(p.url()).searchParams.get("place"), place);
  };
  await visit("holy-place");
  assert((await p.locator("#notice").innerText()).includes(ui.priests.es));
  const lamp = button(p, "lampstand", "#pins");
  const firstPosition = await lamp.boundingBox();
  const mx0 = firstPosition.x + 22,
    my0 = firstPosition.y + 22;
  const lampX = async () => (await lamp.boundingBox()).x;
  await p.mouse.move(mx0, my0);
  await p.mouse.down();
  await p.mouse.move(mx0 + 70, my0, { steps: 4 });
  await p.mouse.up();
  await p.waitForTimeout(160);
  assert(
    (await lampX()) > firstPosition.x + 20,
    "The view follows the drag indoors",
  );
  assert(await p.locator("aside").isHidden(), "A drag opens nothing");
  await visit("holy-place");
  await p.waitForTimeout(150);
  // Stationary jitter should still count as one click.
  const mx = firstPosition.x + 22,
    my = firstPosition.y + 22;
  await p.mouse.move(mx, my);
  await p.mouse.down();
  for (const shift of [2, -2, 1, -1, 0]) await p.mouse.move(mx + shift, my);
  await p.mouse.up();
  await p.waitForSelector("aside h2");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog.lampstand.name.es,
  );
  const action = button(p, "holy-place", "aside");
  const gap = await action.evaluate(el => ({
    padding: parseFloat(getComputedStyle(el).paddingLeft),
    margin:
      el.parentElement.nextElementSibling.getBoundingClientRect().top -
      el.getBoundingClientRect().bottom,
  }));
  assert(gap.padding >= 14 && gap.margin >= 14);
  await click("language");
  const checkLanguageMenu = async () => {
    const trigger = await button(p, "language").boundingBox();
    const popup = await p.locator("#popup.language").boundingBox();
    assert(Math.abs(trigger.x + trigger.width - popup.x - popup.width) < 1);
    const gap = popup.y - trigger.y - trigger.height;
    assert(gap >= 6 && gap <= 14);
  };
  await checkLanguageMenu();
  console.log(
    "Pointer travel, jitter, button spacing and menu alignment passed",
  );
  await click("pt");
  assert.equal(
    p.url(),
    base + routes.pt + "?place=holy-place&object=lampstand",
  );
  await click("close");
  const inRoom = async place =>
    assert.equal(
      await button(p, place, "#rooms").getAttribute("aria-pressed"),
      "true",
    );
  await inRoom("holy-place");
  await p.setViewportSize({ width: 1920, height: 1080 });
  const title = await p.locator("#brand").boundingBox();
  const roomBar = await p.locator("#rooms").boundingBox();
  const footer = await p.locator("footer .browse").boundingBox();
  assert(title.y + title.height < roomBar.y);
  assert(footer.x + footer.width < roomBar.x, "Nothing covers the room bar");
  await p.setViewportSize({ width: 980, height: 620 });
  await click("study");
  await click("light");
  await click("study");
  assert.equal(await button(p, "light").getAttribute("aria-pressed"), "true");
  await click("dismiss");
  await visit("most-holy-place");
  assert((await p.locator("#notice").innerText()).includes(ui.veilAccess.pt));
  await click("ark-of-the-covenant", "#pins");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["ark-of-the-covenant"].name.pt,
  );
  await click("tablets");
  assert.equal(await button(p, "tablets").innerText(), ui.cover.pt);
  await click("tablets");
  assert.equal(await button(p, "tablets").innerText(), ui.tablets.pt);
  await click("close");
  await visit("plan");
  assert(
    (await p.locator("#dimensions").innerText()).includes("10 côvados ≈ 4,5 m"),
  );
  // Pick the lid in the center of the west chamber, using its actual
  // projected width so the test also works for taller or wider viewports.
  const west = await p.locator("#dimensions>div").first().boundingBox();
  await p.mouse.click(west.x + west.width / 2, 310);
  await p.waitForSelector("aside h2");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["atonement-cover"].name.pt,
  );
  await p.goBack();
  assert(await p.locator("aside").isHidden());
  await click("language");
  await click("es");
  await p.keyboard.press("Escape");
  await inRoom("most-holy-place");
  for (const section of ["longitudinal", "transverse", "layers"]) {
    await visit(section);
    assert(
      (await p.locator("#notice").innerText()).includes(
        ui[section + "Note"].es,
      ),
    );
  }
  for (const layer of ["skins", "ram", "goat", "linen"]) {
    await click(layer);
    assert.equal(await button(p, layer).getAttribute("aria-pressed"), "false");
    await click(layer);
  }
  await p.keyboard.press("Escape");
  console.log("Interior, ark, section picking, lighting and coverings passed");
  const query = () => new URL(p.url()).searchParams;
  await click("garments");
  assert.equal(query().get("garments"), "high-priest");
  await p.locator(".garment-parts").waitFor();
  // Fully dressed, the breastpiece lies just above center in the studio.
  const sidePanel = await p.locator("aside").boundingBox();
  await p.waitForTimeout(500);
  await p.mouse.move(sidePanel.x / 2, sidePanel.height * 0.38);
  await p.locator("#hover").getByText(studies.breastpiece.title.es).waitFor();
  await p.mouse.click(sidePanel.x / 2, sidePanel.height * 0.38);
  await p.waitForURL(/detail=breastpiece/);
  assert.equal(query().get("detail"), "breastpiece");
  assert.equal(await p.locator(".stones button").count(), 12);
  // Reuben is at the top right, as Hebrew is read.
  const first = await button(p, "stone-0").boundingBox();
  const third = await button(p, "stone-2").boundingBox();
  assert(first.x > third.x && Math.abs(first.y - third.y) < 2);
  await click("stone-3");
  assert.equal(query().get("stone"), "4");
  assert((await p.locator("aside").innerText()).includes(stones[3].story.es));
  await click("next-stone");
  assert((await p.locator("aside").innerText()).includes(stones[4].story.es));
  await click("detail-breastpiece");
  assert(!query().has("stone"));
  for (const language of ["pt", "es", "en"]) {
    await click("language");
    await click(language);
    assert.equal(
      await p.locator("aside h2").innerText(),
      garmentTitle[language],
    );
    assert(
      (await p.locator("aside").innerText()).includes(
        studies.breastpiece.text[language],
      ),
    );
    assert.equal(query().get("detail"), "breastpiece");
  }
  await p.keyboard.press("Escape");
  assert(!query().has("garments"));
  await p.goto(
    base +
      routes.en +
      "?place=most-holy-place&object=ark-of-the-covenant&role=israelite&participant=priest",
  );
  await p.waitForSelector("aside h2");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["ark-of-the-covenant"].name.en,
  );
  await click("close");
  assert.equal(query().get("place"), "most-holy-place");
  assert(!query().has("role"), "Old role links still open the place");
  await p.goto(base + routes.en);
  await click("ceremonies");
  await click("language");
  await click("es");
  await click("watch");
  await p.locator("#people strong").first().waitFor();
  assert(await p.locator("#people span").first().innerText());
  await click("leave");
  assert.equal(await p.locator("#people > div").count(), 0);
  await click("ceremonies");
  await p.locator("#lesson").selectOption("atonement");
  await click("transcript");
  assert.equal(await p.locator("#reading li").count(), 14);
  await p.locator("#reading summary").click();
  await click("language");
  await click("en");
  await p.locator("#reading summary").getByText("Christian reading").waitFor();
  assert(await p.locator("#reading details").evaluate(d => d.open));
  assert(await p.locator("#reading").evaluate(el => el.scrollTop > 0));
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  await click("ceremonies");
  await click("watch");
  await click("playback");
  await click("next-step");
  await p.waitForURL(/step=bull/);
  await click("night");
  await click("language");
  await click("pt");
  await p
    .locator(".service-info")
    .getByText("Dia da Expiação", { exact: true })
    .waitFor({ state: "visible" });
  assert.equal(query().get("step"), "bull");
  await click("read-lesson");
  assert.equal(await p.locator("#reading li").count(), 14);
  assert.equal(await p.locator("#reading li[aria-current]").count(), 1);
  await p.keyboard.press("Escape");
  await click("previous-step");
  await p.waitForURL(/step=prepare/);
  await click("leave");
  assert(!query().has("ceremony"));
  await p.goto(base + routes.es + "?ceremony=atonement&step=household");
  await p.waitForSelector(".service-card");
  assert((await p.locator(".byline").innerText()).includes("16:14"));
  await click("step-3");
  await p.waitForURL(/step=coals/);
  await click("restart-lesson");
  await p.waitForURL(/step=prepare/);
  await click("leave");
  await p.setViewportSize({ width: 390, height: 824 });
  await button(p, "garments").tap();
  await button(p, "detail-plate").tap();
  await p.reload();
  await p.locator("aside").getByText(studies.plate.text.es).waitFor();
  await button(p, "wear-priest").tap();
  await button(p, "detail-sash").tap();
  assert.equal(query().get("detail"), "sash");
  assert(
    await p.locator("aside").evaluate(el => el.scrollWidth <= el.clientWidth),
  );
  await button(p, "close").tap();
  console.log(
    "Garment picking, preparation, translation, touch and deep links passed",
  );
  await button(p, "ceremonies").tap();
  await p.locator("#lesson").selectOption("burnt");
  await button(p, "watch").tap();
  await p.keyboard.press("ArrowRight");
  await p.waitForURL(/step=hand/);
  await button(p, "leave").tap();
  await p.goBack();
  await p.waitForSelector(".service-card");
  assert.equal(query().get("step"), "hand");
  await p.goForward();
  await p.waitForSelector("#ceremonies button");
  console.log("Ceremonies, pause, study, step links and name labels passed");
  await button(p, "language").tap();
  await checkLanguageMenu();
  await p.keyboard.press("Escape");
  await button(p, "holy-place", "#rooms").tap();
  assert((await p.locator("#notice").innerText()).includes(ui.priests.es));
  await button(p, "objects").tap();
  await button(p, "bronze-altar", "#popup").tap();
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["bronze-altar"].name.es,
  );
  await button(p, "close").tap();
  await contexts(p);
  // A background tab must suspend drawing and resume on a single loop.
  await p.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
    document.querySelector("#metrics").textContent = "paused";
  });
  await p.waitForTimeout(900);
  assert.equal(await p.locator("#metrics").textContent(), "paused");
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(() =>
    document.querySelector("#metrics").textContent.includes("FPS"),
  );
  await p.evaluate(() => window.releaseGPU());
  await p.waitForSelector("#status h2");
  assert.equal(await p.locator("#status h2").innerText(), ui.lost.es);
  await contexts(p);
  assert.deepEqual(errors, []);
  console.log(
    "WebGPU inspection, keyboard, touch, history, translations, blocked storage and device loss passed",
  );
} finally {
  await browser.close();
  server.close();
}
