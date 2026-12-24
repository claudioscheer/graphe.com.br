import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  Landmark,
  Layers,
  MapPin,
  Maximize,
  Minimize,
  Minus,
  Moon,
  MousePointer2,
  Pickaxe,
  Plus,
  Rotate3D,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sun,
  Wand2,
  X,
} from "lucide";
import { loadScene } from "../assets.js";
import { btn, icon } from "../buttons.js";
import { Player, type Program } from "../ceremonies/player.js";
import { FrameClock, presets } from "../quality.js";
import { rooms } from "../rooms.js";
import { routes as tabernacle } from "../text.js";
import { dedication, type Moment } from "./lesson.js";
import { isPlace, roomOf, sections, type Place } from "./places.js";
import {
  background,
  catalog,
  cite,
  ids,
  meters,
  routes,
  sources,
  sourcesTitle,
  t as copy,
  ui,
  type Id,
  type Label,
  type Lang,
} from "./text.js";
import type { View } from "./view.js";

declare const __TEMPLE__: {
  scene: string;
  images: string[];
  figures: string;
  crowd: string;
};
const program: Program<Moment> = {
  lessons: [dedication],
  title: ui.dedication,
  caveat: copy(
    "The story is from the Bible. Clothes, faces, gestures and the look of the cloud and the fire are our reconstruction.",
    "A história é da Bíblia. Roupas, rostos, gestos e o aspecto da nuvem e do fogo são reconstrução nossa.",
    "La historia es de la Biblia. La ropa, los rostros, los gestos y el aspecto de la nube y del fuego son reconstrucción nuestra.",
  ),
  heading: (step, lang) => step.heading[lang],
  place: (step, lang) => step.heading[lang],
  cite,
  reading: () =>
    copy(
      "In John 2:19–21 Jesus speaks of the temple of his body. In Acts 7:47–50 Stephen recalls Solomon’s house and says that the Most High does not dwell in houses made by hands.",
      "Em João 2:19–21 Jesus fala do templo do seu corpo. Em Atos 7:47–50 Estêvão lembra a casa de Salomão e diz que o Altíssimo não habita em casas feitas por mãos humanas.",
      "En Juan 2:19–21 Jesús habla del templo de su cuerpo. En Hechos 7:47–50 Esteban recuerda la casa de Salomón y dice que el Altísimo no habita en casas hechas por manos.",
    ),
};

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
  roomBar = $("#rooms"),
  notice = $("#notice"),
  curtain = $("#curtain");
const languages = { pt: "Português", en: "English", es: "Español" };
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
let translatingPanel = "";
let hover: Id | undefined,
  focusBefore: HTMLElement | null = null;
const marks = {} as Record<Id, HTMLButtonElement>;
const t = (key: Label) => ui[key][lang];
const coarse = matchMedia("(pointer: coarse)").matches;
// The first visit opens with one line on how to move, until it is used.
let hint = !stored("moved");
function stored(key: string, value?: string) {
  try {
    const name = "graphe.temple." + key;
    if (value === undefined) return localStorage.getItem(name);
    localStorage.setItem(name, value);
  } catch {}
  return null;
}
function moved() {
  if (!hint) return;
  hint = false;
  stored("moved", "true");
  renderedPlace = "";
}
const player = new Player(program);
let priorNight = false;
let destination: Place = "courtyard";
function path(id?: Id) {
  const params = new URLSearchParams();
  if (destination !== "courtyard") params.set("place", destination);
  if (id) params.set("object", id);
  if (player.run) {
    params.set("ceremony", player.run.lesson.id);
    params.set("step", player.run.step.id);
  }
  return routes[lang] + (params.size ? "?" + params : "");
}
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
  $("#ref").innerHTML =
    "<span>Graphe &nbsp;/&nbsp; " +
    cite("1Ki 5–8", lang) +
    "</span>" +
    btn("about", t("aboutNotice"), undefined, t("subtitle"));
  canvas.setAttribute(
    "aria-label",
    t("title") + ". " + t(coarse ? "hintTouch" : "hint"),
  );
  $("#ceremonies").innerHTML = view ? player.trigger(lang) : "";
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
  alignLanguageMenu();
}
const dimensions = $("#dimensions");
let renderedPlace = "";
// The room buttons share the bottom bar while they fit between the others.
// Labels differ by language, so measure them instead of assuming a width.
function arrange() {
  const { classList } = document.body;
  classList.remove("stacked");
  if (roomBar.hidden) return;
  const middle = roomBar.getBoundingClientRect();
  const crowded = [...footer.children].some(side => {
    const box = side.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.bottom > middle.top &&
      box.top < middle.bottom &&
      box.right + 12 > middle.left &&
      box.left - 12 < middle.right
    );
  });
  classList.toggle("stacked", crowded);
}
void document.fonts?.ready.then(arrange);
function locationInfo() {
  if (!view || view.selected || player.run) return;
  const place = view.place;
  // Keep a link to the current room when panning across a threshold.
  // Back and Forward should still follow explicit menu selections.
  if (place !== destination) {
    destination = place;
    history.replaceState(null, "", path());
  }
  const key = [lang, place, hint].join();
  if (key === renderedPlace) return;
  renderedPlace = key;
  roomBar.innerHTML = rooms
    .map(room => btn(room, t(room), undefined, t(room), place === room))
    .join("");
  arrange();
  notice.hidden = place === "courtyard" && !hint;
  dimensions.hidden = !view.section;
  if (view.section) {
    // Porch, hall and inner room, from the sizes in 1 Kings 6.
    const lengths = view.section === "transverse" ? [20] : [20, 40, 10];
    dimensions.innerHTML = lengths
      .map(
        n =>
          "<div><span>" +
          n +
          " " +
          t("cubits") +
          " " +
          meters([n], lang) +
          "</span></div>",
      )
      .join("");
    view.study.positionRulers(dimensions);
    notice.textContent = t(`${view.section}Note`);
  } else if (place === "courtyard" && hint)
    notice.textContent = t(coarse ? "hintTouch" : "hint");
  else if (!notice.hidden)
    notice.textContent = t(
      place === "most-holy-place" ? "darkness" : "priests",
    );
}
function studyMenu() {
  return (
    '<div class="rail"><h2>' +
    t("study") +
    "</h2>" +
    btn("dismiss", t("close"), X) +
    "</div>" +
    sections
      .map(place =>
        btn(
          place,
          t(place),
          view?.place === place ? Check : undefined,
          t(place),
          view?.place === place,
        ),
      )
      .join("") +
    btn(
      "light",
      t("studyLight"),
      view?.bright ? Check : Sun,
      t("studyLight"),
      view?.bright,
    )
  );
}
function visit(place: Place) {
  if (!view) return;
  view.visit(place);
  destination = view.place;
  inspect();
  canvas.focus();
}
function overlay() {
  if (!view) return;
  const id = view.selected;
  panel.hidden = !id;
  pins.hidden = !showPins || !!id || !!view.section;
  document.body.classList.toggle("section", !!view.section);
  locationInfo();
  for (const k of ids) {
    const mark = marks[k];
    mark.ariaLabel = catalog[k].name[lang];
    mark.dataset.name = catalog[k].name[lang];
  }
  if (id) {
    const item = catalog[id];
    const room = roomOf(id);
    const part = (kind: "bible" | "history" | "choice", image: typeof Scale) =>
      '<section class="fact ' +
      kind +
      '"><h3>' +
      icon(image) +
      t(kind) +
      "</h3><p>" +
      item[kind][lang] +
      "</p></section>";
    panel.innerHTML =
      '<div class="rail">' +
      btn("close", t("close"), X) +
      "</div><h2>" +
      item.name[lang] +
      '</h2><div class="reference">' +
      cite(item.ref, lang) +
      "</div>" +
      (item.size.length
        ? '<div class="measure">' +
          item.size.map(n => n.toLocaleString(lang)).join(" × ") +
          " " +
          t("cubits") +
          "<div>" +
          meters(item.size, lang) +
          "</div><small>" +
          t("scale") +
          "</small></div>"
        : "") +
      (room === "courtyard"
        ? ""
        : '<div class="study-actions">' +
          btn(room, t(room), ArrowRight, t(room)) +
          "</div>") +
      part("bible", BookOpen) +
      part("history", Pickaxe) +
      part("choice", Wand2) +
      '<div class="rail">' +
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
  }
  if (id) {
    footer.innerHTML = pieces([
      btn("out", t("zoom") + " −", Minus),
      "<span>" + icon(Rotate3D) + t("rotate") + "</span>",
      btn("in", t("zoom") + " +", Plus),
    ]);
  } else if (view.section) {
    footer.innerHTML =
      btn(
        "objects",
        t("objects"),
        BookOpen,
        "<span>" + t("objects") + "</span>",
      ) +
      pieces([
        btn("out", t("zoom") + " −", Minus),
        btn("in", t("zoom") + " +", Plus),
      ]) +
      '<div class="end">' +
      btn("return", t("close"), X, "<span>" + t("close") + "</span>") +
      "</div>";
  } else {
    footer.innerHTML =
      '<div class="browse">' +
      btn(
        "objects",
        t("objects"),
        BookOpen,
        "<span>" + t("objects") + "</span>",
      ) +
      btn("about", t("about"), Landmark, "<span>" + t("about") + "</span>") +
      btn("study", t("study"), Layers, "<span>" + t("study") + "</span>") +
      "</div>" +
      '<div class="end">' +
      btn("out", t("zoom") + " −", Minus) +
      btn("in", t("zoom") + " +", Plus) +
      btn("reset", t("reset"), Home) +
      btn("quality", t("quality"), SlidersHorizontal) +
      btn("controls", t("controls"), MousePointer2) +
      "</div>";
  }
  roomBar.hidden = !!id || !!view.section;
  document.body.classList.toggle("inspect", !!id);
  arrange();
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
// What is known about the building, and where our picture of it comes from.
function aboutPanel() {
  return (
    '<div class="rail"><h2>' +
    t("about") +
    "</h2>" +
    btn("dismiss", t("close"), X) +
    "</div><p><strong>" +
    t("aboutNotice") +
    '</strong></p><ul class="key">' +
    (
      [
        ["bible", BookOpen],
        ["history", Pickaxe],
        ["choice", Wand2],
      ] as const
    )
      .map(
        ([kind, image]) =>
          '<li class="' + kind + '">' + icon(image) + t(kind) + "</li>",
      )
      .join("") +
    "</ul>" +
    background
      .map(
        ({ title, text }) =>
          "<h3>" + title[lang] + "</h3><p>" + text[lang] + "</p>",
      )
      .join("") +
    "<h3>" +
    sourcesTitle[lang] +
    '</h3><ul class="sources">' +
    sources.map(source => "<li>" + source + "</li>").join("") +
    '</ul><a href="' +
    tabernacle[lang] +
    '">' +
    t("tabernacle") +
    icon(ArrowRight) +
    "</a>"
  );
}
function alignLanguageMenu() {
  if (popup !== "language") return;
  const anchor = $('nav [data-action="language"]').getBoundingClientRect();
  pop.style.setProperty("--language-top", anchor.bottom + 9 + "px");
  pop.style.setProperty("--language-right", innerWidth - anchor.right + "px");
}
function menu(key = "") {
  const prev = popup;
  popup = prev === key ? "" : key;
  pop.hidden = !popup;
  if (prev)
    document
      .querySelector('[data-action="' + prev + '"]')
      ?.setAttribute("aria-expanded", "false");
  if (!popup) return;
  hideTip();
  pop.className = popup;
  const trigger = $('[data-action="' + popup + '"]');
  trigger.setAttribute("aria-expanded", "true");
  if (popup === "quality" && view) {
    pop.innerHTML =
      '<div class="rail"><h2>' +
      t("quality") +
      "</h2>" +
      btn("dismiss", t("close"), X) +
      "</div>" +
      presets
        .map(p =>
          btn(
            "quality-" + p,
            t(p),
            view!.quality.preset === p ? Check : undefined,
            t(p),
            view!.quality.preset === p,
          ),
        )
        .join("");
  } else if (popup === "ceremonies") {
    pop.innerHTML = player.menu(lang);
    void view?.prepareStage().catch(console.error);
    pop.scrollTop = 0;
  } else if (popup === "study") {
    pop.innerHTML = studyMenu();
  } else if (popup === "about") {
    pop.innerHTML = aboutPanel();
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
        : (
            (coarse
              ? [
                  ["lookAround", "drag"],
                  ["closer", "pinch"],
                  ["slide", "dragTwo"],
                  ["learn", "tap"],
                  ["goThere", "doubleTap"],
                ]
              : [
                  ["lookAround", "drag"],
                  ["closer", "scroll"],
                  ["slide", "dragRight"],
                  ["learn", "click"],
                  ["goThere", "double"],
                ]) as [Label, Label][]
          )
            .map(
              ([k, v]) =>
                '<div class="row">' + t(k) + "<kbd>" + t(v) + "</kbd></div>",
            )
            .join("") + (coarse ? "" : "<p>" + t("touchpad") + "</p>");
    pop.innerHTML =
      '<div class="rail"><h2>' +
      t(popup as Label) +
      "</h2>" +
      btn("dismiss", t("close"), X) +
      "</div>" +
      content;
  }
  alignLanguageMenu();
  pop.querySelector("button")?.focus({ preventScroll: true });
}
// The figures are fetched the first time someone needs them.
let request = 0;
async function fetching(work: Promise<void>) {
  const mine = ++request;
  const slow = setTimeout(() => {
    if (mine !== request) return;
    status.innerHTML = '<div class="loader"></div>' + t("figures");
    status.hidden = false;
  }, 180);
  try {
    await work;
  } finally {
    clearTimeout(slow);
    if (mine === request && view) status.hidden = true;
  }
  return mine === request && !!view;
}
function inspect(id?: Id, historyChange = true) {
  if (!view) return;
  if (hidden) toggleHide();
  menu();
  hideTip();
  request++;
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
async function beginLesson(index = 0, push = true) {
  if (!view) return;
  try {
    if (!(await fetching(view.prepareStage()))) return;
  } catch (error) {
    console.error(error);
    fail("failed");
    return;
  }
  if (!player.run) priorNight = view.night;
  view.night = false;
  view.play(player.start(index));
  pointers.clear();
  hideTip();
  draw();
  player.update(lang, 0);
  if (push) history.pushState(null, "", path());
  else history.replaceState(null, "", path());
  canvas.focus();
}
function endLesson() {
  if (!view || !player.run) return;
  player.close();
  view.play();
  view.night = priorNight;
  renderedPlace = "";
  pointers.clear();
}
function restore() {
  request++;
  lang = locale();
  const params = new URLSearchParams(location.search);
  const id = params.get("object");
  const target = params.get("place") ?? "courtyard";
  const next = isPlace(target) ? target : "courtyard";
  if (next !== destination) {
    view?.visit(next);
    destination = view?.place ?? next;
  }
  const ceremony = params.get("ceremony");
  if (view && ceremony && !view.section) {
    player.choose(ceremony);
    if (player.lesson.id === ceremony) {
      inspect(undefined, false);
      const index = Math.max(
        0,
        player.lesson.steps.findIndex(s => s.id === params.get("step")),
      );
      if (player.run?.lesson === player.lesson && player.run.index === index)
        return;
      return beginLesson(index, false);
    }
  }
  endLesson();
  const valid = ids.find(item => item === id);
  inspect(valid, false);
  if (view && location.search !== new URL(path(valid), location.href).search)
    history.replaceState(null, "", path(valid));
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
  if (action === "watch" || action === "transcript") {
    menu();
    void beginLesson().then(() => {
      if (action === "transcript" && player.run) player.command("read-lesson");
    });
    return;
  }
  if (
    player.run &&
    !["language", "dismiss", "full", "day", "night"].includes(action) &&
    !Object.hasOwn(languages, action)
  ) {
    menu();
    if (action === "leave") {
      endLesson();
      history.pushState(null, "", path());
      draw();
    } else player.command(action);
    if ($("#reading").hidden) canvas.focus();
    return;
  }
  menu();
  if (action === "dismiss") {
    document
      .querySelector<HTMLButtonElement>('[data-action="' + origin + '"]')
      ?.focus();
    return;
  }
  if (action === "retry") return location.reload();
  if (
    action === "ceremonies" ||
    action === "language" ||
    action === "quality" ||
    action === "study" ||
    action === "controls" ||
    action === "objects" ||
    action === "about"
  ) {
    translatingPanel =
      action === "language" && (origin === "ceremonies" || origin === "about")
        ? origin
        : "";
    if (origin !== action) menu(action);
    return;
  }
  if (Object.hasOwn(languages, action)) {
    lang = action as Lang;
    const url = new URL(location.href);
    url.pathname = routes[lang];
    history.pushState(null, "", url);
    draw();
    if (translatingPanel && view && !view.selected) menu(translatingPanel);
    else $("[data-action=language]").focus();
    translatingPanel = "";
    return;
  }
  if (!view) return;
  if (isPlace(action)) return visit(action);
  if (action === "return") {
    view.section = undefined;
    destination = view.room;
    return inspect();
  }
  const preset = presets.find(p => "quality-" + p === action);
  if (preset) {
    view.setQuality(preset);
    stored("quality", preset);
    canvas.focus();
    return;
  }
  if (action === "light") {
    view.bright = !view.bright;
    canvas.focus();
    return;
  }
  if (ids.includes(action as Id)) return inspect(action as Id);
  if (action === "reset") return visit("courtyard");
  if (action === "pins") {
    showPins = !showPins;
    canvas.focus();
  }
  if (action === "day" || action === "night") {
    view.night = action === "night";
    if (!player.run) stored("night", String(view.night));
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
  if (view.selected && (action === "next" || action === "prev"))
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
  if (action) dispatch(action);
});
document.addEventListener(
  "pointerdown",
  e => {
    if (
      popup &&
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
window.addEventListener("resize", () => {
  view?.resize();
  alignLanguageMenu();
  arrange();
});
window.addEventListener("blur", () => pointers.clear());
window.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    if (popup) dispatch("dismiss");
    else if (player.run)
      dispatch($("#reading").hidden ? "leave" : "close-reading");
    else if (hidden) toggleHide();
    else if (view?.selected) inspect();
    else if (view?.section) dispatch("return");
    return;
  }
  if (popup && e.key === "Tab") {
    const choices = pop.querySelectorAll<HTMLElement>("button,select");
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
  if (player.run) {
    if (
      !$("#reading").hidden ||
      (e.code === "Space" && e.target instanceof HTMLButtonElement)
    )
      return;
    const action =
      e.code === "Space"
        ? "playback"
        : e.code === "ArrowLeft"
          ? "previous-step"
          : e.code === "ArrowRight"
            ? "next-step"
            : "";
    if (action) {
      e.preventDefault();
      if (!e.repeat) dispatch(action);
    }
    return;
  }
  if (e.code === "KeyH" && !e.repeat) toggleHide();
  if (e.code === "KeyP" && !e.repeat) metrics.hidden = !metrics.hidden;
  // The keyboard mirrors the mouse, for people who need it.
  const side = Number(e.code === "ArrowRight") - Number(e.code === "ArrowLeft");
  const rise = Number(e.code === "ArrowDown") - Number(e.code === "ArrowUp");
  if (side || rise) {
    e.preventDefault();
    hideTip();
    moved();
    const reach = view.selected ? 10 : view.section ? -30 : 26;
    view.look(side * reach, rise * reach);
  }
  if (e.key === "+" || e.key === "=" || e.key === "-") {
    moved();
    view.zoom(e.key === "-" ? 120 : -120);
  }
});
for (const id of ids) {
  const mark = document.createElement("button");
  mark.dataset.action = id;
  mark.hidden = true;
  marks[id] = mark;
  pins.append(mark);
}
type Pointer = {
  x: number;
  y: number;
  slide: boolean;
  dragging: boolean;
  pin?: Id;
};
const pointers = new Map<number, Pointer>();
let previousHover = 0;

function startPointer(e: PointerEvent) {
  if (!view || e.button > 2 || popup) return;
  const pin = (e.target as Element).closest<HTMLButtonElement>("#pins button")
    ?.dataset.action as Id | undefined;
  canvas.focus();
  hideTip();
  canvas.setPointerCapture(e.pointerId);
  const slide = e.button > 0 || e.shiftKey;
  const pinch = pointers.size > 0;
  if (pinch) for (const pointer of pointers.values()) pointer.dragging = true;
  pointers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    slide,
    dragging: pinch,
    pin,
  });
}
canvas.onpointerdown = startPointer;
pins.onpointerdown = startPointer;
canvas.oncontextmenu = pins.oncontextmenu = e => e.preventDefault();
let tap: { x: number; y: number; time: number } | undefined;
const free = () => !!view && !view.section && !view.selected && !player.run;
const slide = (x: number, y: number, dx: number, dy: number) =>
  view!.explorer.pan(x, y, dx, dy, innerWidth, innerHeight);
function dragPointer(p: Pointer, x: number, y: number) {
  if (!view) return;
  const other = [...pointers.values()].find(k => k !== p);
  let dx = x - p.x,
    dy = y - p.y;
  if (!p.dragging) {
    // Measure from the press, so tiny back-and-forth jitter stays a click.
    const distance = Math.hypot(dx, dy);
    if (distance <= 4) return;
    p.dragging = true;
    moved();
    const fraction = 1 - 4 / distance;
    dx *= fraction;
    dy *= fraction;
  }
  if (other) {
    // Two fingers slide, pinch and twist at once.
    const angle =
      Math.atan2(y - other.y, x - other.x) -
      Math.atan2(p.y - other.y, p.x - other.x);
    const cx = (x + other.x) / 2,
      cy = (y + other.y) / 2;
    if (free()) slide(cx, cy, dx / 2, dy / 2);
    view.look(Math.atan2(Math.sin(angle), Math.cos(angle)) * -190, 0);
    view.zoom(
      3 *
        (Math.hypot(p.x - other.x, p.y - other.y) -
          Math.hypot(x - other.x, y - other.y)),
      cx,
      cy,
    );
  } else if (p.slide && free()) slide(x, y, dx, dy);
  else view.look(dx, dy);
  p.x = x;
  p.y = y;
}
canvas.onpointermove = e => {
  if (!view || popup) return;
  const x = e.clientX,
    y = e.clientY,
    p = pointers.get(e.pointerId);
  if (p) {
    dragPointer(p, x, y);
  } else if (
    !player.run &&
    e.pointerType === "mouse" &&
    !view.selected &&
    !hidden &&
    performance.now() - previousHover > 35
  ) {
    previousHover = performance.now();
    hover = view.pick(x, y);
    if (!hover) return hideTip();
    canvas.style.cursor = "pointer";
    tip.textContent = catalog[hover].name[lang];
    tip.hidden = false;
    tip.style.left = Math.min(innerWidth - tip.offsetWidth - 12, x + 14) + "px";
    tip.style.top = Math.max(8, y - 45) + "px";
  }
};
canvas.onpointerleave = hideTip;
canvas.onlostpointercapture = canvas.onpointercancel = e => {
  pointers.delete(e.pointerId);
};
canvas.onpointerup = e => {
  const p = pointers.get(e.pointerId);
  if (!view || !p) return;
  if (!popup) dragPointer(p, e.clientX, e.clientY);
  pointers.delete(e.pointerId);
  if (p.slide || p.dragging || popup) {
    tap = undefined;
    return;
  }
  if (hidden) return toggleHide();
  if (view.selected) return;
  if (player.run) {
    if ($("#reading").hidden) player.command("playback");
    return;
  }
  const id = p.pin ?? view.pick(e.clientX, e.clientY);
  if (id) {
    tap = undefined;
    return inspect(id);
  }
  const { clientX: x, clientY: y, timeStamp: time } = e;
  if (tap && time - tap.time < 400 && Math.hypot(x - tap.x, y - tap.y) < 18) {
    tap = undefined;
    moved();
    view.approach(x, y);
  } else tap = { x, y, time };
};
// A mouse wheel, two fingers on a touchpad and a pinch all arrive here.
function wheel(e: WheelEvent) {
  e.preventDefault();
  if (!view || popup) return;
  hideTip();
  moved();
  const line = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
  const dx = e.deltaX * line,
    dy = e.deltaY * line;
  const pinch = e.ctrlKey && Math.abs(dy) < 60;
  // Sideways travel turns the view. Follow whichever direction leads.
  if (!e.ctrlKey && Math.abs(dx) > Math.abs(dy) * 1.15)
    view.look(-dx * 0.55, 0);
  else view.zoom(dy * (pinch ? 6 : 1), e.clientX, e.clientY);
}
canvas.addEventListener("wheel", wheel, { passive: false });
pins.addEventListener("wheel", wheel, { passive: false });
// Safari on a Mac reports a pinch as a gesture instead.
let gesture = 1;
for (const name of ["gesturestart", "gesturechange"])
  canvas.addEventListener(name, event => {
    event.preventDefault();
    const { scale, clientX, clientY } = event as MouseEvent & { scale: number };
    if (coarse) return;
    if (name === "gesturechange" && view && scale > 0) {
      moved();
      view.zoom(-Math.log(scale / gesture) * 600, clientX, clientY);
    }
    gesture = scale;
  });
function fail(reason: Label) {
  player.close();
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
  const [renderer, { View }, assets] = await Promise.all([
    import("three/webgpu").then(async T => {
      const backend = new T.WebGPUBackend({ canvas, device });
      const renderer = new T.Renderer(backend, {
        antialias: true,
        alpha: false,
      });
      renderer.library = new T.StandardNodeLibrary();
      await renderer.init();
      return renderer;
    }),
    import("./view.js"),
    loadScene(__TEMPLE__),
  ]);
  if (failure) return;
  view = new View(renderer, assets, __TEMPLE__);
  const quality = stored("quality");
  const preset = presets.find(p => p === quality);
  if (preset) view.setQuality(preset);
  view.night = stored("night") === "true";
  restore();
  const clock = new FrameClock();
  let awakeUntil = 0,
    dirty = true;
  const wake = () => {
    awakeUntil = performance.now() + 260;
    dirty = true;
    if (!frameId && view && !document.hidden)
      frameId = requestAnimationFrame(animate);
  };
  for (const name of [
    "keydown",
    "click",
    "pointerdown",
    "wheel",
    "resize",
    "popstate",
    "fullscreenchange",
  ])
    window.addEventListener(name, wake, true);
  window.addEventListener(
    "pointermove",
    event => {
      if (event.buttons) wake();
    },
    true,
  );
  let frames = 0,
    stamp = 0,
    frameId = 0;
  let currentStep = "",
    jumps = 0;
  function animate(now: number) {
    if (!view || document.hidden) return;
    try {
      const active = view.active || player.run?.playing || now < awakeUntil;
      const rate = view.still && !dirty ? 0 : active ? 30 : 15;
      const dt = clock.next(now, rate);
      if (dt === undefined) {
        // A settled inspection sleeps until the next input or resize.
        frameId = rate ? requestAnimationFrame(animate) : 0;
        return;
      }
      dirty = false;
      if (
        rate === 30 &&
        !view.selected &&
        !view.section &&
        dt > 0 &&
        view.quality.sample(dt * 1000)
      )
        view.resize();
      if (player.run) {
        player.update(lang, dt);
        if (player.run.step.id !== currentStep) {
          currentStep = player.run.step.id;
          history.replaceState(null, "", path());
        }
      }
      view.frame(dt, player.bounds, !!active);
      if (player.run && !hidden) player.name(view.labels(), lang);
      if (view.jumps !== jumps) {
        // A short fade joins two distant places.
        jumps = view.jumps;
        curtain.classList.remove("rise");
        void curtain.offsetWidth;
        curtain.classList.add("rise");
      }
      locationInfo();
      if (!dimensions.hidden && !hidden && !view.selected)
        view.study.positionRulers(dimensions);
      if (!player.run && !pins.hidden && !hidden) view.positionPins(marks);
      if (!view.selected && !hidden) {
        const { bearing } = view.explorer;
        const text =
          ui.directions[lang].split(" ")[Math.round(bearing / 45) % 8] +
          "  " +
          bearing +
          "°";
        if (compass.textContent !== text) compass.textContent = text;
      }
      frames++;
      if (view.still) {
        metrics.textContent = "0 FPS";
        frames = 0;
        stamp = now;
      } else if (now - stamp > 600) {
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
    player.suspend();
    cancelAnimationFrame(frameId);
    frameId = 0;
    if (!document.hidden) {
      clock.reset();
      wake();
      stamp = performance.now();
      frames = 0;
    }
  });
  frameId = requestAnimationFrame(animate);
  // Fetch the people while the visitor looks around.
  setTimeout(() => void view?.prepareVisitors().catch(() => {}), 2500);
}
start().catch(e => {
  console.error(e);
  fail("failed");
});
