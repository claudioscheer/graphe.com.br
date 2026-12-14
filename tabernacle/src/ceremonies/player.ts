import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Footprints,
} from "lucide";
import { btn } from "../buttons.js";
import { catalog, ui, type Lang } from "../text.js";
import { words } from "../role-text.js";
import {
  lessons,
  tr,
  type Actor,
  type Lesson,
  type Site,
  type Visual,
} from "./lessons.js";
import { Run } from "./run.js";
const copy = {
  ceremonies: tr("Ceremonies", "Cerimônias", "Ceremonias"),
  offerings: tr(
    "Individual offerings",
    "Ofertas individuais",
    "Ofrendas individuales",
  ),
  daily: tr("Regular service", "Serviço regular", "Servicio regular"),
  special: tr("Sacred occasions", "Ocasiões sagradas", "Ocasiones sagradas"),
  watch: tr("Watch", "Assistir", "Ver"),
  join: tr("Participate", "Participar", "Participar"),
  choose: tr("Choose a lesson", "Escolha uma lição", "Elige una lección"),
  who: tr("Your role", "Seu papel", "Tu rol"),
  caveat: tr(
    "Captions describe the sacrifices. The camera turns away from graphic moments. Positions and timing are reconstructed.",
    "As legendas descrevem os sacrifícios. A câmera desvia nas cenas mais fortes. As posições e a duração são estimativas.",
    "Los subtítulos describen los sacrificios. La cámara se aparta en los momentos gráficos. Las posiciones y los tiempos son estimaciones.",
  ),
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
  walk: tr("Walk to the mark", "Ir até a marca", "Ir a la marca"),
  confirm: tr("Perform action", "Realizar ação", "Realizar acción"),
  moving: tr("Walking…", "A caminho…", "En camino…"),
  yourTurn: tr("Your turn", "Sua vez", "Tu turno"),
  complete: tr("Lesson complete", "Fim da lição", "Fin de la lección"),
  christian: tr("Christian reading", "Leitura cristã", "Lectura cristiana"),
  compare: tr("Study notes", "Notas de estudo", "Notas de estudio"),
  connection: tr(
    "Hebrews 10:1–14 places Israel’s repeated sacrifices alongside Jesus’ offering of himself once for all.",
    "Hebreus 10:1–14 relaciona os sacrifícios repetidos de Israel à entrega de Jesus, feita uma vez por todas.",
    "Hebreos 10:1–14 relaciona los sacrificios repetidos de Israel con la entrega de Jesús, hecha una vez para siempre.",
  ),
  annual: tr(
    "Hebrews 9:6–14, 23–28 compares the high priest’s annual entry with Christ’s entry into the heavenly sanctuary by his own blood.",
    "Hebreus 9:6–14, 23–28 compara a entrada anual do sumo sacerdote com a entrada de Cristo no santuário celestial pelo próprio sangue.",
    "Hebreos 9:6–14, 23–28 compara la entrada anual del sumo sacerdote con la entrada de Cristo en el santuario celestial por su propia sangre.",
  ),
  tent: tr(
    "Hebrews 8:1–6 describes Jesus as high priest in the heavenly sanctuary and relates the earthly tent to the pattern shown to Moses.",
    "Hebreus 8:1–6 apresenta Jesus como sumo sacerdote no santuário celestial e relaciona a tenda terrena ao modelo mostrado a Moisés.",
    "Hebreos 8:1–6 presenta a Jesús como sumo sacerdote en el santuario celestial y relaciona la tienda terrenal con el modelo mostrado a Moisés.",
  ),
};
const tasks: Partial<Record<Visual, ReturnType<typeof tr>>> = {
  lay: tr("Lay a hand", "Colocar a mão", "Poner la mano"),
  wash: tr("Wash hands and feet", "Lavar mãos e pés", "Lavar manos y pies"),
  lots: tr("Cast lots", "Lançar sortes", "Echar suertes"),
  confess: tr(
    "Confess the sins",
    "Confessar os pecados",
    "Confesar los pecados",
  ),
  send: tr("Lead the goat away", "Conduzir o bode", "Conducir al macho cabrío"),
  bless: tr("Bless the people", "Abençoar o povo", "Bendecir al pueblo"),
  ash: tr("Gather ashes", "Recolher as cinzas", "Recoger las cenizas"),
  remove: tr(
    "Finish outside camp",
    "Concluir fora do acampamento",
    "Terminar fuera del campamento",
  ),
  payment: tr(
    "Make restitution",
    "Fazer a restituição",
    "Hacer la restitución",
  ),
  oil: tr("Tend the lamps", "Cuidar das lâmpadas", "Cuidar las lámparas"),
  wine: tr("Pour the wine", "Derramar o vinho", "Derramar el vino"),
  meal: tr("Share the meal", "Partilhar a refeição", "Compartir la comida"),
  bull: tr("Present the bull", "Apresentar o novilho", "Presentar el novillo"),
  lamb: tr("Present the sheep", "Apresentar a ovelha", "Presentar la oveja"),
  ram: tr("Present the ram", "Apresentar o carneiro", "Presentar el carnero"),
  goat: tr("Present the goat", "Apresentar a oferta", "Presentar la ofrenda"),
  entry: tr("Offer incense", "Oferecer incenso", "Ofrecer incienso"),
  cleanse: tr("Purify the altar", "Purificar o altar", "Purificar el altar"),
  change: tr("Change garments", "Trocar as vestes", "Cambiarse de ropa"),
  linen: tr("Put on linen", "Vestir o linho", "Vestirse de lino"),
};
const place: Record<Site, ReturnType<typeof tr>> = {
  entrance: tr("Tent entrance", "Entrada da tenda", "Entrada de la tienda"),
  basin: catalog["bronze-basin"].name,
  altar: catalog["bronze-altar"].name,
  lamp: catalog.lampstand.name,
  table: catalog["bread-table"].name,
  incense: catalog["incense-altar"].name,
  ark: ui["most-holy-place"],
  veil: ui["holy-place"],
  gate: ui.courtyard,
  camp: tr("Camp", "Acampamento", "Campamento"),
  outside: tr(
    "Outside the camp",
    "Fora do acampamento",
    "Fuera del campamento",
  ),
};
const actors = {
  ...words,
  "high-priest": tr("Aaron", "Arão", "Aarón"),
  attendant: tr("Attendant", "Encarregado", "Encargado"),
};
const synth = window.speechSynthesis;
function voice(lang: Lang) {
  return synth
    ?.getVoices()
    .find(
      v => v.localService && v.lang.toLowerCase().split(/[-_]/)[0] === lang,
    );
}
function passage(ref: string, lang: Lang) {
  const names = {
    Ex: ui.ex,
    Nm: ui.numbers,
    Lv: tr("Leviticus", "Levítico", "Levítico"),
  };
  return ref.replace(
    /\b(Ex|Nm|Lv)\b/g,
    key => names[key as keyof typeof names][lang],
  );
}
export class Player {
  private panel = document.getElementById("service")!;
  private reading = document.getElementById("reading")!;
  private previous = "";
  private spoken = "";
  private audio = false;
  private utterance?: SpeechSynthesisUtterance;
  private lang: Lang = "en";
  private page: Lesson = lessons[0];
  private assignment: Actor = this.page.steps[0].actor;
  private resume = false;
  private progress?: HTMLProgressElement;
  bounds?: { top: number; bottom: number };
  private measure = () => {
    const title = this.panel.querySelector(".service-info");
    const card = this.panel.querySelector(".service-card");
    if (!title || !card || !this.reading.hidden) return;
    this.bounds = {
      top: title.getBoundingClientRect().bottom,
      bottom: card.getBoundingClientRect().top,
    };
  };
  private layout = new ResizeObserver(this.measure);
  run?: Run;
  constructor() {
    synth?.addEventListener("voiceschanged", () => {
      this.previous = "";
    });
  }
  trigger(lang: Lang) {
    return btn(
      "ceremonies",
      copy.ceremonies[lang],
      Flame,
      copy.ceremonies[lang],
    );
  }
  menu(lang: Lang) {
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
    const choices = [...new Set(this.page.steps.map(s => s.actor))];
    return (
      '<div class="rail"><h2>' +
      copy.ceremonies[lang] +
      "</h2>" +
      btn("dismiss", ui.close[lang], X) +
      "</div>" +
      "<label>" +
      copy.choose[lang] +
      '<select id="lesson">' +
      select +
      "</select></label>" +
      '<div class="lesson-meta">' +
      copy[this.page.group][lang] +
      " · " +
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
      "<label>" +
      copy.who[lang] +
      '<select id="assignment">' +
      choices
        .map(
          key =>
            '<option value="' +
            key +
            '"' +
            (key === this.assignment ? " selected" : "") +
            ">" +
            actors[key][lang] +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      btn("participate", copy.join[lang], Footprints, copy.join[lang]) +
      "<small>" +
      copy.caveat[lang] +
      "</small>"
    );
  }
  choose(id: string) {
    const lesson = lessons.find(l => l.id === id) ?? lessons[0];
    if (lesson !== this.page) {
      this.page = lesson;
      this.assignment = lesson.steps[0].actor;
    }
  }
  assign(value: string) {
    const step = this.page.steps.find(s => s.actor === value);
    if (step) this.assignment = step.actor;
  }
  get participant() {
    return this.assignment;
  }
  start(participant?: string, index = 0) {
    this.close();
    const role = this.page.steps.find(s => s.actor === participant)?.actor;
    if (role) this.assignment = role;
    this.run = new Run(this.page, role, index);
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
    this.progress = undefined;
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
  update(lang: Lang, dt: number, direction: number) {
    const r = this.run;
    if (!r) return;
    if (this.lang !== lang) {
      this.lang = lang;
      this.stopVoice();
      if (!this.reading.hidden) this.read();
    }
    r.tick(dt, direction, !!this.utterance);
    this.narrate();
    const key = [
      lang,
      r.index,
      r.ready,
      r.walking,
      r.waiting,
      r.playing,
      r.ended,
      this.audio,
    ].join();
    if (this.previous !== key) {
      this.previous = key;
      const t = (key: keyof typeof copy) => copy[key][lang];
      const step = r.step;
      const play = r.ended ? "replay" : r.playing ? "pause" : "play";
      const local = voice(lang);
      const lead = r.ended
        ? t("complete")
        : r.waiting
          ? t("yourTurn")
          : r.participant
            ? t("join") + " · " + actors[r.participant][lang]
            : t("watch");
      const task = r.ready
        ? (tasks[step.visual] ?? copy.confirm)[lang]
        : t(r.walking ? "moving" : "walk");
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
        lead +
        "</strong> · " +
        (r.index + 1) +
        " / " +
        r.lesson.steps.length +
        " · " +
        passage(step.passage, lang) +
        "</div>" +
        "<h2>" +
        actors[step.actor][lang] +
        " · " +
        place[step.site][lang] +
        '</h2><p aria-live="polite">' +
        step.caption[lang] +
        "</p>" +
        '<progress max="1" value="0"></progress><div class="transport">' +
        btn("restart-lesson", t("replay"), RotateCcw) +
        btn("previous-step", t("prev"), ChevronLeft) +
        btn(
          "playback",
          t(play),
          r.ended ? RotateCcw : r.playing ? Pause : Play,
        ) +
        (r.waiting
          ? btn("do-step", task, r.ready ? Check : MapPin, task)
          : btn("next-step", t("next"), ChevronRight)) +
        btn("read-lesson", t("read"), BookOpen) +
        btn(
          "narrate",
          local ? t("voice") : t("noVoice"),
          this.audio && local ? Volume2 : VolumeX,
          "",
          this.audio && !!local,
        ) +
        "</div></div>";
      this.progress = this.panel.querySelector("progress")!;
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
      if (!r.waiting) control("next-step").disabled = r.ended;
      if (focused) control(focused)?.focus({ preventScroll: true });
    }
    const amount = (r.index + r.fraction) / r.lesson.steps.length;
    if (this.progress && this.progress.value !== amount)
      this.progress.value = amount;
  }
  command(action: string) {
    const run = this.run;
    if (!run) return;
    switch (action) {
      case "do-step":
        run.act();
        break;
      case "previous-step":
        if (run.index > 0) {
          this.stopVoice();
          run.seek(run.index - 1);
        }
        break;
      case "next-step":
        if (!run.waiting) {
          this.stopVoice();
          run.advance();
        }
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
      btn("close-reading", ui.close[lang], X) +
      "</div><ol>" +
      l.steps
        .map(
          (s, i) =>
            "<li " +
            (this.run?.index === i ? 'aria-current="step"' : "") +
            "><strong>" +
            actors[s.actor][lang] +
            " · " +
            place[s.site][lang] +
            "</strong><br>" +
            s.caption[lang] +
            " <small>" +
            passage(s.passage, lang) +
            "</small></li>",
        )
        .join("") +
      "</ol><h3>" +
      copy.compare[lang] +
      "</h3><p>" +
      l.note[lang] +
      "</p><p>" +
      copy.caveat[lang] +
      "</p><details><summary>" +
      copy.christian[lang] +
      "</summary><p>" +
      copy[
        l.id === "atonement"
          ? "annual"
          : l.group === "daily" || l.id === "inauguration"
            ? "tent"
            : "connection"
      ][lang] +
      "</p></details>";
    if (expanded) panel.querySelector("details")!.open = true;
    panel.scrollTop = fraction * (panel.scrollHeight - panel.clientHeight);
  }
}
