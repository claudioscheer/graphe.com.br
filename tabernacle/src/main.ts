import {
  roles,
  families,
  occasions,
  readChoice,
  writeChoice,
  type Choice,
} from "./access.js";
import { words, roleName } from "./role-text.js";
import { btn, icon } from "./buttons.js";
import { rolePanel, roleNotice } from "./role-panel.js";
import {
  names,
  sides,
  sideOf,
  campTitle,
  isCamp,
  type CampId,
} from "./camps.js";
import {
  Sun,
  Moon,
  DoorOpen,
  LockKeyhole,
  Users,
  Globe,
  ChevronDown,
  Move,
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
import { rooms, sections, studyPlace, isPlace, type Place } from "./rooms.js";
import { Player } from "./ceremonies/player.js";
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
  moveByDrag = false,
  popup = "",
  hidden = false;
let activeCamp: CampId = "judah";
let translatingPanel = "";
let hover: Id | CampId | undefined,
  focusBefore: HTMLElement | null = null;
const marks = {} as Record<Id, HTMLButtonElement>;
const t = (key: Label) => ui[key][lang];
const player = new Player();
let priorNight = false;
let destination: Place = "courtyard";
function path(id?: Id) {
  const params = new URLSearchParams();
  if (destination !== "courtyard") params.set("place", destination);
  if (id) params.set("object", id);
  if (player.run) {
    params.set("ceremony", player.run.lesson.id);
    params.set("step", player.run.step.id);
    if (player.run.participant)
      params.set("participant", player.run.participant);
  }
  if (view) writeChoice(params, view.movement.access.choice);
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
  $("#ref").textContent = "Graphe   /   " + t("ex") + " 25–40";
  canvas.setAttribute("aria-label", t("orientation") + ". " + t("help"));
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
const layerLabels = ["linen", "goat", "ram", "skins"] as const;
const dimensions = $("#dimensions");
const w = (key: keyof typeof words) => words[key][lang];
function applyChoice(choice: Choice, stay = false) {
  if (!view) return;
  const m = view.movement;
  m.choose(choice);
  renderedPlace = "";
  destination = view.place;
  history.replaceState(null, "", path(view.selected));
  draw();
  if (stay) {
    pop.innerHTML = rolePanel(m, lang);
    pop
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  } else canvas.focus();
}
pop.addEventListener("change", event => {
  const control = event.target;
  if (!view || !(control instanceof HTMLSelectElement)) return;
  if (control.id === "assignment") return;
  if (control.id === "lesson") {
    player.choose(control.value);
    pop.innerHTML = player.menu(lang);
    $("#lesson").focus();
    return;
  }
  const choice = view.movement.access.choice;
  const occasion = occasions.find(key => key === control.value);
  const family = families.find(key => key === control.value);
  applyChoice(
    {
      ...choice,
      occasion: occasion ?? choice.occasion,
      family: family ?? choice.family,
    },
    true,
  );
  pop
    .querySelector("select#" + control.id)
    ?.scrollIntoView({ block: "nearest" });
  pop
    .querySelector<HTMLSelectElement>("select#" + control.id)
    ?.focus({ preventScroll: true });
});

let renderedPlace = "";
function locationInfo() {
  if (!view || view.selected || player.run) return;
  const place = view.place;
  // Keep a link to the current room after walking across a threshold.
  // Back and Forward should still follow explicit menu selections.
  if (place !== destination) {
    destination = place;
    history.replaceState(null, "", path());
  }
  const { x, y, z } = view.movement.observer;
  const approaching =
    place === "courtyard" && x >= -10 && x < -4 && Math.abs(z) < 5 && y < 9;
  const veil = place === "holy-place" && x < -25;
  const m = view.movement,
    a = m.access;
  const visitor = a.choice.role === "observer";
  const key = [
    lang,
    place,
    approaching,
    veil,
    m.mode,
    m.denial,
    m.relocated,
    a.task,
    a.canAct(m.feet),
    a.accepted,
  ].join();
  if (key === renderedPlace) return;
  renderedPlace = key;
  const title = roleName(a, lang);
  $("#roles").innerHTML = btn(
    "roles",
    w("roles"),
    Users,
    "<span>" +
      title +
      (!visitor || a.choice.occasion !== "ordinary"
        ? "<small>" + w(a.choice.occasion) + "</small>"
        : "") +
      "</span>" +
      icon(ChevronDown),
  );
  const caption = t(place === "courtyard" ? "sanctuary" : place);
  $("#places").innerHTML = btn(
    "places",
    caption,
    DoorOpen,
    caption + icon(ChevronDown),
  );
  const notice = $("#notice");
  notice.hidden = visitor && place === "courtyard" && !approaching;
  notice.classList.toggle("participant", !visitor && !view.section);
  dimensions.hidden = !view.section || view.section === "layers";
  if (view.section === "layers") {
    notice.innerHTML =
      t("layersNote") +
      '<div class="materials">' +
      layerLabels
        .map((name, i) =>
          btn(
            name,
            t(name),
            undefined,
            t(name),
            !view!.study.hiddenLayers.has(i),
          ),
        )
        .join("") +
      "</div>";
  } else if (view.section) {
    const lengths = view.section === "transverse" ? [10] : [10, 20];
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
    notice.textContent = t(`${view.section}Note`) + " · " + t("reconstructed");
  } else if (!visitor) {
    notice.innerHTML = roleNotice(m, lang);
  } else if (approaching)
    notice.innerHTML = btn("holy-place", t("enter"), DoorOpen, t("enter"));
  else if (!notice.hidden) {
    const restricted = veil || place === "most-holy-place";
    notice.innerHTML =
      "<strong>" +
      t("observer") +
      "</strong> · " +
      t(restricted ? "veilAccess" : "priests") +
      (veil
        ? btn("most-holy-place", t("beyond"), ArrowRight, t("beyond"))
        : "");
  }
}
function placeMenu() {
  const option = (place: Place) =>
    btn(
      place,
      t(place),
      view?.place === place
        ? Check
        : (place === "holy-place" || place === "most-holy-place") &&
            view?.movement.access.denied(place)
          ? LockKeyhole
          : undefined,
      t(place),
      view?.place === place,
    );
  return (
    '<div class="rail"><h2>' +
    t("sanctuary") +
    "</h2>" +
    btn("dismiss", t("close"), X) +
    "</div>" +
    rooms.map(option).join("") +
    btn(
      "light",
      t("studyLight"),
      view?.bright ? Check : Sun,
      t("studyLight"),
      view?.bright,
    ) +
    "<h3>" +
    t("study") +
    "</h3>" +
    sections.map(option).join("")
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
    const place = studyPlace(id);
    const reveal = t(view.lidOpen ? "cover" : "tablets");
    panel.innerHTML =
      '<div class="rail">' +
      (view.movement.access.choice.role !== "observer"
        ? "<span>" +
          roleName(view.movement.access, lang) +
          " · " +
          w("inspect") +
          "</span>"
        : "") +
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
          item.size.map(n => n.toLocaleString(lang)).join(" × ") +
          " " +
          t("cubits") +
          "<div>" +
          meters(item.size, lang) +
          "</div>" +
          "<small>" +
          t("scale") +
          "</small></div>"
        : "") +
      (place
        ? '<div class="study-actions">' +
          (id === "ark-of-the-covenant"
            ? btn("tablets", reveal, Eye, reveal)
            : "") +
          btn(
            place,
            t(place),
            DoorOpen,
            t(id === "tent-screen" ? "enter" : place),
          ) +
          "</div>"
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
      btn(
        "drag-move",
        t("dragMove"),
        Move,
        "<span>" + t("move") + "</span>",
        moveByDrag,
      ) +
      btn("reset", t("reset"), RotateCcw) +
      btn(
        "controls",
        t("controls"),
        Keyboard,
        "<span>" + t("controls") + "</span>",
      ) +
      "</div>";
  }
  canvas.classList.toggle("move", moveByDrag && !id && !view.section);
  touch.hidden = !!id || !!view.section;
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
  if (prev === "camps") view?.landscape.highlight();
  if (!popup) return;
  view?.movement.stop();
  hideTip();
  pop.className = popup;
  const trigger = $('[data-action="' + popup + '"]');
  trigger.setAttribute("aria-expanded", "true");
  if (popup === "ceremonies") {
    pop.innerHTML = player.menu(lang);
    pop.scrollTop = 0;
  } else if (popup === "roles" && view) {
    pop.innerHTML = rolePanel(view.movement, lang);
    pop.scrollTop = 0;
  } else if (popup === "places") {
    pop.innerHTML = placeMenu();
    pop.scrollTop = 0;
  } else if (popup === "camps") {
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
              ["dragMove", "Ctrl + " + t("drag")],
              ["zoom", t("wheel")],
              ["inspect", "Space"],
              ["switch", "C"],
              ["fly", "F"],
              ["flyUp", "Q E"],
              ["objects", "M"],
              ["roleKey", "R"],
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
  alignLanguageMenu();
  pop.querySelector("button")?.focus({ preventScroll: true });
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
function beginLesson(participant?: string, index = 0, push = true) {
  if (!view) return;
  if (!player.run) priorNight = view.night;
  view.night = player.lesson.id === "evening";
  view.play(player.start(participant, index));
  pointers.clear();
  hideTip();
  draw();
  player.update(lang, 0, 0);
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
let initializedRole = false;
function restore() {
  lang = locale();
  const params = new URLSearchParams(location.search);
  if (view && !initializedRole) {
    initializedRole = true;
    const choice = readChoice(params);
    if (choice.role !== "observer" || choice.occasion !== "ordinary")
      view.movement.choose(choice);
  }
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
      const who = params.get("participant") ?? undefined;
      if (
        player.run?.lesson === player.lesson &&
        player.run.index === index &&
        player.run.participant === who
      )
        return;
      return beginLesson(who, index, false);
    }
  }
  endLesson();
  const valid = ids.find(item => item === id);
  inspect(valid, false);
  if (view && location.search !== new URL(path(valid), location.origin).search)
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
  if (
    action === "watch" ||
    action === "participate" ||
    action === "transcript"
  ) {
    const who =
      action === "participate"
        ? $<HTMLSelectElement>("#assignment").value
        : undefined;
    menu();
    beginLesson(who);
    if (action === "transcript") player.command("read-lesson");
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
  if (view) {
    const m = view.movement;
    const role = roles.find(r => "as-" + r === action);
    const occasion = occasions.find(s => "scene-" + s === action);
    if (role || occasion || action === "restart") {
      const choice = m.access.choice;
      if (role === choice.role) return;
      return applyChoice(
        {
          ...choice,
          role: role ?? choice.role,
          occasion: occasion ?? choice.occasion,
        },
        origin === "roles",
      );
    }
    if (!view.selected && !view.section) {
      const { task, station } = m.access;
      if (
        action === "resume" ||
        (task && action === "act-" + task) ||
        (station && action === "go-" + station)
      ) {
        menu();
        if (action === "resume") m.switch(m.lastWalk);
        else if (task && action === "act-" + task) m.act(task);
        else if (station) m.station(station);
        renderedPlace = "";
        draw();
        canvas.focus();
        return;
      }
    }
  }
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
    action === "ceremonies" ||
    action === "language" ||
    action === "places" ||
    action === "roles" ||
    action === "controls" ||
    action === "objects" ||
    action === "camps"
  ) {
    translatingPanel =
      action === "language" &&
      (origin === "ceremonies" || origin === "camps" || origin === "roles")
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
    destination = view.movement.room;
    return inspect();
  }
  const layer = layerLabels.findIndex(name => name === action);
  if (layer >= 0 && view.section === "layers") {
    view.study.toggleLayer(layer);
    $("#notice [data-action=" + action + "]").setAttribute(
      "aria-pressed",
      String(!view.study.hiddenLayers.has(layer)),
    );
    return;
  }
  if (action === "drag-move") {
    moveByDrag = !moveByDrag;
    canvas.classList.toggle("move", moveByDrag);
    $('[data-action="drag-move"]').setAttribute(
      "aria-pressed",
      String(moveByDrag),
    );
    canvas.focus();
    return;
  }
  if (action === "light") {
    view.bright = !view.bright;
    canvas.focus();
    return;
  }
  if (action === "tablets") {
    view.toggleCover();
    const button = $('aside [data-action="tablets"]');
    const label = t(view.lidOpen ? "cover" : "tablets");
    button.title = button.ariaLabel = label;
    button.innerHTML = icon(Eye) + label;
    return;
  }
  if (ids.includes(action as Id)) return inspect(action as Id);
  if (modes.includes(action as (typeof modes)[number])) {
    view.movement.switch(action as (typeof modes)[number]);
    canvas.focus();
  }
  if (action === "reset") return visit("courtyard");
  if (action === "pins") {
    showPins = !showPins;
    canvas.focus();
  }
  if (action === "day" || action === "night") {
    view.night = action === "night";
    try {
      if (!player.run)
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
window.addEventListener("resize", () => {
  view?.resize();
  alignLanguageMenu();
});
window.addEventListener("blur", () => {
  pointers.clear();
  view?.movement.stop();
});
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
  if (
    view &&
    !view.selected &&
    !player.run &&
    e.code === "KeyR" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !e.repeat &&
    !(e.target instanceof HTMLSelectElement)
  ) {
    if (hidden) toggleHide();
    dispatch("roles");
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
  if (e.code === "Space" && e.target instanceof HTMLButtonElement) return;
  if (player.run) {
    if (!$("#reading").hidden) return;
    if (["KeyW", "KeyS", "ArrowUp", "ArrowDown"].includes(e.code)) {
      e.preventDefault();
      view.movement.keys.add(e.code);
    }
    const action =
      e.code === "Space"
        ? player.run.waiting
          ? "do-step"
          : "playback"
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
      if (view.section) {
        const hit = hover ?? view.pick(innerWidth / 2, innerHeight / 2);
        if (hit) select(hit);
        return;
      }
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
  if (view.section) {
    if (e.key === "+" || e.key === "-") view.zoom(e.key === "+" ? -100 : 100);
    if (e.code.startsWith("Arrow")) {
      e.preventDefault();
      view.look(
        e.code === "ArrowLeft" ? 30 : e.code === "ArrowRight" ? -30 : 0,
        e.code === "ArrowUp" ? 30 : e.code === "ArrowDown" ? -30 : 0,
      );
    }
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
type Pointer = {
  x: number;
  y: number;
  travel: boolean;
  dragging: boolean;
  pin?: Id;
};
const pointers = new Map<number, Pointer>();
let previousHover = 0;

function startPointer(e: PointerEvent) {
  if (!view || e.button !== 0 || (popup && popup !== "camps")) return;
  const pin = (e.target as Element).closest<HTMLButtonElement>("#pins button")
    ?.dataset.action as Id | undefined;
  canvas.focus();
  hideTip();
  canvas.setPointerCapture(e.pointerId);
  // Lock the operation for this gesture, even if Ctrl is released first.
  const travel =
    !player.run && !view.selected && !view.section && (moveByDrag || e.ctrlKey);
  const pinch = pointers.size > 0;
  if (pinch) for (const pointer of pointers.values()) pointer.dragging = true;
  pointers.set(e.pointerId, {
    x: e.clientX,
    y: e.clientY,
    travel,
    dragging: pinch,
    pin,
  });
}
canvas.onpointerdown = startPointer;
pins.onpointerdown = startPointer;
canvas.oncontextmenu = e => {
  if (e.ctrlKey) e.preventDefault();
};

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
    const fraction = 1 - 4 / distance;
    dx *= fraction;
    dy *= fraction;
  }
  if (other) {
    view.zoom(
      3 *
        (Math.hypot(p.x - other.x, p.y - other.y) -
          Math.hypot(x - other.x, y - other.y)),
    );
  } else if (p.travel) view.movement.translate(dx, dy);
  else view.look(dx, dy);
  p.x = x;
  p.y = y;
}
canvas.onpointermove = e => {
  if (!view || (popup && popup !== "camps")) return;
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
    tip.textContent = isCamp(hover)
      ? campTitle(hover, lang)
      : catalog[hover].name[lang];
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
  if (!popup || popup === "camps") dragPointer(p, e.clientX, e.clientY);
  pointers.delete(e.pointerId);
  if (p.dragging || (popup && popup !== "camps")) return;
  if (hidden) return toggleHide();
  if (view.selected) return;
  if (player.run) {
    if ($("#reading").hidden && player.run.waiting && !player.run.ready)
      player.command("do-step");
    return;
  }
  const id = p.pin ?? view.pick(e.clientX, e.clientY);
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
  let currentStep = "";
  function animate(now: number) {
    if (!view || document.hidden) return;
    try {
      const dt = Math.min(0.07, (now - last) / 1000);
      last = now;
      if (player.run) {
        const keys = view.movement.keys;
        const dir =
          Number(keys.has("ArrowUp") || keys.has("KeyW")) -
          Number(keys.has("ArrowDown") || keys.has("KeyS"));
        player.update(lang, dt, dir);
        if (player.run.step.id !== currentStep) {
          currentStep = player.run.step.id;
          history.replaceState(null, "", path());
        }
      }
      view.frame(dt);
      locationInfo();
      if (!dimensions.hidden && !hidden && !view.selected)
        view.study.positionRulers(dimensions);
      if (!player.run && !pins.hidden && !hidden) view.positionPins(marks);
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
    player.suspend();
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
