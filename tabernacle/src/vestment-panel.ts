import { Shirt, X } from "lucide";
import { btn } from "./buttons.js";
import { ui, type Lang } from "./text.js";
import {
  garmentTitle,
  topics,
  outfits,
  studies,
  outfitName,
  type Outfit,
  type Detail,
} from "./vestments.js";

export function garmentButton(lang: Lang) {
  const caption = { en: "Garments", pt: "Vestes", es: "Vestiduras" }[lang];
  return btn(
    "garments",
    garmentTitle[lang],
    Shirt,
    "<span>" + caption + "</span>",
  );
}

export function garmentPanel(outfit: Outfit, detail: Detail, lang: Lang) {
  const study = studies[detail];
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
          detail === d,
        ),
      )
      .join("") +
    "</div>" +
    '<article aria-live="polite"><h3>' +
    (outfit === detail ? outfitName[outfit][lang] : study.title[lang]) +
    '</h3><div class="reference">' +
    study.ref
      .replaceAll("Ex ", ui.ex[lang] + " ")
      .replaceAll(
        "Lv ",
        { en: "Leviticus ", pt: "Levítico ", es: "Levítico " }[lang],
      ) +
    "</div><p>" +
    study.text[lang] +
    "</p><h3>" +
    ui.reconstruction[lang] +
    "</h3><p>" +
    study.note[lang] +
    "</p></article>"
  );
}
