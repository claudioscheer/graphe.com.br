import type { Lang } from "./text.js";
const label = (en: string, pt: string, es: string) => ({ en, pt, es });
export const names = {
  judah: label("Judah", "Judá", "Judá"),
  issachar: label("Issachar", "Issacar", "Isacar"),
  zebulun: label("Zebulun", "Zebulom", "Zabulón"),
  reuben: label("Reuben", "Rúben", "Rubén"),
  simeon: label("Simeon", "Simeão", "Simeón"),
  gad: label("Gad", "Gade", "Gad"),
  ephraim: label("Ephraim", "Efraim", "Efraín"),
  manasseh: label("Manasseh", "Manassés", "Manasés"),
  benjamin: label("Benjamin", "Benjamim", "Benjamín"),
  dan: label("Dan", "Dã", "Dan"),
  asher: label("Asher", "Aser", "Aser"),
  naphtali: label("Naphtali", "Naftali", "Neftalí"),
  priests: label(
    "Moses, Aaron and Aaron's sons",
    "Moisés, Arão e os filhos de Arão",
    "Moisés, Aarón y los hijos de Aarón",
  ),
  kohath: label("Kohathites", "Coatitas", "Coatitas"),
  gershon: label("Gershonites", "Gersonitas", "Gersonitas"),
  merari: label("Merarites", "Meraritas", "Meraritas"),
};
export type CampId = keyof typeof names;
export const sides = [
  {
    direction: label("East", "Leste", "Este"),
    tribes: ["judah", "issachar", "zebulun"],
    near: "priests",
    verses: "2:3-9 · 3:38",
    x: 1,
    z: 0,
  },
  {
    direction: label("South", "Sul", "Sur"),
    tribes: ["reuben", "simeon", "gad"],
    near: "kohath",
    verses: "2:10-16 · 3:29",
    x: 0,
    z: 1,
  },
  {
    direction: label("West", "Oeste", "Oeste"),
    tribes: ["ephraim", "manasseh", "benjamin"],
    near: "gershon",
    verses: "2:18-24 · 3:23",
    x: -1,
    z: 0,
  },
  {
    direction: label("North", "Norte", "Norte"),
    tribes: ["dan", "asher", "naphtali"],
    near: "merari",
    verses: "2:25-31 · 3:35",
    x: 0,
    z: -1,
  },
] as const;
export function sideOf(id: CampId) {
  return sides.find(s => s.near === id || s.tribes.some(k => k === id))!;
}
export function isCamp(id: string): id is CampId {
  return Object.hasOwn(names, id);
}
export function campTitle(id: CampId, lang: Lang) {
  return names[id][lang] + " · " + sideOf(id).direction[lang];
}

// Numbers specifies the sides and groups. Spacing and the sequence of individual
// tents within a division are illustrative. Keep the eastern approach open.
export function campLayout() {
  const sites: { id: CampId; x: number; z: number }[] = [];
  for (const side of sides) {
    const place = (id: CampId, out: number, across: number) => {
      sites.push({
        id,
        x: side.x * out + side.z * across,
        z: side.z * out - side.x * across,
      });
    };
    for (const offset of [-37, -18, 18, 37])
      place(side.near, side.x ? 82 : 58, offset);
    side.tribes.forEach((id, i) => {
      const center = [0, -57, 57][i];
      for (const row of [0, 17]) {
        for (const offset of i === 0 ? [-26, -10, 10, 26] : [-16, 0, 16]) {
          place(id, (side.x ? 100 : 77) + row, center + offset);
        }
      }
    });
  }
  return sites;
}
