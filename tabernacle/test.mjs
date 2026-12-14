import "./stage.test.mjs";
import "./ceremonies.test.mjs";
import "./access.test.mjs";
import "./camera.test.mjs";
import { campLayout, sideOf, sides, names } from "./.emit/camps.js";
import { meters } from "./.emit/text.js";
import assert from "node:assert/strict";
import { once } from "node:events";
import { Scene, PerspectiveCamera, Vector3 } from "three/webgpu";
import { Movement } from "./.emit/movement.js";
import { ids, catalog, routes, ui } from "./.emit/text.js";
import { chromium } from "playwright";

const sites = campLayout();
assert.equal(new Set(sites.map(site => site.id)).size, 16);
assert.deepEqual(
  sides.map(s => s.tribes.join(" ")),
  [
    "judah issachar zebulun",
    "reuben simeon gad",
    "ephraim manasseh benjamin",
    "dan asher naphtali",
  ],
);
for (const site of sites) {
  const side = sideOf(site.id);
  const outward = site.x * side.x + site.z * side.z;
  assert(outward > (side.x ? 50 : 25));
  assert.equal(site.id === side.near, outward < (side.x ? 90 : 65));
}
assert.equal(meters([100, 50, 5], "en"), "≈ 45 × 22.5 × 2.25 m");
assert.equal(meters([20, 5], "pt"), "≈ 9 × 2,25 m");
assert.equal(meters([5, 5, 3], "es"), "≈ 2,25 × 2,25 × 1,35 m");

const camera = new PerspectiveCamera(45, 1.6, 0.06, 1400);
const m = new Movement(new Scene(), camera);
function walk(seconds, code) {
  if (code) m.keys.add(code);
  for (let i = 0; i < seconds * 60; i++) m.update(1 / 60);
  if (code) m.keys.delete(code);
}
m.switch("first");
walk(10, "KeyW");
assert.ok(
  camera.position.x > 26 && camera.position.x < 27,
  "Gate is passable and altar blocks forward travel",
);
const before = camera.position.clone();
m.switch("fly");
walk(1, "KeyE");
m.switch("first");
assert.ok(
  before.equals(camera.position),
  "The feet stay in place while flying",
);
m.walkTo(new Vector3(-2, 0, 0));
walk(16);
assert.ok(
  camera.position.distanceTo(new Vector3(-2, 3.52, 0)) < 0.05,
  "Route around the altar and basin",
);

m.look((camera.rotation.y - Math.PI / 2) / 0.0024, 0);
walk(1);
walk(10, "KeyW");
assert.ok(
  camera.position.x >= -9.5 && camera.position.x < -8,
  "Central post blocks a straight walk into the tent",
);
m.walkTo(new Vector3(-14, 0, 0));
walk(6);
assert.equal(m.room, "holy-place");
assert.ok(camera.position.distanceTo(new Vector3(-14, 3.52, 0)) < 0.05);
m.walkTo(new Vector3(-31.4, 0, 0));
walk(12);
assert.equal(m.room, "most-holy-place");
assert.ok(camera.position.distanceTo(new Vector3(-31.4, 3.52, 0)) < 0.05);
m.switch("fly");
walk(2, "KeyE");
assert(camera.position.y >= 9 && camera.position.y < 10, "Roof stops flight");
m.switch("first");
m.walkTo(new Vector3(-6, 0, 0));
walk(16);
assert.equal(m.room, "courtyard");
assert.ok(camera.position.distanceTo(new Vector3(-6, 3.52, 0)) < 0.05);
m.visit("holy-place");
walk(10, "KeyW");
assert.ok(
  camera.position.x >= -25.65 && camera.position.x < -25,
  "Incense altar blocks travel",
);
m.visit("most-holy-place");
walk(3, "KeyW");
assert.ok(
  camera.position.z >= 1.45 && camera.position.z < 1.55,
  "Ark blocks travel",
);
m.visit("courtyard");
assert.equal(m.mode, "fly");
console.log("Movement and collision checks passed");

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
  const projection = new PerspectiveCamera(45, 980 / 620, 0.06, 1400);
  new Movement(new Scene(), projection);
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
      document
        .querySelector('#pins [data-action="east-gate"]')
        .getBoundingClientRect().x <
      x - 20,
    beforeDrag.x,
  );
  assert.equal(await button(p, "fly").getAttribute("aria-pressed"), "true");
  await click("reset");
  await click("first");
  await p.keyboard.press("Space");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["east-gate"].name.es,
  );
  await p.keyboard.press("Escape");
  // The screen itself responds to hover and selection, even away from a marker.
  await p.mouse.move(190, 310);
  await p.waitForSelector("#hover:not([hidden])");
  assert.equal(
    await p.locator("#hover").innerText(),
    catalog["east-gate"].name.es,
  );
  await p.mouse.click(190, 310);
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["east-gate"].name.es,
  );
  await click("close");
  await p.keyboard.press("f");
  assert.equal(await button(p, "fly").getAttribute("aria-pressed"), "true");
  await p.keyboard.press("c");
  await p.keyboard.press("c");
  assert.equal(await button(p, "third").getAttribute("aria-pressed"), "true");
  await p.keyboard.down("w");
  await p.waitForTimeout(400);
  await p.keyboard.up("w");
  await p.keyboard.press("Space");
  await p.waitForSelector("aside h2");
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
    await click("places");
    await click(place, "#popup");
    assert.equal(new URL(p.url()).searchParams.get("place"), place);
  };
  await visit("holy-place");
  assert((await p.locator("#notice").innerText()).includes(ui.priests.es));
  const lamp = button(p, "lampstand", "#pins");
  const firstPosition = await lamp.boundingBox();
  const bearing = await p.locator("#compass").innerText();
  const dragFrom = async (x, y, dy) => {
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x, y + dy, { steps: 5 });
    await p.mouse.up();
  };
  const lampX = async () => (await lamp.boundingBox()).x;
  // Zooming out brings the lamp toward the center of the wider frame.
  await p.mouse.move(490, 385);
  await p.mouse.wheel(0, 120);
  await p.waitForFunction(
    x =>
      document
        .querySelector('#pins [data-action="lampstand"]')
        .getBoundingClientRect().x >
      x + 10,
    firstPosition.x,
  );
  await p.mouse.wheel(0, -120);
  await p.waitForFunction(
    x =>
      Math.abs(
        document
          .querySelector('#pins [data-action="lampstand"]')
          .getBoundingClientRect().x - x,
      ) < 2,
    firstPosition.x,
  );
  assert.equal(await p.locator("#compass").innerText(), bearing);
  // A pull can start on a marker without inspecting it or rotating the view.
  await p.keyboard.down("Control");
  await dragFrom(firstPosition.x + 22, firstPosition.y + 22, 90);
  await p.keyboard.up("Control");
  await p.waitForFunction(
    x =>
      document
        .querySelector('#pins [data-action="lampstand"]')
        .getBoundingClientRect().x <
      x - 25,
    firstPosition.x,
  );
  assert(await p.locator("aside").isHidden());
  assert.equal(await p.locator("#compass").innerText(), bearing);
  await click("drag-move");
  await dragFrom(510, 360, -90);
  await p.waitForFunction(
    x =>
      Math.abs(
        document
          .querySelector('#pins [data-action="lampstand"]')
          .getBoundingClientRect().x - x,
      ) < 2,
    firstPosition.x,
  );
  assert(Math.abs((await lampX()) - firstPosition.x) < 2);
  await click("drag-move");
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
  assert.equal(
    await button(p, "places").getAttribute("aria-label"),
    ui["holy-place"].pt,
  );
  await click("places");
  await click("light");
  await click("places");
  assert.equal(await button(p, "light").getAttribute("aria-pressed"), "true");
  await click("most-holy-place", "#popup");
  assert((await p.locator("#notice").innerText()).includes(ui.veilAccess.pt));
  await p.keyboard.press("Space");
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
  assert.equal(
    await button(p, "places").getAttribute("aria-label"),
    ui["most-holy-place"].es,
  );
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
  const readNotice = async () => p.locator("#notice").innerText();
  const pickRole = async (role, occasion) => {
    await p.keyboard.press("r");
    await click("as-" + role, "#popup");
    if (occasion) await p.locator("#occasion").selectOption(occasion);
    await p.keyboard.press("Escape");
  };
  const roleURL = () => new URL(p.url()).searchParams;
  await pickRole("priest");
  assert.equal(roleURL().get("role"), "priest");
  assert.equal(roleURL().get("place"), null);
  assert((await readNotice()).includes("exterior"));
  await click("places");
  await click("holy-place", "#popup");
  assert((await readNotice()).includes("30:17"));
  await click("go-basin");
  await click("act-wash");
  await click("holy-place", "#notice");
  assert.equal(roleURL().get("place"), "holy-place");
  await click("places");
  await click("most-holy-place", "#popup");
  await click("night");
  assert.equal(roleURL().get("place"), "holy-place");
  assert((await readNotice()).includes("16:2"));
  await pickRole("high-priest", "atonement");
  assert((await readNotice()).includes("16:4"));
  await click("go-basin");
  await click("act-bathe");
  await click("act-dress");
  await click("go-entrance");
  await click("act-incense");
  await click("holy-place", "#notice");
  await click("most-holy-place", "#notice");
  assert.equal(roleURL().get("place"), "most-holy-place");
  await click("language");
  await click("pt");
  assert.equal(roleURL().get("role"), "high-priest");
  assert((await readNotice()).includes("incenso"));
  await p.reload();
  await p.waitForSelector("#roles button");
  assert.equal(
    roleURL().get("place"),
    null,
    "A URL cannot restore completed preparation",
  );
  await p.goto(
    base +
      routes.en +
      "?place=most-holy-place&object=ark-of-the-covenant&role=israelite",
  );
  await p.waitForSelector("aside h2");
  assert.equal(
    await p.locator("aside h2").innerText(),
    catalog["ark-of-the-covenant"].name.en,
  );
  await click("close");
  assert.equal(roleURL().get("place"), null);
  assert.equal(roleURL().get("role"), "israelite");
  await click("as-observer", "#notice");
  await visit("plan");
  await pickRole("levite", "wrapping");
  await p.keyboard.press("Escape");
  assert((await readNotice()).includes("4:15"));
  await click("scene-loads");
  await click("go-load");
  await click("act-accept");
  assert((await readNotice()).includes("Assignment accepted"));
  await click("language");
  await click("es");
  await pickRole("observer", "ordinary");
  console.log(
    "Role selector, relocation, washing, atonement, handoff, study and safe links passed",
  );
  await p.goto(base + routes.en + "?role=israelite");
  await click("ceremonies");
  await p.locator("#assignment").selectOption("priest");
  await click("language");
  await click("es");
  assert.equal(await p.locator("#assignment").inputValue(), "priest");
  await click("participate");
  assert.equal(roleURL().get("participant"), "priest");
  assert.equal(roleURL().get("role"), "israelite");
  await click("leave");
  await click("ceremonies");
  await p.locator("#lesson").selectOption("atonement");
  assert.equal(await p.locator("#assignment").inputValue(), "high-priest");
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
  assert.equal(roleURL().get("step"), "bull");
  await click("read-lesson");
  assert.equal(await p.locator("#reading li").count(), 14);
  assert.equal(await p.locator("#reading li[aria-current]").count(), 1);
  await p.keyboard.press("Escape");
  await click("previous-step");
  await p.waitForURL(/step=prepare/);
  await click("leave");
  assert.equal(roleURL().get("role"), "israelite");
  assert(!roleURL().has("ceremony"));
  await p.goto(base + routes.es + "?ceremony=atonement&step=household");
  await p.waitForSelector(".service-card");
  assert((await p.locator(".byline").innerText()).includes("16:14"));
  await click("restart-lesson");
  await p.waitForURL(/step=prepare/);
  await click("leave");
  await p.setViewportSize({ width: 390, height: 824 });
  await button(p, "ceremonies").tap();
  await p.locator("#lesson").selectOption("burnt");
  await p.locator("#assignment").selectOption("israelite");
  await button(p, "participate").tap();
  await p.keyboard.press("ArrowRight");
  assert.equal(roleURL().get("step"), "present");
  await button(p, "do-step").tap();
  await p
    .locator('[data-action="do-step"][title="Presentar el novillo"]')
    .waitFor();
  await p.keyboard.press("Space");
  await button(p, "next-step").tap();
  await p.waitForURL(/step=hand/);
  await button(p, "leave").tap();
  await p.goBack();
  await p.waitForSelector(".service-card");
  assert.equal(roleURL().get("step"), "hand");
  await p.goForward();
  await p.waitForSelector("#ceremonies button");
  console.log(
    "Ceremonies, pause, study, step links, role isolation and guided participation passed",
  );
  await button(p, "language").tap();
  await checkLanguageMenu();
  await p.keyboard.press("Escape");
  await button(p, "roles").tap();
  await button(p, "as-levite", "#popup").tap();
  await p.locator("#family").selectOption("merari");
  assert.equal(roleURL().get("family"), "merari");
  await button(p, "as-observer", "#popup").tap();
  await p.keyboard.press("Escape");
  await button(p, "places").tap();
  await button(p, "holy-place", "#popup").tap();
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
