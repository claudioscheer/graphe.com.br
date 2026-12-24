import { catalog, ui, type Lang } from "../text.js";
import { lessons, tr, type Site, type Step } from "./lessons.js";
import type { Program } from "./player.js";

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
  israelite: tr("Worshipper", "Israelita", "Israelita"),
  priest: tr("Priest", "Sacerdote", "Sacerdote"),
  moses: tr("Moses", "Moisés", "Moisés"),
  "high-priest": tr("Aaron", "Arão", "Aarón"),
  attendant: tr("Appointed man", "Homem designado", "Hombre designado"),
};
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
const reading = {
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
// The ceremonies of the Tabernacle, as the player presents them.
export const service: Program<Step> = {
  lessons,
  title: tr("Ceremonies", "Cerimônias", "Ceremonias"),
  caveat: tr(
    "Captions describe the sacrifices. We leave out the slaughter itself. Positions, gestures and timing are reconstructed.",
    "As legendas descrevem os sacrifícios. O abate não aparece. As posições, os gestos e a duração são estimativas.",
    "Los subtítulos describen los sacrificios. El degüello no se muestra. Las posiciones, los gestos y los tiempos son estimaciones.",
  ),
  heading: ({ actor, site }, lang) =>
    actors[actor][lang] + " · " + place[site][lang],
  place: ({ site }, lang) => place[site][lang],
  cite: passage,
  reading: ({ id, group }) =>
    reading[
      id === "atonement"
        ? "annual"
        : group === "daily" || id === "inauguration"
          ? "tent"
          : "connection"
    ],
};
