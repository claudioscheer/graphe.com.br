import * as T from "three/webgpu";
import { flicker } from "../furniture.js";
import { floor, half, hall, incense, windows } from "./plan.js";
import { sunlight } from "./land.js";

const V = T.Vector3;

// What polished gold mirrors out of doors, in the hall and in the dark of the
// inner sanctuary.
function surroundings(paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  paint(c.getContext("2d")!);
  const map = new T.CanvasTexture(c);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function bands(
  g: CanvasRenderingContext2D,
  stops: readonly (readonly [number, string])[],
) {
  const fill = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of stops) fill.addColorStop(at, color);
  g.fillStyle = fill;
  g.fillRect(0, 0, 512, 256);
}
function glow(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  const fill = g.createRadialGradient(x, y, 0, x, y, r);
  fill.addColorStop(0, color);
  fill.addColorStop(1, color.slice(0, 7) + "00");
  g.fillStyle = fill;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export const skies = {
  outdoors: () =>
    surroundings(g => {
      bands(g, [
        [0, "#6fa0cc"],
        [0.4, "#cfe0e6"],
        [0.49, "#fff3d6"],
        [0.52, "#8f7a5c"],
        [0.62, "#d8c29a"],
        [1, "#cdb48a"],
      ]);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = i % 2 ? "#6d5a4066" : "#e9d9b655";
        g.fillRect(i * 13, 120 + ((i * 7) % 9), 11, 14);
      }
      glow(g, 335, 74, 60, "#fffbe8");
    }),
  hall: () =>
    surroundings(g => {
      bands(g, [
        [0, "#4a3020"],
        [0.2, "#6b4a2a"],
        [0.27, "#a07a42"],
        [0.5, "#c2954e"],
        [0.63, "#7d5a2c"],
        [0.72, "#c09656"],
        [1, "#8a6534"],
      ]);
      for (let i = 0; i < 32; i++) {
        g.fillStyle = i % 2 ? "#ffd58a2c" : "#26120638";
        g.fillRect(i * 16, 70, 9, 100);
      }
      // High windows on both long sides and rows of lamps beneath them.
      for (const middle of [128, 384])
        for (let i = -2; i <= 2; i++) {
          g.fillStyle = "#fffbe8";
          g.fillRect(middle + i * 26 - 4, 62 + 5 * Math.abs(i), 8, 20);
          glow(g, middle + i * 30, 120, 22, "#ffd993");
          g.fillStyle = "#fff6d8";
          g.fillRect(middle + i * 30 - 6, 117, 12, 3);
        }
      glow(g, 256, 118, 46, "#fff0cc");
    }),
  shrine: () =>
    surroundings(g => {
      bands(g, [
        [0, "#2c1d10"],
        [0.3, "#6a4a24"],
        [0.5, "#a07639"],
        [0.7, "#5c3f1c"],
        [1, "#3c2915"],
      ]);
      for (let i = 0; i < 24; i++) {
        g.fillStyle = i % 2 ? "#ffc97026" : "#1c0d0444";
        g.fillRect(i * 21.4, 50, 12, 140);
      }
      glow(g, 256, 118, 70, "#ffe2a4");
      glow(g, 40, 120, 60, "#c98a3d");
      glow(g, 470, 120, 60, "#c98a3d");
    }),
};

// Sunbeams from the southern windows. Dust makes them visible indoors. Each
// beam is a stack of soft sheets that fade toward their edges and their end.
function beams() {
  const reach = (2 * half) / sunlight.z;
  const drift = sunlight.clone().multiplyScalar(-reach);
  const place: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const layers = 7;
  for (const x of windows)
    for (let k = 0; k < layers; k++) {
      const w = 1.02 * (((k + 0.5) / layers) * 2 - 1);
      const base = place.length / 3;
      for (const [y, v] of [
        [floor + 21.1, 0],
        [floor + 26.9, 1],
      ])
        for (const end of [0, 1]) {
          const p = new V(x + w, y, half - 0.1).addScaledVector(drift, end);
          place.push(p.x, p.y, p.z);
          uv.push(end, v);
        }
      index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 64;
  const ink = c.getContext("2d")!;
  const image = ink.createImageData(128, 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 128; i++) {
      const across = Math.sin((Math.PI * (j + 0.5)) / 64) ** 1.4;
      const u = i / 127;
      const k = across * (1 - u) ** 1.1 * Math.min(1, u * 9);
      image.data.set([255, 224, 170, 255 * k], 4 * (j * 128 + i));
    }
  ink.putImageData(image, 0, 0);
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      opacity: 0.1,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  mesh.raycast = () => {};
  mesh.renderOrder = 4;
  return mesh;
}

export type Glow = {
  // The visitor stands under the roof, or in the dark room behind the veil.
  inside: boolean;
  dark: boolean;
  bright: boolean;
  day: number;
  // Radiance that fills the house at the dedication, from 0 to 1.
  glory: number;
  // Lens or person that parts the doors and the veil, if any.
  traveller?: T.Vector3;
  open: boolean;
};
export function houseLight(
  scene: T.Scene,
  stands: T.Object3D[],
  doors: T.Group,
  veil: T.Group,
) {
  const lights = [-30, -18, -6].map((x, i) => {
    const lamp = new T.PointLight(0xffcf94, 0, 24, 1.15);
    lamp.position.set(x, floor + 7.6, i === 1 ? 1.4 : -1);
    scene.add(lamp);
    return lamp;
  });
  const ark = new T.PointLight(0xffe2b8, 0, 26, 1.1);
  ark.position.set(-46.4, floor + 7.4, 0);
  const coals = new T.PointLight(0xff6a22, 0, 7, 1.7);
  coals.position.set(incense.x, floor + 3.4, 0);
  const rays = beams();
  scene.add(ark, coals, rays);
  const leaves = doors.children.filter(o => o.userData.leaf);
  const cloths = veil.children.filter(o => o.userData.curtainSide);
  let ajar = 0,
    drawn = 0;
  return (time: number, dt: number, g: Glow) => {
    const near = g.inside || g.open || !!g.traveller;
    const flutter =
      1 + 0.03 * Math.sin(time * 7.3) + 0.022 * Math.sin(time * 12.7 + 1);
    stands.forEach(
      (stand, i) => near && flicker(stand as T.Group, time + i * 1.7),
    );
    const shine = g.bright ? 1.5 : 1;
    lights.forEach((lamp, i) => {
      lamp.intensity =
        (g.dark && !g.open ? 5 : 15) *
        shine *
        (1 + 1.7 * g.glory) *
        (flutter + 0.02 * Math.sin(time * 5 + i * 2));
    });
    ark.intensity = (g.bright ? 46 : 24) * (1 + 2.2 * g.glory);
    ark.visible = near;
    coals.intensity = 5 + Math.sin(time * 2.3) + 0.6 * Math.sin(time * 5.9);
    coals.visible = near;
    rays.visible = near && !g.dark && g.day > 0.05;
    rays.material.opacity = 0.034 * g.day * (1 - 0.5 * g.glory);
    const pass = (x: number, before: number) =>
      g.traveller
        ? 1 -
          T.MathUtils.smoothstep(
            Math.abs(g.traveller.x - x),
            before * 0.45,
            before,
          )
        : 0;
    const wide = g.open ? 1 : pass(hall.west, 13);
    ajar = T.MathUtils.damp(ajar, wide, 5, dt || 1);
    drawn = T.MathUtils.damp(
      drawn,
      g.open ? 1 : pass(hall.west - 1.5, 10),
      5,
      dt || 1,
    );
    for (const leaf of leaves)
      leaf.rotation.y = -leaf.userData.leaf * 1.5 * ajar;
    for (const cloth of cloths)
      cloth.scale.z = 1 - cloth.userData.gather * drawn;
  };
}
