import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { clothMap, linenWeave } from "./cloth.js";
import { shoulder, splay } from "./rig.js";
import type { Person } from "./person.js";
import type { Outfit } from "./vestments.js";

const gold = 0xffce68,
  blue = 0x24457c,
  purple = 0x632e56,
  red = 0xa82f3b,
  ivory = 0xf7ecd6;
const { PI, sin, cos } = Math;
const { smoothstep, lerp, clamp } = T.MathUtils;
type Point = [number, number, number];

export type Dress =
  Outfit | "israelite" | "levite" | "moses" | "attendant" | "king" | "tunic";
// The order in which Moses dressed Aaron (Lev 8:7–9).
export const layers = [
  "sash",
  "robe",
  "ephod",
  "breastpiece",
  "turban",
  "plate",
] as const;
export type Layer = (typeof layers)[number];

// A repeating woven diamond is an illustrative embroidery pattern. Use the
// same warp for the sash, the shoulder pieces and the body of the ephod.
function embroidery(high: boolean) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = Math.abs(x / size - 0.5),
        v = Math.abs(y / size - 0.5);
      const d = u + v;
      const trim = high ? gold : ivory;
      const c =
        v > 0.46
          ? trim
          : v > 0.395
            ? red
            : v > 0.365
              ? trim
              : d < 0.07
                ? trim
                : d < 0.17
                  ? red
                  : d < 0.21
                    ? trim
                    : d < 0.31
                      ? blue
                      : d < 0.335
                        ? trim
                        : d < 0.56
                          ? purple
                          : d < 0.59
                            ? trim
                            : blue;
      const thread =
        0.92 + 0.07 * sin((x * PI) / 2) + 0.055 * cos((y * PI) / 2 + x * PI);
      const i = (y * size + x) * 4;
      for (let k = 0; k < 3; k++)
        data[i + k] = Math.min(255, ((c >> (16 - k * 8)) & 255) * thread);
      data[i + 3] = 255;
    }
  return clothMap(data, size);
}

// Batch by finish so each figure draws few separate meshes.
class Pieces {
  parts: T.BufferGeometry[] = [];
  add(geo: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const shape = geo.index ? geo.toNonIndexed() : geo;
    shape.translate(x, y, z);
    if (!shape.attributes.color) {
      const rgb = new T.Color(color);
      const colors = new Float32Array(shape.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
      shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    }
    this.parts.push(shape);
  }
  oval(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    this.add(new T.SphereGeometry(1, 14, 10).scale(w, h, d), color, x, y, z);
  }
  patch(
    cols: number,
    rows: number,
    uRepeat: number,
    vRepeat: number,
    point: (u: number, v: number) => Point,
    color = 0xffffff,
  ) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const { position, uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      position.setXYZ(i, ...point(u, v));
      uv.setXY(i, u * uRepeat, v * vRepeat);
    }
    g.computeVertexNormals();
    this.add(g, color);
  }
  cord(color: number, r: number, points: Point[], closed = false) {
    const path = new T.CatmullRomCurve3(
      points.map(p => new T.Vector3(...p)),
      closed,
    );
    this.add(
      new T.TubeGeometry(path, Math.max(12, points.length * 2), r, 6, closed),
      color,
    );
  }
  mesh(name: string, metalness = 0, map?: T.Texture) {
    const item = new T.Mesh(
      mergeGeometries(this.parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        metalness,
        roughness: metalness > 0.4 ? 0.27 : 0.86,
        map: map ?? null,
      }),
    );
    item.name = name;
    item.castShadow = item.receiveShadow = true;
    return item;
  }
}

// Measure the clothed torso so that every layer rests on the one below.
// Angle zero is the front.
class Girth {
  private readonly rows = 30;
  private readonly cols = 48;
  private readonly low = 1.86;
  private readonly high = 3.12;
  private readonly table = new Float32Array(31 * 48);
  constructor(tunic: T.BufferGeometry) {
    const { rows, cols, low, high } = this;
    const p = tunic.attributes.position;
    const t = this.table;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (Math.abs(x) > 0.46 || y < low) continue;
      const row = Math.round(((y - low) / (high - low)) * rows);
      const a = (Math.atan2(x, -z) / (2 * PI) + 1) % 1;
      const col = Math.round(a * cols) % cols;
      const k = row * cols + col;
      t[k] = Math.max(t[k], Math.hypot(x, z));
    }
    for (let pass = 0; pass < 5; pass++) {
      const old = t.slice();
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c < cols; c++) {
          let sum = 0,
            n = 0;
          for (let dr = -1; dr <= 1; dr++)
            for (let dc = -1; dc <= 1; dc++) {
              const v =
                old[clamp(r + dr, 0, rows) * cols + ((c + dc + cols) % cols)];
              if (v) {
                sum += v;
                n++;
              }
            }
          const k = r * cols + c;
          if (n)
            t[k] = pass < 2 ? Math.max(old[k], (sum / n) * 0.985) : sum / n;
        }
    }
  }
  at(angle: number, y: number, out = 0): Point {
    const { rows, cols, low, high, table } = this;
    const r = clamp(((y - low) / (high - low)) * rows, 0, rows - 0.001);
    const c = ((((angle / (2 * PI)) % 1) + 1) % 1) * cols;
    const r0 = Math.floor(r),
      c0 = Math.floor(c) % cols,
      c1 = (c0 + 1) % cols;
    const v = (a: number, b: number) => table[a * cols + b];
    const f = c - Math.floor(c);
    const d =
      lerp(
        lerp(v(r0, c0), v(r0, c1), f),
        lerp(v(r0 + 1, c0), v(r0 + 1, c1), f),
        r - r0,
      ) + out;
    return [d * sin(angle), y, -d * cos(angle)];
  }
  // The point on the front or back above a given x.
  face(x: number, y: number, front: boolean, out = 0): Point {
    let a = Math.atan2(x, 0.25);
    for (let i = 0; i < 6; i++) {
      const [px, , pz] = this.at(front ? a : PI - a, y, out);
      a = Math.atan2(x, Math.max(0.03, Math.abs(pz)));
      if (Math.abs(px - x) < 0.001) break;
    }
    return this.at(front ? a : PI - a, y, out);
  }
}
let girth: Girth;

function sash(map: T.Texture | undefined, dye: number) {
  const parts = new Pieces();
  // Two overlapping turns with soft edges.
  for (const [low, tilt] of [
    [1.985, 0.022],
    [2.075, -0.028],
  ])
    parts.patch(
      96,
      5,
      13,
      0.55,
      (u, v) => {
        const a = 2 * PI * u;
        const y = low + 0.118 * v + tilt * sin(a + 0.6);
        return girth.at(
          a,
          y,
          0.019 + 0.013 * sin(v * PI) + 0.004 * cos(a * 13),
        );
      },
      dye,
    );
  const [x, , z] = girth.at(0.55, 2.08, 0.045);
  parts.oval(dye, x, 2.085, z, 0.06, 0.068, 0.042);
  parts.patch(
    10,
    10,
    0.6,
    0.4,
    (u, v) => {
      const a = 2 * PI * u;
      return [
        x - 0.03 + 0.062 * sin(a) * (0.35 + v),
        2.1 + 0.06 * v,
        z - 0.02 - 0.035 * cos(a) * (0.4 + v),
      ];
    },
    dye,
  );
  return parts.mesh("sash", 0, map ?? linenWeave);
}

// Two loose ends that lie over the moving skirt and sway a little.
class Tails {
  readonly mesh: T.Mesh<T.BufferGeometry>;
  private readonly rows = 14;
  constructor(map: T.Texture | undefined, dye: number) {
    const parts = [0, 1].map(() => new T.PlaneGeometry(1, 1, 4, this.rows));
    for (const g of parts) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i), uv.getY(i) * 4.5);
    }
    const g = mergeGeometries(parts);
    const colors = new Float32Array(g.attributes.position.count * 3);
    const tone = new T.Color(dye);
    for (let i = 0; i < colors.length; i += 3) tone.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        map: map ?? linenWeave,
        side: T.DoubleSide,
        roughness: 0.88,
      }),
    );
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  update(person: Person, time: number, walk: number, wave: number) {
    const skirt = person.skirts.find(s => s.mesh.visible) ?? person.skirts[0];
    const p = this.mesh.geometry.attributes.position;
    const at = new T.Vector3(),
      next = new T.Vector3(),
      out = new T.Vector3();
    let i = 0;
    for (const tail of [0, 1])
      for (let r = 0; r <= this.rows; r++) {
        const f = r / this.rows;
        const swing =
          (0.012 * sin(time * 1.6 + tail) +
            0.03 * walk * sin(wave - f * 1.4 + tail)) *
          f;
        for (let c = 0; c <= 4; c++) {
          const turn =
            0.413 -
            tail * 0.028 * f -
            0.01 * tail +
            swing +
            (0.5 - c / 4) * 0.032;
          const up = 1 - (0.075 + f * (tail ? 0.46 : 0.55));
          skirt.sample(turn, up, at);
          skirt.sample(turn + 0.02, up, next);
          out.set(next.z - at.z, 0, at.x - next.x).normalize();
          at.addScaledVector(out, -0.022 - 0.012 * tail - 0.006 * cos(c * PI));
          p.setXYZ(i++, at.x, at.y, at.z);
        }
      }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

function ephod(map: T.Texture) {
  const cloth = new Pieces();
  const neck = (x: number) => 2.86 - 0.05 * smoothstep(Math.abs(x), 0.05, 0.2);
  for (const front of [true, false]) {
    cloth.patch(30, 18, 5, 4, (u, v) => {
      const x = (u - 0.5) * lerp(0.62, 0.52, v);
      return girth.face(front ? x : -x, lerp(2.17, neck(x), v), front, 0.018);
    });
  }
  // Woven band of the same work, wrapped once around the waist. It covers
  // the seam between the panels above and the lower edge that follows the robe.
  cloth.patch(90, 6, 11, 0.5, (u, v) =>
    girth.at(
      2 * PI * u,
      2.055 + 0.15 * v,
      0.034 + 0.018 * Math.pow(sin(PI * v), 0.5),
    ),
  );
  // Shoulder pieces pass over the seam of the robe.
  for (const side of [-1, 1])
    cloth.patch(6, 30, 0.7, 5, (u, v) => {
      const x = side * (0.225 + 0.12 * (u - 0.5));
      const a = (v - 0.5) * PI;
      const y =
        2.83 + 0.232 * Math.pow(cos(a), 0.6) - 0.06 * (u - 0.5) * side * side;
      const edge = girth.face(x, 2.83, a < 0, 0.022)[2];
      return [
        x,
        y,
        Math.sign(a || 1) * Math.abs(edge) * Math.pow(Math.abs(sin(a)), 0.7),
      ];
    });
  return cloth.mesh("ephod", 0.1, map);
}

// Find the points of a surface around a place without measuring them all.
function neighbours(p: T.BufferAttribute | T.InterleavedBufferAttribute) {
  const cell = 0.1;
  const cells = new Map<number, number[]>();
  const at = (n: number) => Math.floor(n / cell) + 64;
  const key = (x: number, y: number, z: number) => x + 128 * (y + 128 * z);
  for (let i = 0; i < p.count; i++) {
    const k = key(at(p.getX(i)), at(p.getY(i)), at(p.getZ(i)));
    const list = cells.get(k);
    if (list) list.push(i);
    else cells.set(k, [i]);
  }
  return (
    x: number,
    y: number,
    z: number,
    visit: (i: number, squared: number) => void,
  ) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++)
          for (const i of cells.get(key(at(x) + a, at(y) + b, at(z) + c)) ?? [])
            visit(
              i,
              (p.getX(i) - x) ** 2 +
                (p.getY(i) - y) ** 2 +
                (p.getZ(i) - z) ** 2,
            );
  };
}

// Give a garment the weights of the tunic beneath it, so that both bend as one
// from the hips to the shoulders.
function fitted(item: T.Mesh, tunic: T.BufferGeometry) {
  const g = item.geometry;
  const p = g.attributes.position,
    q = tunic.attributes.position;
  const { skinIndex, skinWeight } = tunic.attributes;
  const index = new Uint16Array(p.count * 4),
    weight = new Float32Array(p.count * 4);
  // Bones 0 and 1 are the hips and the chest.
  const chest = Float32Array.from({ length: q.count }, (_, k) => {
    if (Math.abs(q.getX(k)) > 0.42 || q.getY(k) < 1.9) return -1;
    let hips = 0,
      upper = 0;
    for (let j = 0; j < 4; j++)
      if (skinIndex.getComponent(k, j) === 0)
        hips += skinWeight.getComponent(k, j);
      else upper += skinWeight.getComponent(k, j);
    return upper / (hips + upper);
  });
  const around = neighbours(q);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    let sum = 0,
      total = 0;
    around(x, y, z, (k, d) => {
      if (chest[k] < 0) return;
      const w = Math.exp(-d * 700);
      sum += w * chest[k];
      total += w;
    });
    const w = total ? sum / total : y > 2.5 ? 1 : 0;
    index.set([0, 1, 0, 0], i * 4);
    weight.set([1 - w, w, 0, 0], i * 4);
  }
  g.setAttribute("skinIndex", new T.BufferAttribute(index, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(weight, 4));
  return item;
}

// A hem closes each short sleeve of the robe over the long linen sleeve.
function sleeveHems(tunic: T.BufferGeometry) {
  const parts = new Pieces();
  const p = tunic.attributes.position;
  const turns = 40,
    at = 0.3;
  for (const side of [-1, 1]) {
    // Axis of the upper arm in the modelled pose, and two directions across.
    const start = new T.Vector3(...shoulder);
    start.x *= side;
    const axis = new T.Vector3(side * sin(splay), -cos(splay), 0);
    const across = new T.Vector3(cos(splay), side * sin(splay), 0);
    const reach = new Float32Array(turns);
    const d = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).sub(start);
      if (d.x * side < 0 || Math.abs(d.dot(axis) - at) > 0.035) continue;
      const x = d.dot(across),
        r = Math.hypot(x, d.z);
      if (r > 0.2) continue;
      const k = Math.round((Math.atan2(d.z, x) / (2 * PI) + 1) * turns) % turns;
      for (const j of [k - 1, k, k + 1])
        reach[(j + turns) % turns] = Math.max(reach[(j + turns) % turns], r);
    }
    parts.patch(
      turns,
      6,
      6,
      1,
      (u, v) => {
        const k = Math.round(u * turns) % turns;
        const r =
          (reach[k] + reach[(k + 1) % turns] + reach[(k + turns - 1) % turns]) /
            3 +
          0.002 +
          0.011 * sin(v * PI) ** 0.5;
        const a = 2 * PI * u;
        const point = start
          .clone()
          .addScaledVector(axis, at + (v - 0.5) * 0.06)
          .addScaledVector(across, r * cos(a));
        return [point.x, point.y, point.z + r * sin(a)];
      },
      0x1b3260,
    );
  }
  const mesh = parts.mesh("robe", 0, linenWeave);
  // Copy the weights of the closest point of the sleeve.
  const around = neighbours(p);
  const q = mesh.geometry.attributes.position;
  const index = new Uint16Array(q.count * 4),
    weight = new Float32Array(q.count * 4);
  const { skinIndex, skinWeight } = tunic.attributes;
  for (let i = 0; i < q.count; i++) {
    let best = Infinity,
      near = 0;
    around(q.getX(i), q.getY(i), q.getZ(i), (k, d) => {
      if (d < best) [best, near] = [d, k];
    });
    for (let j = 0; j < 4; j++) {
      index[i * 4 + j] = skinIndex.getComponent(near, j);
      weight[i * 4 + j] = skinWeight.getComponent(near, j);
    }
  }
  mesh.geometry.setAttribute("skinIndex", new T.BufferAttribute(index, 4));
  mesh.geometry.setAttribute("skinWeight", new T.BufferAttribute(weight, 4));
  return mesh;
}

// The lower edge of the ephod follows the robe beneath it.
class Apron {
  readonly mesh: T.Mesh<T.BufferGeometry>;
  constructor(map: T.Texture) {
    const g = new T.PlaneGeometry(1, 1, 60, 6);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 8, uv.getY(i));
    this.mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        map,
        side: T.DoubleSide,
        roughness: 0.8,
        metalness: 0.1,
      }),
    );
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  update(person: Person) {
    const p = this.mesh.geometry.attributes.position;
    const uv = this.mesh.geometry.attributes.uv;
    const at = new T.Vector3(),
      next = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) / 8,
        v = uv.getY(i);
      person.skirts[1].sample(u, 1 - (1 - v) * 0.3, at);
      person.skirts[1].sample(u + 0.03, 1 - (1 - v) * 0.3, next);
      const x = next.z - at.z,
        z = at.x - next.x,
        d = Math.hypot(x, z) || 1;
      const off = lerp(0.02, 0.004, smoothstep(v, 0.72, 0.95));
      p.setXYZ(i, at.x - (off * x) / d, at.y, at.z - (off * z) / d);
    }
    p.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

const chestY = 2.56;
export const stoneSpot = (i: number): Point => [
  // Read from the front, right to left, as Hebrew is written.
  ((i % 3) - 1) * 0.137,
  chestY + 0.166 - Math.floor(i / 3) * 0.111,
  0,
];
type Pattern = (x: number, y: number, z: number, c: T.Color) => void;
const mixTo = (hex: number, amount: number) => {
  const tone = new T.Color(hex);
  return (c: T.Color, k: number) => c.lerp(tone, clamp(k * amount, 0, 1));
};
const pale = mixTo(0xf3e7d2, 0.85),
  dark = mixTo(0x1c0d08, 0.8),
  fleck = mixTo(0xf6c64c, 1);
const banded =
  (scale: number, ink: ReturnType<typeof mixTo>): Pattern =>
  (x, y, z, c) =>
    ink(
      c,
      smoothstep(sin((y + 0.25 * sin(x * 3) + z * 0.2) * scale), 0.1, 0.75),
    );
const mottled =
  (ink: ReturnType<typeof mixTo>): Pattern =>
  (x, y, z, c) =>
    ink(
      c,
      smoothstep(sin(x * 7 + 2 * sin(y * 5)) * cos(y * 8 + z * 3), 0.1, 0.6),
    );
// Appearances suggest the kinds of mineral that translators propose.
export const stoneColors = [
  0xb02c18, 0xb9b43a, 0x1f8f55, 0x7d1430, 0x1f3f9e, 0xdfe6e4, 0xd9761c,
  0xa88468, 0x7b3fb0, 0x5fb3a0, 0x1d1a26, 0x4f7a3e,
];
const patterns: Partial<Record<number, Pattern>> = {
  4: (x, y, z, c) =>
    fleck(
      c,
      smoothstep(
        sin(x * 19 + 3 * y) * sin(y * 23 - 2 * x) * sin(z * 9 + x * 11),
        0.52,
        0.7,
      ),
    ),
  7: banded(8, pale),
  10: banded(6, pale),
  11: mottled(dark),
};
function gem(i: number) {
  const g = new T.SphereGeometry(1, 28, 18);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color();
  for (let k = 0; k < p.count; k++) {
    // A rounded rectangle with a low polished dome.
    let x = p.getX(k),
      y = p.getY(k),
      z = p.getZ(k);
    const square = (n: number) => Math.sign(n) * Math.abs(n) ** 0.62;
    c.setHex(stoneColors[i]);
    c.multiplyScalar(0.72 + 0.34 * (0.5 - 0.5 * z) + 0.16 * y);
    patterns[i]?.(x, y, z, c);
    c.toArray(colors, k * 3);
    x = square(x) * 0.053;
    y = square(y) * 0.041;
    z = Math.sign(z) * Math.abs(z) ** 0.7 * 0.024;
    p.setXYZ(k, x, y, z);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
export const tribes = [
  "ראובן",
  "שמעון",
  "לוי",
  "יהודה",
  "דן",
  "נפתלי",
  "גד",
  "אשר",
  "יששכר",
  "זבולן",
  "יוסף",
  "בנימין",
];
function engraving() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx?.fillText) return;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.font = "600 66px serif";
  tribes.forEach((name, i) => {
    const x = 128 + (i % 3) * 256,
      y = 64 + Math.floor(i / 3) * 128;
    ctx.fillStyle = "#fff3cf90";
    ctx.fillText(name, x + 2, y + 3);
    ctx.fillStyle = "#140a06e0";
    ctx.fillText(name, x, y);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function breastpiece(map: T.Texture) {
  const group = new T.Group();
  group.name = "breastpiece";
  const [, , depth] = girth.face(0, chestY, true, 0.05);
  const cloth = new Pieces(),
    metal = new Pieces();
  // Folded double, one span on each side, with a slight curve over the chest.
  const curve = (x: number) => depth + 0.55 * x * x;
  for (const layer of [0, 1])
    cloth.patch(16, 16, 2, 2, (u, v) => [
      (u - 0.5) * 0.5,
      chestY + (v - 0.5) * 0.5,
      curve((u - 0.5) * 0.5) + 0.026 * layer,
    ]);
  const e = 0.25;
  const edge: Point[] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * 4,
      f = (t % 1) * 2 - 1;
    const [x, y] = [
      [f, -1],
      [1, f],
      [-f, 1],
      [-1, -f],
    ][Math.floor(t)];
    edge.push([x * e, chestY + y * e, curve(x * e) + 0.01]);
  }
  metal.cord(gold, 0.0115, edge, true);
  const map2 = engraving();
  const names = map2
    ? new T.MeshBasicMaterial({
        map: map2,
        transparent: true,
        depthWrite: false,
      })
    : undefined;
  for (let i = 0; i < 12; i++) {
    const [x, y] = stoneSpot(i);
    const z = curve(x) - 0.008;
    // A closed bezel with four small claws holds each stone.
    const rim: Point[] = [];
    for (let k = 0; k < 24; k++) {
      const a = (k * PI) / 12;
      const square = (n: number) => Math.sign(n) * Math.abs(n) ** 0.62;
      rim.push([
        x + 0.0565 * square(cos(a)),
        y + 0.0445 * square(sin(a)),
        z - 0.002,
      ]);
    }
    metal.cord(gold, 0.0065, rim, true);
    metal.add(new T.BoxGeometry(0.112, 0.088, 0.008), gold, x, y, z + 0.006);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        metal.oval(
          gold,
          x + sx * 0.05,
          y + sy * 0.039,
          z - 0.01,
          0.0065,
          0.0065,
          0.008,
        );
    const stone = new T.Mesh(
      gem(i),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.13,
        metalness: 0.02,
        emissive: new T.Color(stoneColors[i]),
        emissiveIntensity: 0.05,
      }),
    );
    stone.name = "stone-" + i;
    stone.position.set(x, y, z - 0.006);
    group.add(stone);
    if (names) {
      const g = new T.PlaneGeometry(0.076, 0.05);
      g.rotateY(PI);
      const uv = g.attributes.uv;
      for (let k = 0; k < 4; k++)
        uv.setXY(
          k,
          ((i % 3) + uv.getX(k)) / 3,
          1 - (Math.floor(i / 3) + 1 - uv.getY(k)) / 4,
        );
      const text = new T.Mesh(g, names);
      text.position.z = -0.0252;
      text.raycast = () => {};
      stone.add(text);
    }
  }
  for (const side of [-1, 1]) {
    // Shoulder stones in filigree, corded chains and the blue lower ties.
    const x = side * 0.225;
    metal.oval(gold, x, 3.064, 0, 0.075, 0.03, 0.1);
    metal.oval(0x201d2c, x, 3.083, 0, 0.056, 0.027, 0.08);
    for (let k = 0; k < 14; k++) {
      const a = (k * PI) / 7;
      metal.oval(
        gold,
        x + 0.066 * cos(a),
        3.079,
        0.09 * sin(a),
        0.009,
        0.009,
        0.009,
      );
    }
    const corner = curve(e);
    for (const y of [chestY + e, chestY - e])
      metal.add(
        new T.TorusGeometry(0.02, 0.0055, 8, 18),
        gold,
        side * e,
        y,
        corner - 0.004,
      );
    for (const strand of [-1, 1]) {
      const points: Point[] = Array.from({ length: 44 }, (_, i) => {
        const t = i / 43;
        const y = lerp(chestY + e + 0.012, 3.065, t);
        const cx = lerp(side * e, x, t);
        const cz =
          t < 0.8
            ? girth.face(cx, Math.min(y, 2.9), true, 0.045)[2]
            : lerp(girth.face(cx, 2.9, true, 0.045)[2], -0.09, (t - 0.8) / 0.2);
        return [
          cx + strand * 0.0065 * sin(t * PI * 26),
          y,
          cz + strand * 0.0065 * cos(t * PI * 26),
        ];
      });
      metal.cord(gold, 0.0052, points);
    }
    metal.cord(0x2a55a8, 0.0085, [
      [side * e, chestY - e, corner - 0.008],
      [side * (e + 0.018), chestY - e - 0.045, corner + 0.005],
      girth.face(side * (e - 0.01), 2.185, true, 0.03),
    ]);
  }
  group.add(
    cloth.mesh("breastpiece", 0.1, map),
    metal.mesh("breastpiece", 0.62),
  );
  for (const part of group.children)
    part.castShadow = part.receiveShadow = true;
  return group;
}

function frontlet() {
  const group = new T.Group();
  group.name = "plate";
  const plate = new Pieces();
  plate.patch(
    40,
    1,
    1,
    1,
    (u, v) => {
      const a = (0.5 - u) * 1.5;
      return [0.25 * sin(a), 3.572 + v * 0.088, 0.024 - 0.306 * cos(a)];
    },
    gold,
  );
  let map: T.CanvasTexture | undefined;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx?.fillText) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 768, 160);
      ctx.fillStyle = "#593216";
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.font = "bold 118px serif";
      ctx.fillText("קדש ליהוה", 384, 112);
      ctx.strokeStyle = "#af772e";
      ctx.lineWidth = 6;
      ctx.strokeRect(9, 9, 750, 142);
      map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
    }
  }
  group.add(plate.mesh("plate", 0.61, map));
  const ribbon = new Pieces();
  ribbon.cord(
    0x2a4f98,
    0.0135,
    Array.from({ length: 40 }, (_, i): Point => {
      const a = (i / 40) * 2 * PI;
      const back = smoothstep(-cos(a), 0, 1);
      return [0.246 * sin(a), 3.616 + 0.02 * back, 0.024 - 0.297 * cos(a)];
    }),
    true,
  );
  group.add(ribbon.mesh("ribbon"));
  return group;
}

// Bells and pomegranates hang from the moving hem and swing separately.
class Hem {
  readonly group = new T.Group();
  private readonly count = 40;
  private readonly bells: T.InstancedMesh;
  private readonly fruits: T.InstancedMesh;
  private readonly item = new T.Object3D();
  constructor() {
    const bell = new Pieces(),
      fruit = new Pieces();
    bell.add(
      new T.LatheGeometry(
        [
          [0.004, 0.012],
          [0.016, 0.008],
          [0.026, -0.012],
          [0.031, -0.044],
          [0.041, -0.07],
          [0.037, -0.07],
          [0.026, -0.042],
          [0.004, 0],
        ].map(([r, y]) => new T.Vector2(r, y)),
        18,
      ),
      gold,
    );
    bell.add(new T.TorusGeometry(0.011, 0.004, 6, 12), gold, 0, 0.02, 0);
    bell.oval(0xd89436, 0, -0.074, 0, 0.0125, 0.014, 0.0125);
    fruit.add(new T.IcosahedronGeometry(0.043, 3), 0xffffff, 0, -0.035, 0);
    for (let i = 0; i < 6; i++)
      fruit.add(
        new T.ConeGeometry(0.0085, 0.026, 5)
          .rotateX(PI)
          .translate(0.013, -0.084, 0)
          .rotateY((i * PI) / 3),
        0xffffff,
      );
    fruit.add(
      new T.CylinderGeometry(0.005, 0.007, 0.03, 6),
      0xffffff,
      0,
      0.015,
      0,
    );
    const metal = bell.mesh("hem", 0.62),
      wool = fruit.mesh("hem");
    this.bells = new T.InstancedMesh(
      metal.geometry,
      metal.material,
      this.count,
    );
    this.fruits = new T.InstancedMesh(wool.geometry, wool.material, this.count);
    const dyes = [red, purple, 0x2d57a6].map(c =>
      new T.Color(c).multiplyScalar(1.25),
    );
    for (let i = 0; i < this.count; i++) this.fruits.setColorAt(i, dyes[i % 3]);
    for (const mesh of [this.bells, this.fruits]) {
      mesh.name = "hem";
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }
  update(person: Person, time: number, walk: number, wave: number) {
    const { item, count } = this;
    for (let i = 0; i < count * 2; i++) {
      person.skirts[1].sample(i / (count * 2), 0, item.position);
      const swing =
        (0.05 + 0.4 * walk) * sin(time * 5.2 + i * 1.9) +
        0.25 * walk * sin(wave * 2 + i);
      item.position.y -= 0.022;
      item.rotation.set(swing * 0.7, (i / count) * PI, swing);
      item.updateMatrix();
      (i % 2 ? this.fruits : this.bells).setMatrixAt(i >> 1, item.matrix);
    }
    this.bells.instanceMatrix.needsUpdate =
      this.fruits.instanceMatrix.needsUpdate = true;
  }
}

const lazy = <V>(make: () => V) => {
  let value: V | undefined;
  return () => (value ??= make());
};
const regalWeave = lazy(() => embroidery(true)),
  priestWeave = lazy(() => embroidery(false));
const models = new Map<string, T.Object3D>();
function template(key: string, make: () => T.Object3D) {
  if (!models.has(key)) models.set(key, make());
  return models.get(key)!.clone();
}
const dyed = new Map<string, T.BufferGeometry>();
// Dye the body and the sleeves separately without changing the shading.
function dye(base: T.BufferGeometry, body: number, sleeve: number) {
  const key = base.uuid + body + "/" + sleeve;
  let copy = dyed.get(key);
  if (!copy) {
    copy = base.clone();
    const p = base.attributes.position,
      from = base.attributes.color;
    const to = new Float32Array(p.count * 3);
    const a = new T.Color(body),
      b = new T.Color(sleeve),
      c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const along =
        (Math.abs(p.getX(i)) - shoulder[0]) * sin(splay) +
        (shoulder[1] - p.getY(i)) * cos(splay);
      c.copy(a).lerp(
        b,
        smoothstep(along, 0.29, 0.31) *
          smoothstep(Math.abs(p.getX(i)), 0.44, 0.48),
      );
      to[3 * i] = c.r * from.getX(i);
      to[3 * i + 1] = c.g * from.getY(i);
      to[3 * i + 2] = c.b * from.getZ(i);
    }
    copy.setAttribute("color", new T.BufferAttribute(to, 3));
    dyed.set(key, copy);
  }
  return copy;
}
type Style = {
  body: number;
  sleeve?: number;
  skirt?: number;
  band?: number;
  over?: number;
  overBand?: number;
  sash?: "priest" | "linen" | number;
  head?: "turban" | "cap" | "headcloth";
  headDye?: number;
};
const styles: Record<Dress, Style> = {
  tunic: { body: ivory },
  priest: { body: ivory, sash: "priest", head: "cap" },
  linen: { body: ivory, sash: "linen", head: "turban" },
  "high-priest": {
    body: blue,
    sleeve: ivory,
    skirt: ivory,
    over: blue,
    overBand: 0x1b3260,
    sash: "priest",
    head: "turban",
  },
  israelite: {
    body: 0x9a6b45,
    skirt: 0x9a6b45,
    band: 0x3e5a80,
    over: 0x74492e,
    overBand: 0xb98b56,
    sash: 0x35506d,
    head: "headcloth",
    headDye: 0xd9c8a6,
  },
  attendant: {
    body: 0x8a8066,
    skirt: 0x8a8066,
    band: 0x5d4b33,
    sash: 0x6c3a2b,
    head: "headcloth",
    headDye: 0xc9b48e,
  },
  levite: { body: 0xcabf9f, skirt: 0xcabf9f, sash: 0x6b5a44, head: "cap" },
  moses: {
    body: 0x7c3a2e,
    sleeve: 0xb79a72,
    skirt: 0xb79a72,
    over: 0x7c3a2e,
    overBand: 0xc99c5b,
    sash: 0x3b2c24,
    head: "headcloth",
    headDye: 0xe6d8ba,
  },
  // Purple and gold for a king. The Bible does not describe his clothes here.
  king: {
    body: 0x6a2140,
    sleeve: 0xe9dcc0,
    skirt: 0xe9dcc0,
    band: 0xc7923c,
    over: 0x6a2140,
    overBand: 0xd6a042,
    sash: 0xc28d35,
    head: "headcloth",
    headDye: 0xf3e9d2,
  },
};

// A plain gold circlet over the headcloth of the king.
function circlet() {
  const band = new Pieces();
  band.patch(
    144,
    4,
    1,
    1,
    (u, v) => {
      const a = (0.5 - u) * 2 * PI;
      const point = 0.045 * Math.abs(cos(a * 6)) ** 5;
      const out = 0.012 * v + 0.004 * cos(v * PI * 4);
      return [
        (0.253 + out) * sin(a),
        3.6 + v * (0.095 + point),
        0.026 - (0.287 + out) * cos(a),
      ];
    },
    gold,
  );
  const mesh = band.mesh("crown", 0.85);
  (mesh.material as T.Material).side = T.DoubleSide;
  return mesh;
}

export class Garments {
  private readonly tunic: T.SkinnedMesh;
  private readonly tunicBase: T.BufferGeometry;
  private readonly heads = new Map<string, T.SkinnedMesh>();
  private parts = new Map<string, T.Object3D>();
  private tails?: Tails;
  private vest?: T.SkinnedMesh;
  private cuffs?: T.SkinnedMesh;
  private apron?: Apron;
  private hem?: Hem;
  private current?: Dress;
  // How far each layer of the regalia has settled into place, from 0 to 1.
  readonly worn: Record<Layer, number> = {
    sash: 1,
    robe: 1,
    ephod: 1,
    breastpiece: 1,
    turban: 1,
    plate: 1,
  };
  constructor(private readonly person: Person) {
    this.tunic = person.skin(
      "tunic",
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        map: linenWeave,
      }),
    );
    this.tunicBase = this.tunic.geometry;
    girth ??= new Girth(this.tunicBase);
    this.wear("tunic");
  }
  get outfit() {
    return this.current;
  }
  // Attach geometry modelled in standing position to a moving bone.
  private attach(bone: string, item: T.Object3D) {
    let y = 0;
    for (
      let b: T.Object3D | null = this.person.bones[bone];
      b instanceof T.Bone;
      b = b.parent
    )
      y += restHeight[b.name] ?? 0;
    const holder = new T.Group();
    holder.position.y = -y;
    if (bone === "head") holder.position.z = -0.02;
    holder.add(item);
    this.person.bones[bone].add(holder);
    return item;
  }
  wear(outfit: Dress) {
    if (this.current === outfit) return;
    this.current = outfit;
    for (const item of this.parts.values()) item.parent?.removeFromParent();
    this.parts.clear();
    for (const mesh of [
      this.tails?.mesh,
      this.apron?.mesh,
      this.hem?.group,
      this.vest,
      this.cuffs,
    ])
      mesh?.removeFromParent();
    this.tails = this.apron = this.hem = this.vest = this.cuffs = undefined;
    for (const layer of layers) this.worn[layer] = 1;
    const style = styles[outfit];
    this.tunic.geometry = dye(
      this.tunicBase,
      style.body,
      style.sleeve ?? style.body,
    );
    const [under, over] = this.person.skirts;
    under.dye(style.skirt ?? style.body, style.band);
    over.mesh.visible = style.over !== undefined;
    if (style.over !== undefined) over.dye(style.over, style.overBand);
    const regal = outfit === "high-priest";
    if (style.sash !== undefined) {
      const map =
        style.sash === "priest"
          ? regal
            ? regalWeave()
            : priestWeave()
          : undefined;
      const color = map
        ? 0xffffff
        : style.sash === "linen"
          ? 0xe9ddc2
          : (style.sash as number);
      this.parts.set(
        "sash",
        this.attach(
          "hips",
          template("sash" + color + regal, () => sash(map, color)),
        ),
      );
      if (!regal) {
        this.tails = new Tails(map, color);
        this.person.body.add(this.tails.mesh);
      }
    }
    for (const mesh of this.heads.values()) {
      mesh.visible = false;
      // Undo a lift left over from the dressing sequence.
      mesh.bindMatrix.identity();
    }
    if (style.head) {
      const key = style.head + (style.headDye ?? ivory);
      if (!this.heads.has(key)) {
        const mesh = this.person.skin(
          style.head,
          new T.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.92,
            map: linenWeave,
            color: style.headDye ?? ivory,
          }),
        );
        this.heads.set(key, mesh);
      }
      this.heads.get(key)!.visible = true;
    }
    if (outfit === "king")
      this.parts.set(
        "crown",
        this.attach("head", template("crown", circlet)),
      );
    if (regal) {
      const weave = regalWeave();
      this.cuffs = this.person.wrap(
        template("cuffs", () => sleeveHems(this.tunicBase)) as T.Mesh,
      );
      this.vest = this.person.wrap(
        template("ephod", () => fitted(ephod(weave), this.tunicBase)) as T.Mesh,
      );
      this.parts.set("breastpiece", this.attach("chest", breastpiece(weave)));
      this.parts.set("plate", this.attach("head", template("plate", frontlet)));
      this.apron = new Apron(weave);
      this.hem = new Hem();
      this.person.body.add(this.apron.mesh, this.hem.group);
    }
    this.person.settle();
  }
  stone(i: number) {
    return this.parts.get("breastpiece")?.getObjectByName("stone-" + i) as
      T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> | undefined;
  }
  part(name: string): T.Object3D | undefined {
    return name === "ephod" ? this.vest : this.parts.get(name);
  }
  // Lower each piece from above during the dressing sequence.
  private settleLayers() {
    const { worn } = this;
    if (this.current !== "high-priest") return;
    const place = (
      item: T.Object3D | undefined,
      k: number,
      rise: number,
      ahead = 0,
    ) => {
      if (!item) return;
      const e = 1 - smoothstep(k, 0, 1);
      item.visible = k > 0.001;
      item.position.set(0, rise * e, -ahead * e);
      item.scale.setScalar(1 + 0.12 * e);
    };
    place(this.parts.get("sash"), worn.sash, 0, 0.35);
    // A skinned piece follows the bones, so shift it before they act on it.
    const lift = (mesh: T.SkinnedMesh | undefined, k: number, rise: number) => {
      if (!mesh) return;
      mesh.visible = k > 0.001;
      mesh.bindMatrix.makeTranslation(0, rise * (1 - smoothstep(k, 0, 1)), 0);
    };
    lift(this.vest, worn.ephod, 0.75);
    place(this.parts.get("breastpiece"), worn.breastpiece, 0, 0.55);
    place(this.parts.get("plate"), worn.plate, 0, 0.42);
    const robe = worn.robe > 0.5;
    this.cuffs!.visible = robe;
    // The sash girds the tunic. The robe then covers it (Lev 8:7).
    if (robe) this.parts.get("sash")!.visible = false;
    const style = styles["high-priest"];
    this.tunic.geometry = dye(this.tunicBase, robe ? style.body : ivory, ivory);
    const over = this.person.skirts[1].mesh;
    over.visible = worn.robe > 0.001;
    // The robe unrolls from the shoulders down to its hem.
    const fall = smoothstep(worn.robe, 0.35, 1);
    over.scale.y = lerp(0.12, 1, fall);
    over.position.y = 2.1 * (1 - over.scale.y);
    this.hem!.group.visible = worn.robe >= 0.999;
    this.apron!.mesh.visible = worn.ephod >= 0.98;
    for (const [key, mesh] of this.heads)
      if (key.startsWith("turban")) lift(mesh, worn.turban, 0.6);
  }
  follow(time: number, walk: number, wave: number) {
    this.settleLayers();
    this.tails?.update(this.person, time, walk, wave);
    if (this.apron?.mesh.visible) this.apron.update(this.person);
    if (this.hem?.group.visible) this.hem.update(this.person, time, walk, wave);
  }
}
const restHeight: Record<string, number> = {
  hips: 1.98,
  chest: 0.32,
  head: 0.84,
};
