import { ChevronLeft, ChevronRight, RotateCcw, Shirt, X } from "lucide";
import { btn } from "./buttons.js";
import { ui, type Lang } from "./text.js";
import { stones, stoneText } from "./stones.js";
import {
  garmentTitle,
  topics,
  outfits,
  studies,
  outfitName,
  type Outfit,
  type Detail,
} from "./vestments.js";

const again = {
  en: "Watch him dress",
  pt: "Ver como ele se veste",
  es: "Ver cómo se viste",
};
export function garmentButton(lang: Lang) {
  const caption = { en: "Garments", pt: "Vestes", es: "Vestiduras" }[lang];
  return btn(
    "garments",
    garmentTitle[lang],
    Shirt,
    "<span>" + caption + "</span>",
  );
}
const books = {
  Ex: ui.ex,
  Lv: { en: "Leviticus", pt: "Levítico", es: "Levítico" },
  Gn: { en: "Genesis", pt: "Gênesis", es: "Génesis" },
  Dt: { en: "Deuteronomy", pt: "Deuteronômio", es: "Deuteronomio" },
};
const citation = (ref: string, lang: Lang) =>
  '<div class="reference">' +
  ref.replace(
    /\b(Ex|Lv|Gn|Dt)\b/g,
    key => books[key as keyof typeof books][lang],
  ) +
  "</div>";

// The picker repeats the rows on the chest: the first stone is at the top right.
function picker(lang: Lang, chosen?: number) {
  return (
    '<div class="stones" role="group" aria-label="' +
    stoneText.stones[lang] +
    '">' +
    stones
      .map((s, i) =>
        btn(
          "stone-" + i,
          s.tribe[lang] + ", " + s.stone[lang],
          undefined,
          '<i style="--stone:' + s.color + '"></i>' + s.tribe[lang],
          chosen === i,
        ),
      )
      .join("") +
    "</div>"
  );
}
function stoneStudy(i: number, lang: Lang) {
  const s = stones[i];
  const t = (key: keyof typeof stoneText) => stoneText[key][lang];
  return (
    '<div class="rail stone-rail">' +
    btn("previous-stone", t("prev"), ChevronLeft) +
    "<span>" +
    t("count") +
    " " +
    (i + 1) +
    " / " +
    stones.length +
    "</span>" +
    btn("next-stone", t("next"), ChevronRight) +
    "</div><h3>" +
    s.tribe[lang] +
    " · " +
    s.meaning[lang] +
    "</h3>" +
    citation(s.ref, lang) +
    "<p>" +
    s.story[lang] +
    "</p><h3>" +
    t("about") +
    "</h3><p><strong>" +
    s.stone[lang][0].toUpperCase() +
    s.stone[lang].slice(1) +
    "</strong> · <em>" +
    s.reading +
    '</em> <bdi lang="he">' +
    s.hebrew +
    "</bdi></p><p>" +
    s.about[lang] +
    "</p><h3>" +
    t("sure") +
    "</h3><p>" +
    t("caveat") +
    "</p>"
  );
}

export function garmentPanel(
  outfit: Outfit,
  detail: Detail,
  lang: Lang,
  stone?: number,
) {
  const study = studies[detail];
  const chest = detail === "breastpiece";
  return (
    '<div class="garment-heading"><h2>' +
    garmentTitle[lang] +
    "</h2>" +
    btn("close", ui.close[lang], X) +
    "</div>" +
    '<div class="garment-choices">' +
    outfits
      .map(o =>
        btn(
          "wear-" + o,
          outfitName[o][lang],
          undefined,
          '<span class="swatch ' + o + '"></span>' + outfitName[o][lang],
          outfit === o,
        ),
      )
      .join("") +
    "</div>" +
    '<div class="garment-parts">' +
    topics[outfit]
      .map(d =>
        btn(
          "detail-" + d,
          studies[d].title[lang],
          undefined,
          studies[d].title[lang],
          detail === d && stone === undefined,
        ),
      )
      .join("") +
    "</div>" +
    (chest ? picker(lang, stone) : "") +
    '<article aria-live="polite">' +
    (chest && stone !== undefined
      ? stoneStudy(stone, lang)
      : "<h3>" +
        (outfit === detail ? outfitName[outfit][lang] : study.title[lang]) +
        "</h3>" +
        citation(study.ref, lang) +
        (detail === "high-priest"
          ? '<div class="study-actions">' +
            btn("dress-again", again[lang], RotateCcw, again[lang]) +
            "</div>"
          : "") +
        (chest ? "<p>" + stoneText.pick[lang] + "</p>" : "") +
        "<p>" +
        study.text[lang] +
        "</p><h3>" +
        ui.reconstruction[lang] +
        "</h3><p>" +
        study.note[lang] +
        "</p>") +
    "</article>"
  );
}
