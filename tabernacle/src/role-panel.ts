import { Check, RotateCcw, Eye, LockKeyhole, ArrowRight, X } from "lucide";
import { btn, icon } from "./buttons.js";
import { words, guidance, lesson } from "./role-text.js";
import { names } from "./camps.js";
import { roles, families, occasions } from "./access.js";
import { ui, catalog, type Lang } from "./text.js";
import type { Movement } from "./movement.js";

function roleActions(m: Movement, lang: Lang) {
  const w = (key: keyof typeof words) => words[key][lang];
  const a = m.access;
  const { task, station } = a;
  const next = (key: string, caption: string) =>
    btn(key, caption, ArrowRight, caption);
  if (m.mode === "fly") return next("resume", w("walk"));
  if (m.denial === "veil" && a.choice.role === "high-priest")
    return next("scene-atonement", w("atonement"));
  if (task && station) {
    if (a.canAct(m.feet)) return next("act-" + task, w(task));
    return next("go-" + station, w(station));
  }
  if (a.presented) return next("as-priest", w("handoff"));
  if (a.choice.role === "moses" && a.denied("holy-place") === "mosesLimit")
    return next("scene-meeting", w("meeting"));
  if (a.choice.role === "levite" && a.choice.occasion === "wrapping")
    return next("scene-loads", w("loads"));
  if (m.room === "courtyard" && !a.denied("holy-place"))
    return next("holy-place", ui.enter[lang]);
  if (m.room === "holy-place" && !a.denied("most-holy-place"))
    return next("most-holy-place", ui.beyond[lang]);
  return "";
}
export function rolePanel(m: Movement, lang: Lang) {
  const w = (key: keyof typeof words) => words[key][lang];
  const a = m.access;
  const { role, occasion, family } = a.choice;
  const text = guidance(lesson(a), lang);
  const line = (zone: "basin" | "altar" | "holy-place" | "most-holy-place") => {
    const reason = a.denied(zone);
    const description =
      role === "observer"
        ? w("inspect")
        : reason
          ? reason === "wash"
            ? w("wash")
            : w("restricted")
          : w("open");
    return (
      '<div class="rule">' +
      (zone === "altar"
        ? w("altar")
        : zone === "basin"
          ? catalog["bronze-basin"].name[lang]
          : ui[zone][lang]) +
      "<span>" +
      icon(reason ? LockKeyhole : Check) +
      description +
      "</span></div>"
    );
  };
  const option = (key: string, caption: string, selected: boolean) =>
    '<option value="' +
    key +
    '" ' +
    (selected ? "selected" : "") +
    ">" +
    caption +
    "</option>";
  return (
    '<div class="rail"><h2>' +
    w("roles") +
    "</h2>" +
    btn("dismiss", ui.close[lang], X) +
    "</div>" +
    '<div class="roster">' +
    roles.map(r => btn("as-" + r, w(r), undefined, w(r), role === r)).join("") +
    "</div>" +
    (role === "levite"
      ? "<label>" +
        w("family") +
        '<select id="family">' +
        families.map(f => option(f, names[f][lang], family === f)).join("") +
        "</select></label>"
      : "") +
    "<label>" +
    w("occasion") +
    '<select id="occasion">' +
    occasions.map(s => option(s, w(s), occasion === s)).join("") +
    "</select></label>" +
    '<div class="rights"><div class="rule">' +
    ui.courtyard[lang] +
    "<span>" +
    icon(Check) +
    w("open") +
    "</span></div>" +
    line("basin") +
    line("altar") +
    line("holy-place") +
    line("most-holy-place") +
    "</div>" +
    "<p>" +
    text.text +
    " <strong>" +
    text.reference +
    "</strong></p>" +
    (role === "levite" && occasion !== "loads"
      ? "<p>" +
        guidance(family, lang).text +
        " <strong>" +
        guidance(family, lang).reference +
        "</strong></p>"
      : "") +
    "<small>" +
    w("rule") +
    '</small><div class="rail">' +
    (role !== "observer"
      ? btn("restart", w("restart"), RotateCcw, w("restart"))
      : "") +
    btn("dismiss", w("continue"), ArrowRight, w("continue")) +
    "</div>"
  );
}
export function roleNotice(m: Movement, lang: Lang) {
  const w = (key: keyof typeof words) => words[key][lang];
  const a = m.access;
  const explaining = m.denial;
  const text = guidance(explaining ?? lesson(a), lang);
  const next = roleActions(m, lang);
  const observe = explaining
    ? btn("as-observer", w("observer"), Eye, w("observer"))
    : "";
  return (
    '<div class="explanation"><strong>' +
    (m.relocated
      ? w("relocated") + " "
      : a.accepted
        ? w("accepted") + " "
        : "") +
    (m.mode === "fly" ? w("aerial") + " · " : "") +
    text.reference +
    "</strong> " +
    text.text +
    "</div>" +
    (next || observe ? '<div class="routes">' + next + observe + "</div>" : "")
  );
}
