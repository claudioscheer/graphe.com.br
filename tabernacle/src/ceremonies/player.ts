import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide";
import { btn } from "../buttons.js";
import type { Lang } from "../text.js";
import { tr, type Beat, type Copy, type Lesson } from "./lessons.js";
import { Run } from "./run.js";
type Label = {
  who: Record<Lang, string>;
  doing: Record<Lang, string>;
  x: number;
  y: number;
};
// What one place brings to the player: its lessons, its names for people and
// places, and the notes that close each lesson.
export type Program<S extends Beat> = {
  lessons: Lesson<S>[];
  title: Copy;
  caveat: Copy;
  // The longer heading names who acts. The short one names the place.
  heading(step: S, lang: Lang): string;
  place(step: S, lang: Lang): string;
  cite(passage: string, lang: Lang): string;
  reading(lesson: Lesson<S>): Copy;
};
const copy = {
  close: tr("Close", "Fechar", "Cerrar"),
  offerings: tr(
    "Individual offerings",
    "Ofertas individuais",
    "Ofrendas individuales",
  ),
  daily: tr("Regular service", "Serviço regular", "Servicio regular"),
  special: tr("Sacred occasions", "Ocasiões sagradas", "Ocasiones sagradas"),
  watch: tr("Watch", "Assistir", "Ver"),
  choose: tr("Choose a lesson", "Escolha uma lição", "Elige una lección"),
  next: tr("Next step", "Próxima etapa", "Paso siguiente"),
  prev: tr("Previous step", "Etapa anterior", "Paso anterior"),
  pause: tr("Pause", "Pausar", "Pausar"),
  play: tr("Play", "Reproduzir", "Reproducir"),
  replay: tr("Replay", "Rever", "Repetir"),
  exit: tr("Exit", "Sair", "Salir"),
  read: tr("Read the lesson", "Ler a lição", "Leer la lección"),
  voice: tr("Read aloud", "Ouvir", "Escuchar"),
  noVoice: tr(
    "No local voice for this language",
    "Sem voz local para este idioma",
    "Sin voz local para este idioma",
  ),
  complete: tr("Lesson complete", "Fim da lição", "Fin de la lección"),
  christian: tr("Christian reading", "Leitura cristã", "Lectura cristiana"),
  compare: tr("Study notes", "Notas de estudo", "Notas de estudio"),
};
const synth = window.speechSynthesis;
function voice(lang: Lang) {
  return synth
    ?.getVoices()
    .find(
      v => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang,
    );
}
export class Player<S extends Beat> {
  private panel = document.getElementById("service")!;
  private reading = document.getElementById("reading")!;
  private previous = "";
  private spoken = "";
  private audio = false;
  private utterance?: SpeechSynthesisUtterance;
  private lang: Lang = "en";
  private page: Lesson<S>;
  private resume = false;
  private readonly signs = document.getElementById("people")!;
  private readonly chips: HTMLElement[] = [];
  bounds?: { top: number; bottom: number };
  private measure = () => {
    const title = this.panel.querySelector(".service-info");
    const card = this.panel.querySelector(".service-card");
    if (!title || !card || !this.reading.hidden) return;
    const top = title.getBoundingClientRect().bottom,
      bottom = card.getBoundingClientRect().top;
    // Frame the scene between the title and the caption when there is room.
    this.bounds = bottom - top > 120 ? { top, bottom } : undefined;
  };
  private layout = new ResizeObserver(this.measure);
  private bar?: HTMLElement;
  run?: Run<S>;
  constructor(private readonly program: Program<S>) {
    this.page = program.lessons[0];
    synth?.addEventListener("voiceschanged", () => {
      this.previous = "";
    });
  }
  trigger(lang: Lang) {
    return btn(
      "ceremonies",
      this.program.title[lang],
      Flame,
      this.program.title[lang],
    );
  }
  menu(lang: Lang) {
    const { lessons, title, caveat } = this.program;
    const select = lessons
      .flatMap((item, i) => {
        const start = item.group !== lessons[i - 1]?.group;
        const end = item.group !== lessons[i + 1]?.group;
        return (
          (start ? '<optgroup label="' + copy[item.group][lang] + '">' : "") +
          '<option value="' +
          item.id +
          '" ' +
          (item === this.page ? "selected" : "") +
          ">" +
          item.title[lang] +
          "</option>" +
          (end ? "</optgroup>" : "")
        );
      })
      .join("");
    return (
      '<div class="rail"><h2>' +
      title[lang] +
      "</h2>" +
      btn("dismiss", copy.close[lang], X) +
      "</div>" +
      (lessons.length > 1
        ? "<label>" +
          copy.choose[lang] +
          '<select id="lesson">' +
          select +
          "</select></label>"
        : "") +
      '<div class="lesson-meta">' +
      (lessons.length > 1 ? copy[this.page.group][lang] + " · " : "") +
      this.page.steps.length +
      " " +
      tr("steps", "etapas", "pasos")[lang] +
      "</div>" +
      "<p>" +
      this.page.steps[0].caption[lang] +
      "</p>" +
      '<div class="lesson-choices">' +
      btn("watch", copy.watch[lang], Play, copy.watch[lang]) +
      btn("transcript", copy.read[lang], BookOpen, copy.read[lang]) +
      "</div>" +
      "<small>" +
      caveat[lang] +
      "</small>"
    );
  }
  choose(id: string) {
    const { lessons } = this.program;
    this.page = lessons.find(l => l.id === id) ?? lessons[0];
  }
  start(index = 0) {
    this.close();
    this.run = new Run(this.page, index);
    this.previous = "";
    document.body.classList.add("ceremony");
    return this.run;
  }
  get lesson() {
    return this.page;
  }
  close() {
    this.stopVoice();
    this.resume = false;
    this.run = undefined;
    this.panel.innerHTML = "";
    this.signs.textContent = "";
    this.chips.length = 0;
    this.layout.disconnect();
    this.bounds = undefined;
    this.reading.hidden = true;
    document.body.classList.remove("ceremony", "reading");
  }
  private stopVoice() {
    if (this.utterance) synth.cancel();
    this.utterance = undefined;
    this.spoken = "";
  }
  private narrate() {
    const r = this.run;
    if (!r || !this.audio || !r.playing || r.ended) return;
    const key = this.lang + r.index;
    if (this.spoken === key) return;
    this.stopVoice();
    const selected = voice(this.lang);
    if (!selected) return;
    this.spoken = key;
    const u = new SpeechSynthesisUtterance(r.step.caption[this.lang]);
    u.lang = selected.lang;
    u.voice = selected;
    this.utterance = u;
    u.onend = u.onerror = () => {
      if (this.utterance === u) this.utterance = undefined;
    };
    synth.speak(u);
  }
  update(lang: Lang, dt: number) {
    const r = this.run;
    if (!r) return;
    if (this.lang !== lang) {
      this.lang = lang;
      this.stopVoice();
      if (!this.reading.hidden) this.read();
    }
    r.tick(dt, !!this.utterance);
    this.narrate();
    const key = [lang, r.index, r.playing, r.ended, this.audio].join();
    if (this.previous !== key) {
      this.previous = key;
      const t = (key: keyof typeof copy) => copy[key][lang];
      const step = r.step;
      const play = r.ended ? "replay" : r.playing ? "pause" : "play";
      const local = voice(lang);
      const focused = this.panel.contains(document.activeElement)
        ? (document.activeElement as HTMLElement).dataset.action
        : undefined;
      this.panel.innerHTML =
        '<div class="service-info"><span>' +
        r.lesson.title[lang] +
        "</span>" +
        btn("leave", t("exit"), X, t("exit")) +
        "</div>" +
        '<div class="service-card"><div class="byline"><strong>' +
        (r.ended
          ? t("complete")
          : r.index + 1 + " / " + r.lesson.steps.length) +
        "</strong> · " +
        this.program.cite(step.passage, lang) +
        "</div>" +
        "<h2>" +
        this.program.heading(step, lang) +
        '</h2><p aria-live="polite">' +
        step.caption[lang] +
        "</p>" +
        '<div class="chapters">' +
        r.lesson.steps
          .map(
            (s, i) =>
              '<button data-action="step-' +
              i +
              '" title="' +
              (i + 1) +
              ". " +
              this.program.place(s, lang) +
              '" aria-label="' +
              (i + 1) +
              ". " +
              this.program.place(s, lang) +
              '"' +
              (i === r.index ? ' aria-current="step"' : "") +
              '><i style="scale:' +
              (i < r.index || r.ended ? 1 : 0) +
              ' 1"></i></button>',
          )
          .join("") +
        '</div><div class="transport">' +
        btn("restart-lesson", t("replay"), RotateCcw) +
        btn("previous-step", t("prev"), ChevronLeft) +
        btn(
          "playback",
          t(play),
          r.ended ? RotateCcw : r.playing ? Pause : Play,
        ) +
        btn("next-step", t("next"), ChevronRight) +
        btn("read-lesson", t("read"), BookOpen) +
        btn(
          "narrate",
          local ? t("voice") : t("noVoice"),
          this.audio && local ? Volume2 : VolumeX,
          "",
          this.audio && !!local,
        ) +
        "</div></div>";
      this.bar = this.panel.querySelector('[aria-current="step"] i')!;
      this.layout.disconnect();
      this.layout.observe(this.panel);
      for (const child of this.panel.children) this.layout.observe(child);
      this.measure();
      const control = (name: string) =>
        this.panel.querySelector<HTMLButtonElement>(
          '[data-action="' + name + '"]',
        )!;
      control("previous-step").disabled = r.index === 0;
      control("narrate").disabled = !local;
      control("next-step").disabled = r.ended;
      if (focused) control(focused)?.focus({ preventScroll: true });
    }
    if (this.bar && !r.ended)
      this.bar.style.scale = r.fraction.toFixed(3) + " 1";
  }
  // Name everyone on stage and say what they are doing, above their heads.
  name(labels: Label[], lang: Lang) {
    const placed: { x: number; y: number; half: number }[] = [];
    const wide = innerWidth > 760;
    const tall = wide ? 50 : 44;
    const top = this.bounds?.top ?? 70,
      bottom = this.bounds?.bottom ?? innerHeight;
    // The nearest figure keeps its place. The others make room.
    const order = labels
      .filter(
        l => l.x > 8 && l.x < innerWidth - 8 && l.y > top - 60 && l.y < bottom,
      )
      .sort((a, b) => b.y - a.y);
    order.forEach((label, i) => {
      let chip = this.chips[i];
      if (!chip) {
        chip = document.createElement("div");
        chip.append(
          document.createElement("strong"),
          document.createElement("span"),
        );
        this.signs.append(chip);
        this.chips.push(chip);
      }
      const [who, doing] = chip.children;
      if (who.textContent !== label.who[lang])
        who.textContent = label.who[lang];
      if (doing.textContent !== label.doing[lang])
        doing.textContent = label.doing[lang];
      const letters = Math.max(
        label.who[lang].length,
        label.doing[lang].length,
      );
      const half = Math.min(wide ? 105 : 74, letters * (wide ? 3.6 : 3.1) + 15);
      const inside = (x: number) =>
        Math.max(half + 8, Math.min(innerWidth - half - 8, x));
      const ceiling = top + tall + 6;
      let x = inside(label.x),
        y = Math.max(ceiling, Math.min(bottom - 8, label.y));
      for (const p of placed) {
        const room = half + p.half + 5;
        if (Math.abs(p.x - x) >= room || Math.abs(p.y - y) >= tall) continue;
        // Step up, or aside when there is no room above.
        if (p.y - tall - 3 >= ceiling) y = p.y - tall - 3;
        else x = inside(p.x + (x < p.x ? -room : room));
      }
      placed.push({ x, y, half });
      chip.hidden = false;
      chip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
    });
    for (let i = order.length; i < this.chips.length; i++)
      this.chips[i].hidden = true;
  }
  command(action: string) {
    const run = this.run;
    if (!run) return;
    if (action.startsWith("step-")) {
      this.stopVoice();
      run.seek(Number(action.slice(5)));
      run.playing = true;
      return;
    }
    switch (action) {
      case "previous-step":
        if (run.index > 0) {
          this.stopVoice();
          run.seek(run.index - 1);
        }
        break;
      case "next-step":
        this.stopVoice();
        run.advance();
        break;
      case "playback":
        this.stopVoice();
        run.toggle();
        break;
      case "restart-lesson":
        this.stopVoice();
        run.seek(0);
        run.playing = true;
        break;
      case "narrate":
        this.audio = !this.audio;
        this.stopVoice();
        break;
      case "read-lesson":
        this.resume = run.playing;
        run.playing = false;
        this.stopVoice();
        this.read();
        this.reading.querySelector("button")?.focus();
        break;
      case "close-reading":
        this.reading.hidden = true;
        document.body.classList.remove("reading");
        run.playing = this.resume;
        break;
    }
  }
  suspend() {
    this.stopVoice();
  }
  private read() {
    const lang = this.lang,
      l = this.page;
    // A translation replaces the entire transcript. Keep the reader's place
    // even when the translated paragraphs wrap to different heights.
    const panel = this.reading;
    const expanded = !panel.hidden && panel.querySelector("details")?.open;
    const fraction =
      panel.scrollTop / Math.max(1, panel.scrollHeight - panel.clientHeight);
    this.reading.hidden = false;
    document.body.classList.add("reading");
    this.reading.innerHTML =
      '<div class="rail"><h2>' +
      l.title[lang] +
      "</h2>" +
      btn("close-reading", copy.close[lang], X) +
      "</div><ol>" +
      l.steps
        .map(
          (s, i) =>
            "<li " +
            (this.run?.index === i ? 'aria-current="step"' : "") +
            "><strong>" +
            this.program.heading(s, lang) +
            "</strong><br>" +
            s.caption[lang] +
            " <small>" +
            this.program.cite(s.passage, lang) +
            "</small></li>",
        )
        .join("") +
      "</ol><h3>" +
      copy.compare[lang] +
      "</h3><p>" +
      l.note[lang] +
      "</p><p>" +
      this.program.caveat[lang] +
      "</p><details><summary>" +
      copy.christian[lang] +
      "</summary><p>" +
      this.program.reading(l)[lang] +
      "</p></details>";
    if (expanded) panel.querySelector("details")!.open = true;
    panel.scrollTop = fraction * (panel.scrollHeight - panel.clientHeight);
  }
}
