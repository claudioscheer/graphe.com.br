import type { Room } from "../rooms.js";
import type { Id } from "./text.js";

export const sections = ["plan", "longitudinal", "transverse"] as const;
export type Section = (typeof sections)[number];
export type Place = Room | Section;
export const isSection = (value: string): value is Section =>
  sections.some(key => key === value);
export const isPlace = (value: string): value is Place =>
  value === "courtyard" ||
  value === "holy-place" ||
  value === "most-holy-place" ||
  isSection(value);

// Pins that belong to the room in which the visitor stands.
export const markerRooms: Record<Room, readonly Id[]> = {
  courtyard: [
    "house",
    "pillars",
    "side-rooms",
    "altar",
    "sea",
    "stands",
    "platform",
    "courts",
    "palace",
  ],
  "holy-place": [
    "carvings",
    "lampstands",
    "tables",
    "incense-altar",
    "doors",
    "windows",
  ],
  "most-holy-place": ["cherubim", "ark", "veil"],
};
export function roomOf(id: Id): Room {
  return (
    (["holy-place", "most-holy-place"] as const).find(room =>
      markerRooms[room].includes(id),
    ) ?? "courtyard"
  );
}
