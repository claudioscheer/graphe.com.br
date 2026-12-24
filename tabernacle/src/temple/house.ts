import * as T from "three/webgpu";
import { Build, type Point, type Span } from "./build.js";
import type { Surfaces } from "./surfaces.js";
import {
  chamber,
  court,
  floor,
  half,
  hall,
  platform,
  porch,
  roof,
  shrine,
  steps,
  story,
  wall,
  windows,
} from "./plan.js";

const { PI, sin, cos } = Math;
const sides = [-1, 1] as const;
const name = (s: number) => (s < 0 ? "north" : "south");
const eaves = floor + 3 * story;
const lining = 0.35;
const sill = floor + 21,
  head = floor + 27;

// ---------------------------------------------------------------- long walls

function flank(p: Surfaces, s: number) {
  const m = new Build();
  m.base = floor;
  const z = (d: number): number => s * d;
  const long: Span = [shrine.west - wall[0], porch.west];
  // Three offsets carry the floors of the side chambers (1 Kings 6:6).
  wall.forEach((thick, i) =>
    m.block(
      p.stone,
      long,
      [floor + i * story, floor + (i + 1) * story],
      [z(half + lining), z(half + thick)],
    ),
  );
  const outer = half + wall[2];
  m.block(p.stone, long, [eaves, sill - 0.6], [z(half + lining), z(outer)]);
  m.block(p.stone, long, [head + 0.6, roof], [z(half + lining), z(outer)]);
  const gap = 1.75;
  const stops = [long[0], ...windows.flatMap(x => [x - gap, x + gap]), long[1]];
  for (let i = 0; i < stops.length; i += 2)
    m.block(
      p.stone,
      [stops[i], stops[i + 1]],
      [sill - 0.6, head + 0.6],
      [z(half + lining), z(outer)],
    );
  for (const x of windows) {
    const at = (a: number, y: number, d: number): Point => [x + a, y, z(d)];
    m.frame(
      p.stone,
      at,
      1.42,
      [sill - 0.3, head + 0.3],
      [outer - 0.9, outer - 0.45],
      0.33,
      true,
    );
    m.frame(p.stone, at, 1.08, [sill, head], [half, outer - 0.9], 0.67, true);
    m.frame(
      p.gold,
      at,
      1.08,
      [sill, head],
      [half - 0.14, half + 0.05],
      0.4,
      true,
    );
    // A stone lattice fills the opening.
    for (let i = -1; i <= 1; i++)
      m.block(
        p.stone,
        [x + i * 0.54 - 0.09, x + i * 0.54 + 0.09],
        [sill, head],
        [z(outer - 1.35), z(outer - 1.1)],
      );
    for (let y = sill + 1; y < head; y += 1)
      m.block(
        p.stone,
        [x - 1.08, x + 1.08],
        [y - 0.09, y + 0.09],
        [z(outer - 1.32), z(outer - 1.13)],
      );
  }
  // Gold over cedar inside, "so that no stone was seen" (1 Kings 6:18).
  const inner: Span = [z(half), z(half + lining)];
  m.block(p.carved, [hall.west, hall.east], [floor, sill - 0.4], inner);
  m.block(p.carved, [hall.west, hall.east], [head + 0.4, hall.top], inner);
  const near = [
    hall.west,
    ...windows.flatMap(x => [x - 1.48, x + 1.48]),
    hall.east,
  ];
  for (let i = 0; i < near.length; i += 2)
    m.block(p.carved, [near[i], near[i + 1]], [sill - 0.4, head + 0.4], inner);
  m.block(p.carved, [shrine.west, shrine.east], [floor, shrine.top], inner);
  // Moldings divide the wall into registers of ten cubits.
  for (const [y, h] of [
    [floor, 0.7],
    [floor + 9.86, 0.28],
    [floor + 19.86, 0.28],
    [hall.top - 0.6, 0.6],
  ]) {
    const end = y > shrine.top - 1 ? hall.west : shrine.west;
    m.block(p.gold, [end, hall.east], [y, y + h], [z(half - 0.16), z(half)]);
    m.block(
      p.brass,
      [end, hall.east],
      [y + h, y + h + 0.07],
      [z(half - 0.24), z(half)],
    );
  }
  jewels(m, p, s);
  return m.done(name(s));
}
// He "adorned the house with precious stones" (2 Chronicles 3:6). A single
// line of inlays along the walls is our reading of it.
const gems = [0xa33226, 0x1f4a9c, 0x2f7f5b, 0x7b3f8f, 0xd8d2c2].map(
  color =>
    new T.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.05 }),
);
function jewels(m: Build, p: Surfaces, s: number) {
  for (let x = shrine.west + 1.25, i = 0; x < hall.east; x += 1.25, i++) {
    if (Math.abs(x - hall.west) < 1) continue;
    const at: Point = [x, floor + 10, s * (half - 0.16)];
    m.add(gems[i % 5], new T.SphereGeometry(0.17, 14, 8).scale(1, 1, 0.55), at);
    m.add(p.brass, new T.TorusGeometry(0.19, 0.035, 6, 20), at);
  }
}

function annex(p: Surfaces, s: number) {
  const m = new Build();
  const west = chamber.back,
    east = 1.5;
  const top = eaves + 1;
  const face: Span = [s * chamber.outer, s * chamber.face];
  m.block(p.stone, [west, east], [0, top], face);
  m.block(
    p.stone,
    [east - 2.5, east],
    [0, top],
    [s * (half + 3), s * chamber.outer],
  );
  for (let i = 0; i <= 3; i++) {
    const inner = half + wall[Math.min(i, 2)];
    const y = floor + i * story;
    if (i)
      m.block(
        p.cedar,
        [west, east - 2.5],
        [y - 0.55, y - 0.2],
        [s * inner, s * chamber.outer],
      );
    m.block(
      i === 3 ? p.plaster : p.cedar,
      [west, east - 2.5],
      [y - 0.2, y],
      [s * inner, s * chamber.outer],
    );
    if (i === 3) continue;
    for (let x = -65; x < -3; x += 7.75)
      m.block(
        p.stone,
        [x, x + 1],
        [y, y + story - 0.5],
        [s * inner, s * chamber.outer],
      );
    for (let x = -68.6; x < 0; x += 7.75)
      slit(m, p, (a, h, d) => [x + a, h, s * (chamber.face - d)], y + 2.6);
  }
  cornice(m, p, [west, east], top, s * chamber.face, s, 0.62);
  if (s > 0) {
    // "The entrance for the lowest story was on the south side" (1 Kings 6:8).
    const x = -34;
    const at = (a: number, y: number, d: number): Point => [
      x + a,
      y,
      chamber.face - d,
    ];
    m.frame(p.stone, at, 1.9, [floor, floor + 5.6], [-0.42, 0], 0.6);
    m.frame(p.stone, at, 1.6, [floor, floor + 5.3], [-0.24, 0], 0.4);
    m.block(
      p.olive,
      [x - 1.6, x + 1.6],
      [floor, floor + 5.3],
      [chamber.face - 0.4, chamber.face + 0.06],
    );
    for (const a of [-0.8, 0.8])
      m.block(
        p.bronze,
        [x + a - 0.68, x + a + 0.68],
        [floor + 0.4, floor + 4.9],
        [chamber.face, chamber.face + 0.1],
      );
  }
  return m.done(name(s));
}
function slit(
  m: Build,
  p: Surfaces,
  at: (a: number, y: number, d: number) => Point,
  y: number,
) {
  m.frame(p.stone, at, 0.42, [y, y + 1.9], [-0.2, 0.02], 0.34, true);
  const a = at(-0.42, y, -0.02),
    b = at(0.42, y + 1.9, 0.1);
  m.block(p.black, [a[0], b[0]], [a[1], b[1]], [a[2], b[2]]);
}
// A projecting course and a parapet of stepped battlements.
function cornice(
  m: Build,
  p: Surfaces,
  [a, b]: Span,
  y: number,
  edge: number,
  out: number,
  size = 1,
  turned = false,
) {
  const put = (u: Span, h: Span, d: Span) => {
    const deep: Span = [edge + out * d[0], edge + out * d[1]];
    m.block(p.stone, turned ? deep : u, h, turned ? u : deep);
  };
  const o = turned ? 0.55 * size : 0;
  put([a - o, b + o], [y - 0.9 * size, y - 0.35 * size], [-0.5, 0.35 * size]);
  put([a - o, b + o], [y - 0.35 * size, y + 0.25 * size], [-0.5, 0.62 * size]);
  put([a, b], [y + 0.25 * size, y + 1.15 * size], [-0.75, 0.05]);
  const n = Math.max(2, Math.round((b - a) / (3.1 * size)));
  for (let i = 0; i < n; i++) {
    const c = a + ((i + 0.5) / n) * (b - a);
    for (let k = 0; k < 3; k++) {
      const w = (0.98 - 0.3 * k) * size;
      put(
        [c - w, c + w],
        [y + (1.15 + 0.55 * k) * size, y + (1.7 + 0.55 * k) * size],
        [-0.72, 0.02],
      );
    }
  }
}

// ------------------------------------------------------------- back and front

function rear(p: Surfaces) {
  const m = new Build();
  m.base = floor;
  const x = shrine.west;
  const width: Span = [-half - wall[2], half + wall[2]];
  wall.forEach((thick, i) =>
    m.block(
      p.stone,
      [x - thick, x - lining],
      [floor + i * story, floor + (i + 1) * story],
      width,
    ),
  );
  m.block(p.stone, [x - wall[2], x - lining], [eaves, roof], width);
  m.block(p.carved, [x - lining, x], [floor, shrine.top], [-half, half]);
  for (const [y, h] of [
    [floor, 0.7],
    [floor + 9.86, 0.28],
  ])
    m.block(p.gold, [x, x + 0.16], [y, y + h], [-half, half]);
  const { outer, face, back } = chamber;
  const top = eaves + 1;
  m.block(p.stone, [back, back + 2.5], [0, top], [-outer, outer]);
  for (let i = 0; i <= 3; i++) {
    const y = floor + i * story;
    m.block(
      i === 3 ? p.plaster : p.cedar,
      [back + 2.5, x - wall[Math.min(i, 2)]],
      [y - 0.5, y],
      [-outer, outer],
    );
    if (i < 3)
      for (let z = -16; z <= 16; z += 8)
        slit(m, p, (a, h, d) => [back + d, h, z + a], y + 2.6);
  }
  cornice(m, p, [-face, face], top, back, -1, 0.62, true);
  return m.done("west");
}

function facade(p: Surfaces) {
  const m = new Build();
  m.base = floor;
  const { west, east } = porch;
  const wide = 5,
    tall = floor + 16;
  // The wall between the porch and the hall, with a doorway in steps.
  for (const s of sides) {
    m.block(
      p.stone,
      [lining, west - lining],
      [floor, roof],
      [s * (wide + 1.5), s * (half + wall[2])],
    );
    m.block(
      p.carved,
      [0, lining],
      [floor, hall.top],
      [s * (wide + 1.4), s * half],
    );
    m.block(
      p.carved,
      [west - lining, west],
      [floor, floor + 26],
      [s * (wide + 1.4), s * half],
    );
  }
  m.block(
    p.stone,
    [lining, west - lining],
    [tall + 1.5, roof],
    [-wide - 1.5, wide + 1.5],
  );
  m.block(
    p.carved,
    [0, lining],
    [tall + 1.4, hall.top],
    [-wide - 1.4, wide + 1.4],
  );
  m.block(
    p.carved,
    [west - lining, west],
    [tall + 1.4, floor + 26],
    [-wide - 1.4, wide + 1.4],
  );
  const door = (a: number, y: number, d: number): Point => [west - d, y, a];
  m.frame(p.gold, door, wide + 0.95, [floor, tall + 0.95], [-0.32, 0.3], 0.6);
  m.frame(p.olive, door, wide + 0.45, [floor, tall + 0.45], [0, 4.7], 1.05);
  m.frame(p.gold, door, wide + 0.45, [floor, tall + 0.45], [-0.12, 0.7], 0.52);
  m.frame(p.gold, door, wide, [floor, tall], [0.7, 4.3], 0.48);
  m.frame(p.gold, door, wide + 0.95, [floor, tall + 0.95], [4.7, 5.24], 0.6);
  // Each cypress door had two folding leaves (1 Kings 6:34). They stand open.
  for (const s of sides)
    for (const k of [0, 1]) {
      const z = s * (wide - 0.14 - 0.3 * k);
      m.block(
        p.carved,
        [0.95, 3.4],
        [floor + 0.05, tall - 0.1],
        [z - 0.12, z + 0.12],
      );
      for (const y of [floor + 0.5, floor + 8, tall - 0.6])
        m.block(
          p.brass,
          [0.9, 3.45],
          [y - 0.12, y + 0.12],
          [z - 0.15, z + 0.15],
        );
    }
  // The porch: ten deep and as wide as the house, open to the east.
  const high = roof + 3;
  const lintel = floor + 25;
  for (const s of sides) {
    m.block(
      p.stone,
      [west, east],
      [floor, high],
      [s * (half + lining), s * (half + 5)],
    );
    m.block(
      p.carved,
      [west, east - 0.5],
      [floor, floor + 26],
      [s * half, s * (half + lining)],
    );
    m.block(
      p.gold,
      [west, east - 0.5],
      [floor, floor + 0.7],
      [s * (half - 0.16), s * half],
    );
    m.block(
      p.gold,
      [west, east - 0.5],
      [floor + 9.86, floor + 10.14],
      [s * (half - 0.16), s * half],
    );
    // Stepped edge of the front, like the doorways of the age.
    m.block(
      p.stone,
      [east - 0.5, east],
      [floor, lintel],
      [s * (half - 0.5), s * (half + lining)],
    );
    m.block(
      p.stone,
      [east - 1.1, east - 0.5],
      [floor, lintel],
      [s * (half - 0.95), s * (half + lining)],
    );
    m.block(
      p.stone,
      [east, east + 0.35],
      [floor, floor + 1.6],
      [s * (half - 0.8), s * (half + 5.35)],
    );
  }
  m.block(
    p.cedar,
    [east - 2.6, east + 0.12],
    [lintel, lintel + 1.5],
    [-half - 1, half + 1],
  );
  m.block(
    p.stone,
    [east - 2.6, east],
    [lintel + 1.5, high],
    [-half - lining, half + lining],
  );
  // Beam ends in groups of three stand above the lintel. A stone model of a
  // shrine from Khirbet Qeiyafa carries the same row.
  for (let i = -4; i <= 4; i++)
    for (const k of [-0.42, 0, 0.42]) {
      const z = i * 2.35 + k;
      m.block(
        p.cedar,
        [east, east + 0.42],
        [lintel + 1.75, lintel + 3.2],
        [z - 0.15, z + 0.15],
      );
    }
  m.block(
    p.stone,
    [east, east + 0.55],
    [lintel + 3.3, lintel + 3.8],
    [-half - 1.4, half + 1.4],
  );
  m.block(
    p.stone,
    [east, east + 0.55],
    [lintel + 1.5, lintel + 1.72],
    [-half - 1.4, half + 1.4],
  );
  return m.done("front");
}

function roofs(p: Surfaces) {
  const m = new Build();
  m.base = floor;
  const outer = half + wall[2];
  const high = roof + 3;
  // Cedar beams and planks, roofed with rolled plaster (1 Kings 6:9).
  for (let x = hall.west + 2; x < hall.east; x += 4) {
    m.block(
      p.cedar,
      [x - 0.55, x + 0.55],
      [hall.top - 1.2, hall.top],
      [-half, half],
    );
    m.block(
      p.gold,
      [x - 0.62, x + 0.62],
      [hall.top - 1.32, hall.top - 1.2],
      [-half, half],
    );
    for (let z = -8; z <= 8; z += 4)
      m.shape(p.brass, bloom(0.5), [x, hall.top - 1.34, z]);
  }
  for (const z of [-half + 0.5, half - 0.5, -3.4, 3.4])
    m.block(
      p.gold,
      [hall.west, hall.east],
      [hall.top - 0.55, hall.top],
      [z - 0.3, z + 0.3],
    );
  m.block(
    p.cedar,
    [hall.west, hall.east],
    [hall.top, hall.top + 0.5],
    [-half, half],
  );
  m.block(
    p.plaster,
    [shrine.west - wall[2], porch.west],
    [hall.top + 0.5, roof],
    [-outer, outer],
  );
  // The inner sanctuary is a cube of twenty cubits under a house of thirty.
  m.block(
    p.carved,
    [shrine.west, shrine.east],
    [shrine.top, shrine.top + 0.4],
    [-half, half],
  );
  for (const a of [-half + 0.4, half - 0.4]) {
    m.block(
      p.gold,
      [shrine.west, shrine.east],
      [shrine.top - 0.7, shrine.top],
      [a - 0.4, a + 0.4],
    );
    m.block(
      p.gold,
      [-50 + a - 0.4, -50 + a + 0.4],
      [shrine.top - 0.7, shrine.top],
      [-half, half],
    );
  }
  const { west, east } = porch;
  m.block(
    p.cedar,
    [west, east - 2.6],
    [floor + 26, floor + 26.5],
    [-half, half],
  );
  for (let x = west + 1.2; x < east - 2; x += 2.4)
    m.block(
      p.cedar,
      [x - 0.4, x + 0.4],
      [floor + 25.2, floor + 26],
      [-half, half],
    );
  m.block(p.plaster, [west, east], [high - 0.6, high], [-half - 5, half + 5]);
  m.block(
    p.stone,
    [west - 0.01, west + 1],
    [roof - 1, high],
    [-half - 5, half + 5],
  );
  for (const s of sides) {
    cornice(m, p, [shrine.west - wall[2], west], roof, s * outer, s);
    cornice(m, p, [west, east], high, s * (half + 5), s);
  }
  cornice(m, p, [-outer, outer], roof, shrine.west - wall[2], -1, 1, true);
  cornice(m, p, [-half - 5, half + 5], high, east, 1, 1, true);
  cornice(m, p, [-half - 5, half + 5], high, west, -1, 1, true);
  return m.done("roof");
}
// An open flower, seen from below.
export function bloom(r: number) {
  const g = new T.SphereGeometry(r, 32, 8, 0, 2 * PI, PI / 2, PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    const k = 0.72 + 0.28 * Math.abs(cos(4 * Math.atan2(z, x)));
    p.setXYZ(i, x * k, p.getY(i) * 0.5, z * k);
  }
  g.computeVertexNormals();
  return g;
}

function core(p: Surfaces) {
  const m = new Build();
  m.base = floor;
  const { west, east, side } = platform;
  m.block(p.stone, [west, east], [0, floor - 0.55], [-side, side]);
  m.block(
    p.stone,
    [west - 0.35, east + 0.35],
    [0, 0.7],
    [-side - 0.35, side + 0.35],
  );
  m.block(
    p.stone,
    [west - 0.3, east + 0.3],
    [floor - 0.55, floor - 0.2],
    [-side - 0.3, side + 0.3],
  );
  for (let i = 1; i < steps.count; i++) {
    const y = floor * (1 - i / steps.count);
    m.block(
      p.stone,
      [east, east + i * steps.tread],
      [y - floor / steps.count, y],
      [-steps.side, steps.side],
    );
  }
  for (const s of sides)
    m.block(
      p.stone,
      [east, east + steps.count * steps.tread],
      [0, 1.2],
      [s * steps.side, s * (steps.side + 1.6)],
    );
  const paved = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const lay = (mat: T.MeshStandardMaterial, x: Span, z: Span, y: number) =>
    m.shape(mat, paved.clone().scale(x[1] - x[0], 1, z[1] - z[0]), [
      (x[0] + x[1]) / 2,
      y,
      (z[0] + z[1]) / 2,
    ]);
  // One layer of slabs around the house and in the porch. Nothing lies in the
  // same plane beneath the floors of the rooms.
  const [w, e, s] = [west - 0.3, east + 0.3, side + 0.3];
  const slab = (x: Span, z: Span) =>
    m.block(p.paving, x, [floor - 0.2, floor], z);
  const front = -4;
  slab([w, chamber.back + 0.5], [-s, s]);
  for (const k of [-1, 1])
    slab([chamber.back + 0.5, front], [k * (chamber.face - 0.5), k * s]);
  for (const k of [-1, 1]) slab([front, porch.west], [k * half, k * s]);
  slab([porch.west, e], [-s, s]);
  // He overlaid the floor with gold, inside and out (1 Kings 6:30).
  lay(p.planks, [shrine.west, porch.west], [-half, half], floor);
  m.block(p.gold, [-0.15, porch.west], [floor, floor + 0.06], [-5, 5]);
  return m.done("base");
}

// The wall before the inner sanctuary, with its five-sided doorway, a drape
// of golden chains and two doors of olive wood (1 Kings 6:21, 31–32).
function screen(p: Surfaces) {
  const m = new Build();
  m.base = floor;
  const x: Span = [shrine.east - 0.6, shrine.east];
  const wide = 3,
    tall = floor + 11;
  for (const s of sides)
    m.block(p.carved, x, [floor, hall.top], [s * (wide + 1.2), s * half]);
  m.block(p.carved, x, [tall + 3.4, hall.top], [-wide - 1.2, wide + 1.2]);
  // Post, lintel and gable make the five sides of the frame.
  for (const [k, mat] of [p.gold, p.gold, p.brass].entries()) {
    const w = wide + 0.4 * k,
      front = shrine.east + 0.1 + 0.16 * k;
    const outline = new T.Shape();
    const edge = (g: number): [number, number][] => [
      [-w - g, floor],
      [-w - g, tall + g * 0.5],
      [0, tall + 2.6 + g * 1.2 + 0.2 * k],
      [w + g, tall + g * 0.5],
      [w + g, floor],
    ];
    outline.setFromPoints(edge(0.42).map(q => new T.Vector2(...q)));
    const hole = new T.Path();
    hole.setFromPoints(edge(0).map(q => new T.Vector2(...q)));
    outline.holes.push(hole);
    const g = new T.ExtrudeGeometry(outline, {
      depth: front - x[0] + 0.1,
      bevelEnabled: false,
    });
    g.rotateY(PI / 2);
    m.shape(mat, g, [x[0] - 0.1, 0, 0]);
  }
  // Fill between the outer frame and the wall panels.
  const spandrel = new T.Shape(
    (
      [
        [-wide - 1.21, tall + 0.6],
        [-wide - 1.21, tall + 3.41],
        [wide + 1.21, tall + 3.41],
        [wide + 1.21, tall + 0.6],
        [0, tall + 3.3],
      ] as [number, number][]
    ).map(q => new T.Vector2(...q)),
  );
  m.shape(
    p.gold,
    new T.ExtrudeGeometry(spandrel, {
      depth: 0.5,
      bevelEnabled: false,
    }).rotateY(PI / 2),
    [x[0], 0, 0],
  );
  for (const y of [floor + 19.86]) {
    m.block(p.gold, [x[1], x[1] + 0.2], [y, y + 0.28], [-half, half]);
  }
  for (const s of sides)
    m.block(
      p.gold,
      [x[1], x[1] + 0.16],
      [floor, floor + 0.7],
      [s * (wide + 1.3), s * half],
    );
  // Swags of linked chain hang across the front.
  for (let k = -2; k <= 2; k++) {
    const width = 3.8;
    for (let i = 0; i < 25; i++) {
      const u = i / 24;
      const link = new T.TorusGeometry(0.115, 0.034, 6, 14).scale(1.5, 1, 1);
      if (i % 2) link.rotateX(PI / 2);
      link.rotateZ(Math.atan(-1.7 * cos(PI * u)) * 0.5).rotateY(PI / 2);
      m.shape(p.brass, link, [
        x[1] + 0.3,
        floor + 18.9 - 1.25 * sin(PI * u),
        width * (k + u - 0.5),
      ]);
    }
    m.shape(p.gold, bloom(0.42).rotateZ(PI / 2), [
      x[1] + 0.2,
      floor + 18.95,
      width * (k + 0.5),
    ]);
  }
  m.shape(p.gold, bloom(0.42).rotateZ(PI / 2), [
    x[1] + 0.2,
    floor + 18.95,
    -9.5,
  ]);
  const group = m.done("screen");
  for (const s of sides) {
    const leaf = new Build();
    leaf.base = 0;
    leaf.block(p.carved, [-0.14, 0.14], [0.06, 10.95], [-s * 2.98, 0]);
    for (const y of [0.4, 5.4, 10.4])
      leaf.block(p.brass, [-0.18, 0.18], [y - 0.14, y + 0.14], [-s * 2.98, 0]);
    leaf.ring(p.brass, 0.22, 0.045, [0, 0, 0]);
    const g = leaf.finish(0);
    g.position.set(shrine.east - 0.3, floor, s * 2.99);
    g.userData = { leaf: s };
    group.add(g);
  }
  // The gable above the leaves stays closed.
  const gable = new Build();
  gable.base = floor;
  const tri = new T.Shape(
    (
      [
        [-wide, tall],
        [0, tall + 2.6],
        [wide, tall],
      ] as [number, number][]
    ).map(q => new T.Vector2(...q)),
  );
  gable.shape(
    p.gold,
    new T.ExtrudeGeometry(tri, { depth: 0.3, bevelEnabled: false }).rotateY(
      PI / 2,
    ),
    [shrine.east - 0.45, 0, 0],
  );
  gable.shape(p.brass, bloom(0.6).rotateZ(PI / 2), [
    shrine.east - 0.13,
    tall + 0.95,
    0,
  ]);
  group.add(gable.done("screen"));
  return group;
}

// "He made the veil of blue, purple and crimson, and fine linen, and worked
// cherubim on it" (2 Chronicles 3:14). Kings does not mention it.
function veil(p: Surfaces, fabric: T.MeshStandardMaterial) {
  const group = new T.Group();
  group.position.x = shrine.east - 1.5;
  const rod = new Build();
  rod.rod(p.gold, [0, floor + 13.2, -6], [0, floor + 13.2, 6], 0.13, 0.13, 16);
  for (const s of sides)
    rod.shape(p.brass, new T.SphereGeometry(0.24, 16, 12), [
      0,
      floor + 13.2,
      s * 6.05,
    ]);
  group.add(rod.finish(0));
  for (const s of sides) {
    const cloth = new Build();
    cloth.sheet(fabric, 110, 20, [1, 2.2], (u, v) => {
      const d = 5.9 * u;
      const fold =
        0.13 * sin(9 * d + 1.2 * v) +
        0.06 * cos(21 * d - 2 * v) * (1 - 0.5 * v);
      return [fold, floor + 0.06 + 13.05 * v, -s * d];
    });
    for (let i = 0; i < 16; i++)
      cloth.shape(p.brass, new T.TorusGeometry(0.17, 0.03, 6, 14), [
        0,
        floor + 13.2,
        -s * (0.2 + i * 0.37),
      ]);
    const part = cloth.finish(0);
    part.position.z = s * 5.95;
    part.userData = { curtainSide: s, gather: 0.72 };
    group.add(part);
  }
  return group;
}

// ------------------------------------------------------------------- courts

// "Three courses of dressed stone and one course of cedar beams"
// (1 Kings 6:36). The same wall is repeated around the great court (7:12).
function enclosure(
  p: Surfaces,
  {
    west,
    east,
    north,
    south,
  }: Record<"west" | "east" | "north" | "south", number>,
  gates: { side: "east" | "south" | "north"; at: number; half: number }[],
  scale: number,
) {
  const m = new Build();
  const course = 1.35 * scale;
  const thick = 1.1 * scale;
  const run = (along: "x" | "z", from: number, to: number, line: number) => {
    const put = (
      mat: T.MeshStandardMaterial,
      h: Span,
      t: number,
      inset = 0,
    ) => {
      const u: Span = [from + inset, to - inset],
        d: Span = [line - t, line + t];
      m.block(mat, along === "x" ? u : d, h, along === "x" ? d : u);
    };
    for (let k = 0; k < 3; k++)
      put(
        p.stone,
        [k * course + (k ? 0.05 : 0), (k + 1) * course],
        thick - 0.04 * k,
      );
    put(p.cedar, [3 * course, 3 * course + 0.62 * scale], thick - 0.18);
    put(
      p.stone,
      [3 * course + 0.62 * scale, 3 * course + 0.95 * scale],
      thick + 0.1,
    );
    for (let u = from + 1.5; u < to - 1; u += 3)
      for (const s of sides) {
        const a: Span = [u - 0.3, u + 0.3],
          d: Span = [line + s * (thick - 0.3), line + s * (thick + 0.12)];
        m.block(
          p.cedar,
          along === "x" ? a : d,
          [3 * course + 0.1, 3 * course + 0.52 * scale],
          along === "x" ? d : a,
        );
      }
  };
  const lines = [
    ["north", "x", west, east, north],
    ["south", "x", west, east, south],
    ["west", "z", north, south, west],
    ["east", "z", north, south, east],
  ] as const;
  for (const [side, along, from, to, line] of lines) {
    let at: number = from;
    for (const gate of gates.filter(g => g.side === side)) {
      run(along, at, gate.at - gate.half - 2, line);
      at = gate.at + gate.half + 2;
      for (const s of sides) {
        // Doors overlaid with bronze (2 Chronicles 4:9), between two piers.
        const c = gate.at + s * (gate.half + 2);
        const tall = 8.6 * scale;
        const box = (mat: T.MeshStandardMaterial, u: Span, h: Span, d: Span) =>
          m.block(mat, along === "x" ? u : d, h, along === "x" ? d : u);
        box(p.stone, [c - 2, c + 2], [0, tall], [line - 2.4, line + 2.4]);
        box(
          p.stone,
          [c - 2.25, c + 2.25],
          [0, 0.9],
          [line - 2.65, line + 2.65],
        );
        box(
          p.stone,
          [c - 2.35, c + 2.35],
          [tall, tall + 0.7],
          [line - 2.75, line + 2.75],
        );
        for (let k = 0; k < 2; k++)
          box(
            p.stone,
            [c - 1.7 + 0.5 * k, c + 1.7 - 0.5 * k],
            [tall + 0.7 + 0.6 * k, tall + 1.3 + 0.6 * k],
            [line - 2.1 + 0.5 * k, line + 2.1 - 0.5 * k],
          );
        const inward = Math.sign(-line);
        const door = gate.at + s * (gate.half - 0.16);
        const d: Span = [
          line + inward * 2.5,
          line + inward * (2.5 + gate.half - 0.6),
        ];
        box(p.bronze, [door - 0.14, door + 0.14], [0.12, tall - 0.9], d);
        for (const e of sides)
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++) {
              const span = (d[1] - d[0]) / 2,
                u = door + e * 0.16;
              const lo = d[0] + i * span + inward * 0.1,
                hi = d[0] + (i + 1) * span - inward * 0.1;
              const y0 = (j ? 3.9 : 1.2) * scale,
                y1 = (j ? 6.4 : 3.6) * scale;
              const spot = (w: number, y: number): Point =>
                along === "x" ? [u, y, w] : [w, y, u];
              m.panel(
                p.plate,
                spot(lo, y0),
                spot(hi, y1),
                along === "x" ? [e, 0, 0] : [0, 0, e],
              );
            }
        for (const y of [0.9, 3.6, 6.4])
          box(
            p.brass,
            [door - 0.2, door + 0.2],
            [y * scale, (y + 0.3) * scale],
            d,
          );
      }
    }
    run(along, at, to, line);
  }
  return m.done();
}

// Solomon's own buildings stood close by. The House of the Forest of Lebanon
// measured a hundred by fifty by thirty cubits (1 Kings 7:2). Their places
// and their outlines are guesses.
function palace(p: Surfaces) {
  const m = new Build();
  const y = -4;
  const hallOf = (x: Span, z: Span, h: number, rows: number) => {
    m.block(p.stone, x, [y, y + h], z);
    m.block(
      p.stone,
      [x[0] - 0.4, x[1] + 0.4],
      [y, y + 1.4],
      [z[0] - 0.4, z[1] + 0.4],
    );
    m.block(
      p.plaster,
      [x[0] + 1, x[1] - 1],
      [y + h, y + h + 0.1],
      [z[0] + 1, z[1] - 1],
    );
    cornice(m, p, x, y + h, z[0], -1);
    cornice(m, p, x, y + h, z[1], 1);
    cornice(m, p, z, y + h, x[0], -1, 1, true);
    cornice(m, p, z, y + h, x[1], 1, 1, true);
    // "Artistic window frames in three rows" (1 Kings 7:4).
    for (let r = 0; r < rows; r++) {
      const h0 = y + h - 7 - r * 7.4;
      for (let a = x[0] + 4; a < x[1] - 2; a += 6)
        for (const [edge, s] of [
          [z[0], -1],
          [z[1], 1],
        ])
          opening(m, p, (u, v, d) => [a + u, v, edge - s * d], h0);
      for (let a = z[0] + 4; a < z[1] - 2; a += 6)
        for (const [edge, s] of [
          [x[0], -1],
          [x[1], 1],
        ])
          opening(m, p, (u, v, d) => [edge - s * d, v, a + u], h0);
    }
  };
  hallOf([-62, 38], [128, 178], 30, 3);
  hallOf([54, 96], [126, 160], 24, 2);
  hallOf([-104, -72], [130, 172], 22, 2);
  // The porch of pillars (1 Kings 7:6).
  for (let x = -40; x <= 20; x += 7.5) {
    m.rod(p.cedar, [x, y, 122], [x, y + 14, 122], 1.05, 0.9, 16);
    m.block(p.stone, [x - 1.5, x + 1.5], [y, y + 0.8], [120.5, 123.5]);
    m.block(p.stone, [x - 1.5, x + 1.5], [y + 13.4, y + 14.2], [120.5, 123.5]);
  }
  m.block(p.cedar, [-43, 23], [y + 14.2, y + 15.8], [120.6, 128]);
  m.block(p.stone, [-43.4, 23.4], [y + 15.8, y + 16.8], [120.2, 128]);
  return m.done();
}
function opening(
  m: Build,
  p: Surfaces,
  at: (a: number, y: number, d: number) => Point,
  y: number,
) {
  m.frame(p.stone, at, 0.8, [y, y + 3], [-0.3, 0.05], 0.5, true);
  const a = at(-0.8, y, -0.04),
    b = at(0.8, y + 3, 0.2);
  m.block(p.black, [a[0], b[0]], [a[1], b[1]], [a[2], b[2]]);
}

export const great = { west: -128, east: 150, north: -92, south: 104 };
// Two surfaces in one plane flicker, so parts that meet flush stand a hair apart.
function nudge(part: T.Object3D, x: number, y: number, z: number) {
  part.traverse(o => (o as T.Mesh).geometry?.translate(x, y, z));
  return part;
}
export function structures(p: Surfaces, fabric: T.MeshStandardMaterial) {
  const temple = new T.Group(),
    rooms = new T.Group();
  for (const s of sides) {
    temple.add(flank(p, s));
    rooms.add(nudge(annex(p, s), 0, 0.01, s * 0.01));
  }
  temple.add(rear(p), core(p));
  const front = new T.Group();
  front.add(nudge(facade(p), 0.01, 0.01, 0));
  const upper = new T.Group();
  upper.add(nudge(roofs(p), 0, 0.02, 0));
  const inner = new T.Group();
  inner.add(
    enclosure(
      p,
      {
        west: court.west,
        east: court.east,
        north: -court.side,
        south: court.side,
      },
      [
        { side: "east", at: 0, half: court.gate },
        { side: "north", at: 18, half: 6 },
        { side: "south", at: 18, half: 6 },
      ],
      1,
    ),
  );
  const outer = new T.Group();
  outer.add(
    enclosure(
      p,
      great,
      [
        { side: "east", at: 0, half: 10 },
        { side: "south", at: 18, half: 8 },
      ],
      1.45,
    ),
  );
  return {
    house: temple,
    "side-rooms": rooms,
    porch: front,
    ceiling: upper,
    "inner-court": inner,
    "great-court": outer,
    doors: screen(p),
    veil: veil(p, fabric),
    palace: palace(p),
  };
}
