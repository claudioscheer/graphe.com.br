import * as T from "three/webgpu";
import type { Site, Stop } from "../explore.js";
import {
  altar,
  court,
  floor,
  hall,
  incense,
  lamps,
  platform,
  porch,
  sea,
  shrine,
  tables,
} from "./plan.js";

const V = T.Vector3;
const west = Math.PI / 2;
const eye = floor + 3.5;
// How the camera moves around the temple and through its doors.
export const site: Site = {
  eye,
  overview: { x: 8, z: 4, yaw: 0.98, pitch: 0.36, distance: 176 },
  bounds: { west: -120, east: 150, side: 95 },
  far: 420,
  views: {
    "holy-place": { x: -1.6, z: 0.9, yaw: west - 0.02, pitch: 0.06 },
    "most-holy-place": {
      x: -42.2,
      z: 0.3,
      yaw: west,
      pitch: 0.13,
      fov: 78,
    },
  },
  floors: {
    "holy-place": { west: hall.west + 1.9, east: hall.east - 0.6, side: 8.6 },
    "most-holy-place": {
      west: shrine.west + 1.4,
      east: shrine.east - 2.2,
      side: 8.4,
    },
  },
  obstacles: [
    [-50, 0, 3.1],
    [-51.2, 5, 2.3],
    [-51.2, -5, 2.3],
    [incense.x, incense.z, 1.5],
    ...lamps.map(({ x, z }): [number, number, number] => [x, z, 1.5]),
    ...tables.map(({ x, z }): [number, number, number] => [x, z, 1.7]),
  ],
  door: [
    { at: [40, 7.4, 1.2], yaw: west, pitch: 0.12 },
    { at: [24, eye + 0.6, 0.4], yaw: west, pitch: 0.14 },
    { at: [porch.west, eye + 0.1, 0.2], yaw: west, pitch: 0.08 },
  ],
  veil: [
    { at: [-33.6, eye, 2.1], yaw: west + 0.1, pitch: 0.06 },
    { at: [-38.2, eye, 0.55], yaw: west, pitch: 0.06 },
    { at: [-41.4, eye, 0.3], yaw: west, pitch: 0.09 },
  ],
  leaving: { at: [48, 26, 34], yaw: west - 0.35, pitch: -0.24 },
  approach(p, look) {
    const stops: Stop[] = [];
    // Rise over the roof when starting behind or beside the house.
    if (p.x < 26)
      stops.push({
        at: [Math.min(20, p.x * 0.4), Math.max(56, p.y), p.z * 0.75],
        yaw: look.y,
        pitch: Math.min(look.x, -0.45),
      });
    // Pass north of the altar and its smoke.
    if (p.x < 26 || p.z > -14)
      stops.push({ at: [62, 30, -30], yaw: west + 0.42, pitch: -0.2 });
    stops.push({ at: [47, 13, -15], yaw: west + 0.24, pitch: 0.02 });
    return stops;
  },
  masses: [
    {
      box: new T.Box3(new V(platform.west, -1, -24.5), new V(22.5, 45, 24.5)),
      core: { west: platform.west + 4, east: 14, side: 20 },
      lift: 17,
      reach: 48,
      soft: 26,
    },
    {
      box: new T.Box3(
        new V(altar.x - 11, -1, -11),
        new V(altar.x + 11, 16, 11),
      ),
      core: { west: altar.x - 9, east: altar.x + 9, side: 9 },
      lift: 7.5,
      reach: 17,
      soft: 9,
    },
    {
      box: new T.Box3(
        new V(sea.x - 7, -1, sea.z - 7),
        new V(sea.x + 7, 9.4, sea.z + 7),
      ),
      core: { west: sea.x - 5, east: sea.x + 5, side: 5, z: sea.z },
      lift: 4,
      reach: 9,
      soft: 8,
    },
  ],
  inside: ({ x, y, z }) =>
    x < porch.west && x > shrine.west && Math.abs(z) < 10 && y < hall.top,
};
export const gateway = court.east;
