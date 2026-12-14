import type { Id } from "./text.js";
export const rooms = ["courtyard", "holy-place", "most-holy-place"] as const;
export type Room = (typeof rooms)[number];
export const sections = [
  "plan",
  "longitudinal",
  "transverse",
  "layers",
] as const;
export type Section = (typeof sections)[number];
export type Place = Room | Section;
export function isSection(value: string): value is Section {
  return sections.some(key => key === value);
}
export function isPlace(value: string): value is Place {
  return rooms.some(key => key === value) || isSection(value);
}
export function roomAt({ x, y, z }: { x: number; y: number; z: number }): Room {
  if (x < -40 || x > -10 || Math.abs(z) > 5 || y > 10) return "courtyard";
  return x < -30 ? "most-holy-place" : "holy-place";
}

// Pin visibility follows the side of the fabric occupied by the visitor.
// The veil can be examined from either chamber.
export const markerRooms: Record<Room, readonly Id[]> = {
  courtyard: [
    "court",
    "east-gate",
    "bronze-altar",
    "bronze-basin",
    "tent-screen",
  ],
  "holy-place": [
    "lampstand",
    "bread-table",
    "bread-of-the-presence",
    "incense-altar",
    "inner-veil",
    "framework",
  ],
  "most-holy-place": ["inner-veil", "ark-of-the-covenant", "atonement-cover"],
};
export function studyPlace(id: Id): Place | undefined {
  if (id === "coverings") return "layers";
  if (id === "framework") return "longitudinal";
  if (id === "tent-screen" || markerRooms["holy-place"].includes(id))
    return "holy-place";
  if (markerRooms["most-holy-place"].includes(id)) return "most-holy-place";
}
