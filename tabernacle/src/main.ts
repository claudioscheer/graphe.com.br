import {
  names,
  sides,
  sideOf,
  campTitle,
  isCamp,
  type CampId,
} from "./camps.js";
import {
  createElement,
  Sun,
  Moon,
  Globe,
  ChevronDown,
  Maximize,
  Minimize,
  RotateCcw,
  Eye,
  PersonStanding,
  Bird,
  Tent,
  BookOpen,
  Keyboard,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  Rotate3D,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  MapPin,
  Plus,
  Minus,
  type IconNode,
} from "lucide";
import {
  meters,
  routes,
  ui,
  ids,
  catalog,
  type Lang,
  type Label,
  type Id,
} from "./text.js";
import type { View } from "./view.js";

const $ = <E extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<E>(selector)!;
const canvas = $<HTMLCanvasElement>("canvas"),
  compass = $("#compass"),
  panel = $("aside"),
  footer = $("footer"),
  pop = $("#popup"),
  status = $("#status"),
  tip = $("#hover"),
  tools = $("nav"),
  pins = $("#pins"),
  metrics = $("#metrics"),
  touch = $("#touch");
const languages = { pt: "Português", en: "English", es: "Español" };
const modes = ["fly", "first", "third"] as const;
const icons = { fly: Bird, first: Eye, third: PersonStanding };
const icon = (data: IconNode) =>
  createElement(data, {
    "aria-hidden": "true",
    width: 20,
    height: 20,
    "stroke-width": 1.65,
  }).outerHTML;
const locale = () =>
  location.pathname.startsWith("/pt/")
    ? "pt"
    : location.pathname.startsWith("/es/")
      ? "es"
      : "en";
let lang: Lang = locale(),
  view: View | undefined,
  failure: Label | undefined,
  showPins = true,
  popup = "",
  hidden = false;
let activeCamp: CampId = "judah";
let translatingCamp = false;
let hover: Id | CampId | undefined,
  focusBefore: HTMLElement | null = null;
const marks = {} as Record<Id, HTMLButtonElement>;
const t = (key: Label) => ui[key][lang];
const path = (id?: Id) => routes[lang] + (id ? "?object=" + id : "");
const btn = (
  action: string,
  label: string,
  image: IconNode | undefined,
  caption = "",
  active?: boolean,
) =>
  '<button data-action="' +
  action +
  '" aria-label="' +
  label +
  '" title="' +
  label +
  '" ' +
  (active === undefined ? "" : 'aria-pressed="' + active + '"') +
  ">" +
  (image ? icon(image) : "") +
  caption +
  "</button>";
const pieces = (list: string[]) =>
  '<div class="group">' + list.join("") + "</div>";
function header() {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
  $("h1").textContent = t("title");
  document.title =
    (view?.selected ? catalog[view.selected].name[lang] + " · " : "") +
    t("title") +
    " · Graphe";
  $("link[rel=canonical]").setAttribute(
    "href",
    "https://graphe.com.br" + routes[lang],
  );
  $("#ref").textContent = "Graphe   /   " + t("ex") + " 25–40";
  canvas.setAttribute("aria-label", t("orientation") + ". " + t("help"));
  tools.innerHTML =
    (view
      ? pieces([
          btn("day", t("day"), Sun, "", !view.night),
          btn("night", t("night"), Moon, "", view.night),
        ])
      : "") +
    btn(
      "language",
      t("language"),
      Globe,
      lang.toUpperCase() + icon(ChevronDown),
    ) +
    (view && document.fullscreenEnabled
      ? btn("full", t("full"), document.fullscreenElement ? Minimize : Maximize)
      : "");
}
function overlay() {
  if (!view) return;
  const id = view.selected;
  panel.hidden = !id;
  pins.hidden = !showPins || !!id;
  for (const k of ids) {
    const mark = marks[k];
    mark.ariaLabel = catalog[k].name[lang];
    mark.dataset.name = catalog[k].name[lang];
  }
  if (id) {
    const item = catalog[id];
    panel.innerHTML =
      '<div class="rail">' +
      btn("close", t("close"), X) +
      "</div><h2>" +
      item.name[lang] +
      '</h2><div class="reference">' +
      t("ex") +
      " " +
      item.ref +
      "</div>" +
      (item.size.length
        ? '<div class="measure">' +
          item.size.join(" × ") +
          " " +
          t("cubits") +
          "<div>" +
          meters(item.size, lang) +
          "</div>" +
          "<small>" +
          t("scale") +
          "</small></div>"
        : "") +
      "<p>" +
      item.description[lang] +
      "</p><h3>" +
      t("reconstruction") +
      "</h3><p>" +
      item.note[lang] +
      '</p><div class="rail">' +
      btn("prev", t("prev"), ChevronLeft) +
      "<span>" +
      (ids.indexOf(id) + 1) +
      " / " +
      ids.length +
      "</span>" +
      btn("next", t("next"), ChevronRight) +
      "</div>";
    panel.scrollTop = 0;
    panel.setAttribute("aria-label", item.name[lang]);
    footer.innerHTML = pieces([
      btn("out", t("zoom") + " −", Minus),
      "<span>" + icon(Rotate3D) + t("rotate") + "</span>",
      btn("in", t("zoom") + " +", Plus),
    ]);
  } else {
    footer.innerHTML =
      '<div class="browse">' +
      btn(
        "objects",
        t("objects"),
        BookOpen,
        "<span>" + t("objects") + "</span>",
      ) +
      btn("camps", t("camps"), Tent, "<span>" + t("camps") + "</span>") +
      "</div>" +
      pieces(
        modes.map(mode =>
          btn(
            mode,
            t(mode),
            icons[mode],
            "<span>" + t(mode) + "</span>",
            mode === view!.movement.mode,
          ),
        ),
      ) +
      '<div class="end">' +
      btn("reset", t("reset"), RotateCcw) +
      btn(
        "controls",
        t("controls"),
        Keyboard,
        "<span>" + t("controls") + "</span>",
      ) +
      "</div>";
  }
  touch.hidden = !!id;
  touch.innerHTML = [
    ["KeyW", ArrowUp],
    ["KeyA", ArrowLeft],
    ["KeyS", ArrowDown],
    ["KeyD", ArrowRight],
    ...(view.movement.mode === "fly"
      ? [
          ["KeyQ", Minus],
          ["KeyE", Plus],
        ]
      : []),
  ]
    .map(([code, img]) =>
      btn(
        String(code),
        t("move") + " " + String(code).slice(-1),
        img as IconNode,
      ),
    )
    .join("");
  document.body.classList.toggle("inspect", !!id);
  view.resize();
}
function draw() {
  header();
  if (!view) {
    status.hidden = false;
    status.innerHTML = failure
      ? "<h2>" +
        t(failure) +
        "</h2><p>" +
        t(failure === "gpu" ? "unsupported" : "recover") +
        "</p>" +
        btn("retry", t("retry"), RotateCcw, t("retry"))
      : '<div class="loader"></div>' + t("loading");
  } else {
    status.hidden = true;
    overlay();
  }
}
function hideTip() {
  hover = undefined;
  tip.hidden = true;
  canvas.style.cursor = "";
}
function campPanel() {
  const current = sideOf(activeCamp);
  const campButton = (id: CampId) =>
    btn(id, names[id][lang], undefined, names[id][lang], id === activeCamp);
  return (
    '<div class="rail"><h2>' +
    campTitle(activeCamp, lang) +
    "</h2>" +
    btn("dismiss", t("close"), X) +
    "</div>" +
    '<div class="reference">' +
    t("numbers") +
    " " +
    current.verses +
    "</div>" +
    sides
      .map(
        side =>
          "<section><h3>" +
          side.direction[lang] +
          "</h3><div>" +
          side.tribes.map(campButton).join("") +
          "</div></section>",
      )
      .join("") +
    "<section><h3>" +
    t("near") +
    " · " +
    current.direction[lang] +
    "</h3>" +
    campButton(current.near) +
    "</section>" +
    "<p>" +
    t("campNote") +
    "</p>"
  );
}
function select(id: Id | CampId) {
  if (!isCamp(id)) return inspect(id);
  activeCamp = id;
  if (hidden) toggleHide();
  if (popup === "camps") {
    hideTip();
    view?.landscape.highlight(activeCamp);
    pop.innerHTML = campPanel();
    pop
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  } else menu("camps");
}
function menu(key = "") {
  const prev = popup;
  popup = prev === key ? "" : key;
  pop.hidden = !popup;
  if (prev)
    document
      .querySelector('[data-action="' + prev + '"]')
      ?.setAttribute("aria-expanded", "false");
  if (prev === "camps") view?.landscape.highlight();
  if (!popup) return;
  view?.movement.stop();
  hideTip();
  pop.className = popup;
  const trigger = $('[data-action="' + popup + '"]');
  trigger.setAttribute("aria-expanded", "true");
  if (popup === "camps") {
    view?.landscape.highlight(activeCamp);
    pop.innerHTML = campPanel();
    pop.scrollTop = 0;
  } else if (popup === "language") {
    pop.innerHTML = (Object.keys(languages) as Lang[])
      .map(l =>
        btn(l, languages[l], l === lang ? Check : undefined, languages[l]),
      )
      .join("");
  } else {
    const content =
      popup === "objects"
        ? ids
            .map(id =>
              btn(
                id,
                catalog[id].name[lang],
                ArrowRight,
                catalog[id].name[lang],
              ),
            )
            .join("") +
          btn(
            "pins",
            t("showPins"),
            showPins ? Check : MapPin,
            t("showPins"),
            showPins,
          )
        : "<p>" +
          t("help") +
          "</p>" +
          (
            [
              ["move", "W A S D"],
              ["run", "Shift"],
              ["look", t("drag")],
              ["zoom", t("wheel")],
              ["inspect", "Space"],
              ["switch", "C"],
              ["fly", "F"],
              ["flyUp", "Q E"],
              ["objects", "M"],
              ["hide", "H"],
              ["stats", "P"],
            ] as [Label, string][]
          )
            .map(
              ([k, v]) =>
                '<div class="row">' + t(k) + "<kbd>" + v + "</kbd></div>",
            )
            .join("");
    pop.innerHTML =
      '<div class="rail"><h2>' +
      t(popup as Label) +
      "</h2>" +
      btn("dismiss", t("close"), X) +
      "</div>" +
      content;
  }
  pop.querySelector("button")?.focus();
}
function inspect(id?: Id, historyChange = true) {
  if (!view) return;
  if (hidden) toggleHide();
  menu();
  hideTip();
  if (!view.selected && id) focusBefore = document.activeElement as HTMLElement;
  if (id !== view.selected) view.inspect(id);
  if (historyChange) history.pushState(null, "", path(id));
  draw();
  const focus = id
    ? panel.querySelector("button")
    : focusBefore?.getClientRects().length
      ? focusBefore
      : canvas;
  focus?.focus();
}
function restore() {
  lang = locale();
  const id = new URLSearchParams(location.search).get("object");
  const valid = ids.find(item => item === id);
  inspect(valid, false);
  if (!view) {
    draw();
    return;
  }
  if (id && !valid) {
    status.textContent = t("unknown");
    status.hidden = false;
    setTimeout(() => {
      if (view) status.hidden = true;
    }, 2500);
  }
}
function toggleHide() {
  hidden = !hidden;
  document.body.classList.toggle("clean", hidden);
  hideTip();
  view?.resize();
}
function dispatch(action: string) {
  const origin = popup;
  if (isCamp(action)) return select(action);
  menu();
  if (action === "dismiss") {
    document
      .querySelector<HTMLButtonElement>('[data-action="' + origin + '"]')
      ?.focus();
    return;
  }
  if (action === "retry") return location.reload();
  if (
    action === "language" ||
    action === "controls" ||
    action === "objects" ||
    action === "camps"
  ) {
    translatingCamp = action === "language" && origin === "camps";
    if (origin !== action) menu(action);
    return;
  }
  if (Object.hasOwn(languages, action)) {
    lang = action as Lang;
    const url = new URL(location.href);
    url.pathname = routes[lang];
    history.pushState(null, "", url);
    draw();
    if (translatingCamp && view && !view.selected) menu("camps");
    else $("[data-action=language]").focus();
    translatingCamp = false;
    return;
  }
  if (!view) return;
  if (ids.includes(action as Id)) return inspect(action as Id);
  if (modes.includes(action as (typeof modes)[number])) {
    view.movement.switch(action as (typeof modes)[number]);
    canvas.focus();
  }
  if (action === "reset") {
    view.movement.reset();
    canvas.focus();
  }
  if (action === "pins") {
    showPins = !showPins;
    canvas.focus();
  }
  if (action === "day" || action === "night") {
    view.night = action === "night";
    try {
      localStorage.setItem("graphe.tabernacle.night", String(view.night));
    } catch {}
    header();
    canvas.focus();
    return;
  }
  if (action === "full") {
    void (
      document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
    ).catch(() => {});
    return;
  }
  if (action === "in" || action === "out") {
    view.zoom(action === "in" ? -180 : 180);
    return;
  }
  if (action === "close") return inspect();
  if (action === "next" || action === "prev")
    return inspect(
      ids[
        (ids.indexOf(view.selected!) +
          (action === "next" ? 1 : -1) +
          ids.length) %
          ids.length
      ],
    );
  overlay();
}
document.addEventListener("click", e => {
  const action = (e.target as Element).closest("button")?.dataset.action;
  if (action && !action.startsWith("Key")) dispatch(action);
});
document.addEventListener(
  "pointerdown",
  e => {
    if (
      popup &&
      !(popup === "camps" && e.target === canvas) &&
      !pop.contains(e.target as Node) &&
      !(e.target as Element).closest("button")
    ) {
      menu();
      e.stopPropagation();
    }
  },
  true,
);
window.addEventListener("popstate", restore);
document.addEventListener("fullscreenchange", header);
window.addEventListener("resize", () => view?.resize());
window.addEventListener("blur", () => view?.movement.stop());
window.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (popup) dispatch("dismiss");
    else if (hidden) toggleHide();
    else if (view?.selected) inspect();
    return;
  }
  if (popup && e.key === "Tab") {
    const choices = pop.querySelectorAll("button");
    const first = choices[0],
      last = choices[choices.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    }
    if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
    return;
  }
  if (!view || popup || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
  if (e.code === "KeyH" && !e.repeat) toggleHide();
  if (e.code === "KeyP" && !e.repeat) metrics.hidden = !metrics.hidden;
  hideTipIfMoving(e.code);
  if (view.selected) {
    if (e.code.startsWith("Arrow")) {
      e.preventDefault();
      view.look(
        e.code === "ArrowLeft" ? -10 : e.code === "ArrowRight" ? 10 : 0,
        e.code === "ArrowUp" ? -10 : e.code === "ArrowDown" ? 10 : 0,
      );
    }
    if (e.key === "+" || e.key === "-") view.zoom(e.key === "+" ? -80 : 80);
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) {
      const id =
        hover ??
        view.nearby() ??
        view.pick(innerWidth / 2, innerHeight / 2) ??
        ids.filter(k => !marks[k].hidden).sort((a, b) => dist(a) - dist(b))[0];
      if (id) select(id);
    }
    return;
  }
  if (e.code === "KeyM" && !e.repeat) {
    if (hidden) toggleHide();
    menu("objects");
    return;
  }
  const m = view.movement;
  if (/^(Key[WASDQE]|Arrow)/.test(e.code) && !view.selected) canvas.focus();
  if (e.code === "KeyC" && !e.repeat)
    dispatch(modes[(modes.indexOf(m.mode) + 1) % 3]);
  if (e.code === "KeyF" && !e.repeat)
    dispatch(m.mode === "fly" ? m.lastWalk : "fly");
  if (e.code.startsWith("Arrow")) e.preventDefault();
  m.keys.add(e.code);
});
function dist(id: Id) {
  const r = marks[id].getBoundingClientRect();
  return Math.hypot(r.x + 22 - innerWidth / 2, r.y + 22 - innerHeight / 2);
}
function hideTipIfMoving(code: string) {
  if (/^(Key[WASDQE]|Arrow)/.test(code)) hideTip();
}
window.addEventListener("keyup", e => view?.movement.keys.delete(e.code));
for (const id of ids) {
  const mark = document.createElement("button");
  mark.dataset.action = id;
  mark.hidden = true;
  marks[id] = mark;
  pins.append(mark);
}
touch.addEventListener("pointerdown", e => {
  const button = (e.target as Element).closest("button");
  if (!button) return;
  button.setPointerCapture(e.pointerId);
  view?.movement.keys.add(button.dataset.action!);
  button.onlostpointercapture = () =>
    view?.movement.keys.delete(button.dataset.action!);
});
const pointers = new Map<number, { x: number; y: number }>();
let moved = false,
  drag = 0,
  previousHover = 0;
canvas.onpointerdown = e => {
  if (!view) return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  drag = 0;
  moved = pointers.size > 1;
};
canvas.onpointermove = e => {
  if (!view || (popup && popup !== "camps")) return;
  const x = e.clientX,
    y = e.clientY,
    p = pointers.get(e.pointerId);
  if (p) {
    hideTip();
    const other = [...pointers.values()].find(k => k !== p);
    drag += Math.hypot(x - p.x, y - p.y);
    if (!moved && drag > 4) {
      moved = true;
      // The first pointer event can span a long distance. Ignore just the
      // initial dead zone, then let the frame loop ease in the remaining delta.
      const fraction = 4 / drag;
      p.x += (x - p.x) * fraction;
      p.y += (y - p.y) * fraction;
    }
    if (other)
      view.zoom(
        3 *
          (Math.hypot(p.x - other.x, p.y - other.y) -
            Math.hypot(x - other.x, y - other.y)),
      );
    else if (moved) view.look(x - p.x, y - p.y);
    p.x = x;
    p.y = y;
  } else if (
    e.pointerType === "mouse" &&
    !view.selected &&
    !hidden &&
    performance.now() - previousHover > 35
  ) {
    previousHover = performance.now();
    hover = view.pick(x, y);
    if (!hover) return hideTip();
    canvas.style.cursor = "pointer";
    tip.textContent = isCamp(hover)
      ? campTitle(hover, lang)
      : catalog[hover].name[lang];
    tip.hidden = false;
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 12, x + 14) + "px";
    tip.style.top = Math.max(8, y - 45) + "px";
  }
};
canvas.onpointerleave = hideTip;
canvas.onpointercancel = e => {
  pointers.delete(e.pointerId);
  moved = true;
};
canvas.onpointerup = e => {
  if (
    !view ||
    !pointers.delete(e.pointerId) ||
    moved ||
    (popup && popup !== "camps")
  )
    return;
  if (hidden) return toggleHide();
  if (view.selected) return;
  const id = view.pick(e.clientX, e.clientY);
  if (id) return select(id);
  if (popup === "camps") return menu();
  view.walk(e.clientX, e.clientY);
};
canvas.onwheel = e => {
  e.preventDefault();
  hideTip();
  view?.zoom(e.deltaY * (e.deltaMode ? 16 : 1));
};
function fail(reason: Label) {
  failure = reason;
  view = undefined;
  document.body.className = "error";
  hideTip();
  menu();
  draw();
}
async function start() {
  draw();
  if (!navigator.gpu) return fail("gpu");
  const adapter = await navigator.gpu
    .requestAdapter({ powerPreference: "high-performance" })
    .catch(() => null);
  if (!adapter) return fail("gpu");
  const device = await adapter.requestDevice().catch(() => null);
  if (!device) return fail("gpu");
  void device.lost.then(() => fail("lost"));
  const [T, { View }] = await Promise.all([
    import("three/webgpu"),
    import("./view.js"),
  ]);
  const backend = new T.WebGPUBackend({ canvas, device });
  const renderer = new T.Renderer(backend, { antialias: true, alpha: false });
  renderer.library = new T.StandardNodeLibrary();
  await renderer.init();
  if (failure) return;
  view = new View(renderer);
  try {
    view.night = localStorage.getItem("graphe.tabernacle.night") === "true";
  } catch {}
  restore();
  let last = 0,
    frames = 0,
    stamp = 0,
    frameId = 0;
  function animate(now: number) {
    if (!view || document.hidden) return;
    try {
      const dt = Math.min(0.07, (now - last) / 1000);
      last = now;
      view.frame(dt);
      if (!pins.hidden && !hidden) view.positionPins(marks);
      if (!view.selected && !hidden) {
        const bearing =
          ((Math.round((-view.camera.rotation.y * 180) / Math.PI) % 360) +
            360) %
          360;

        const text =
          ui.directions[lang].split(" ")[Math.round(bearing / 45) % 8] +
          "  " +
          bearing +
          "°";
        if (compass.textContent !== text) compass.textContent = text;
      }
      frames++;
      if (now - stamp > 600) {
        const info = renderer.info.render;
        metrics.textContent =
          Math.round((frames * 1000) / (now - stamp)) +
          " FPS · " +
          ((now - stamp) / frames).toFixed(1) +
          " ms · " +
          info.drawCalls +
          " draws · " +
          Math.round(info.triangles / 1000) +
          "k △ · ~" +
          Math.round(renderer.info.memory.total / 1048576) +
          " MiB";
        stamp = now;
        frames = 0;
      }
      if (!document.hidden) frameId = requestAnimationFrame(animate);
    } catch (e) {
      console.error(e);
      fail("failed");
    }
  }
  document.addEventListener("visibilitychange", () => {
    view?.movement.stop();
    cancelAnimationFrame(frameId);
    if (!document.hidden) {
      last = stamp = performance.now();
      frames = 0;
      frameId = requestAnimationFrame(animate);
    }
  });
  frameId = requestAnimationFrame(animate);
}
start().catch(e => {
  console.error(e);
  fail("failed");
});
