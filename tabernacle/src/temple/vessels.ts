import * as T from "three/webgpu";
import { horn } from "../horn.js";
import { Build, type Point } from "./build.js";
import type { Surfaces } from "./surfaces.js";
import { altar, floor, pillar, ramp, sea, stage, stands } from "./plan.js";
import { bloom } from "./house.js";

const { PI, sin, cos } = Math;
const sides = [-1, 1] as const;
const V = T.Vector3;
const around = (n: number, r: number, y: number, shift = 0): Point[] =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + shift) / n) * 2 * PI;
    return [r * cos(a), y, r * sin(a)];
  });

// ------------------------------------------------------------- Jachin, Boaz

// Eighteen cubits high and twelve around, with bowl-shaped capitals of five
// cubits, nets, chains, two hundred pomegranates and lily-work
// (1 Kings 7:15–22, 41–42).
function column(p: Surfaces, at: Point) {
  const m = new Build();
  const [x, y0, z] = at;
  const r = pillar.radius;
  const put = (mat: T.MeshStandardMaterial, g: T.BufferGeometry) =>
    m.shape(mat, g, at);
  const lathe = (
    mat: T.MeshStandardMaterial,
    profile: [number, number][],
    n = 72,
  ) => m.turned(mat, profile, at, n);
  lathe(p.bronze, [
    [0, 0],
    [r + 0.75, 0],
    [r + 0.75, 0.32],
    [r + 0.5, 0.42],
    [r + 0.55, 0.62],
    [r + 0.28, 0.86],
    [r + 0.06, 1.05],
    [r, 1.3],
    [r * 0.94, 17.1],
    [r + 0.05, 17.3],
    [r + 0.2, 17.55],
    [r + 0.05, 17.82],
    [r - 0.05, 18],
    [0, 18],
  ]);
  for (const y of [1.2, 6.2, 11.6, 16.9])
    m.ring(p.brass, r + 0.01, 0.075, [x, y0 + y, z]);
  // The swelling bowl of the capital.
  const bulge = (u: number) =>
    r - 0.15 + 0.92 * sin(PI * Math.min(1, 0.08 + u * 0.84)) ** 0.8;
  const low = 18,
    tall = 3.1;
  lathe(
    p.bronze,
    Array.from(
      { length: 22 },
      (_, i) => [bulge(i / 21), low + (tall * i) / 21] as [number, number],
    ),
  );
  // Checker work: a net of crossing cords over the bowl.
  for (let i = 0; i < 28; i++)
    for (const s of sides) {
      const points = Array.from({ length: 9 }, (_, k) => {
        const u = 0.12 + (0.76 * k) / 8;
        const a = (i / 28) * 2 * PI + s * u * 0.86;
        const q = bulge(u) + 0.03;
        return new V(q * cos(a), low + tall * u, q * sin(a));
      });
      put(
        p.brass,
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 12, 0.036, 5),
      );
    }
  // Seven wreaths of chain on each capital.
  for (let i = 0; i < 7; i++) {
    const a0 = (i / 7) * 2 * PI;
    for (let k = 0; k <= 18; k++) {
      const u = k / 18;
      const a = a0 + (u * 2 * PI) / 7;
      const h = 0.9 - 0.42 * sin(PI * u);
      const q = bulge(h) + 0.1;
      const link = new T.TorusGeometry(0.085, 0.03, 5, 10).scale(1.4, 1, 1);
      if (k % 2) link.rotateX(PI / 2);
      link.rotateZ(-0.7 * cos(PI * u)).rotateY(-a + PI / 2);
      link.translate(q * cos(a), low + tall * h, q * sin(a));
      put(p.brass, link);
    }
  }
  // A hundred pomegranates in each of two rows.
  for (const u of [0.07, 0.95]) {
    const q = bulge(u) + 0.16;
    for (const [px, py, pz] of around(100, q, low + tall * u)) {
      const fruit = new T.SphereGeometry(0.088, 7, 5);
      fruit.translate(px, py, pz);
      put(p.brass, fruit);
      const crown = new T.ConeGeometry(0.045, 0.09, 5, 1, true).rotateX(PI);
      crown.translate(px, py - 0.11, pz);
      put(p.bronze, crown);
    }
  }
  // Lily petals open above the bowl.
  for (const [count, r0, r1, h0, h1, shift, mat] of [
    [12, r - 0.1, r + 1.35, low + tall - 0.05, low + 5, 0, p.bronze],
    [12, r - 0.35, r + 0.7, low + tall, low + 5.35, 0.5, p.brass],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const a = ((i + shift) / count) * 2 * PI;
      const petal = new T.PlaneGeometry(1, 1, 8, 12);
      const q = petal.attributes.position;
      for (let j = 0; j < q.count; j++) {
        const across = q.getX(j) * 2,
          u = q.getY(j) + 0.5;
        const w = 0.68 * sin(PI * (0.17 + 0.8 * u)) ** 0.75;
        const out = r0 + (r1 - r0) * u ** 2.3 - 0.12 * (1 - across ** 2) * u;
        const b = a + (across * w) / Math.max(1, out);
        const lift = h0 + (h1 - h0) * (u - 0.13 * Math.max(0, u - 0.78) * 4);
        q.setXYZ(j, out * cos(b), lift, out * sin(b));
      }
      petal.computeVertexNormals();
      const back = petal.clone();
      const index = back.index!;
      for (let j = 0; j < index.count; j += 3) {
        const t = index.getX(j);
        index.setX(j, index.getX(j + 1));
        index.setX(j + 1, t);
      }
      back.computeVertexNormals();
      put(mat, petal);
      put(mat, back);
    }
  }
  lathe(p.bronze, [
    [r - 0.2, low + tall - 0.1],
    [r - 0.35, low + 4.1],
    [r - 0.1, low + 4.7],
    [0, low + 4.75],
  ]);
  return m.done();
}

// ----------------------------------------------------------------- the sea

// Ten cubits from brim to brim and five high, a handbreadth thick, with its
// brim like a lily and two rows of gourds beneath (1 Kings 7:23–26).
export const oxBack = 3.42;
function basinSea(p: Surfaces) {
  const m = new Build();
  const at: Point = [sea.x, oxBack, sea.z];
  m.turned(
    p.bronze,
    [
      [0, 0],
      [1.8, 0.02],
      [3.3, 0.34],
      [4.2, 1.02],
      [4.55, 2],
      [4.55, 3.2],
      [4.5, 4.1],
      [4.62, 4.62],
      [5, 5],
      [5.03, 5.03],
      [4.96, 5.05],
      [4.55, 4.68],
      [4.38, 4.2],
      [4.38, 3],
      [4.2, 2],
      [3.3, 0.8],
      [0, 0.4],
    ],
    at,
    128,
  );
  for (const y of [4.02, 3.62, 3.2])
    m.ring(p.brass, 4.55, 0.04, [sea.x, oxBack + y, sea.z], 128);
  for (const y of [3.82, 3.41])
    for (const [x, , z] of around(300, 4.58, 0, y > 3.5 ? 0.5 : 0))
      m.shape(p.brass, new T.SphereGeometry(0.052, 6, 4).scale(1, 1.9, 1.2), [
        sea.x + x,
        oxBack + y,
        sea.z + z,
      ]);
  // Petals pressed into the flaring brim.
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * PI;
    const rib = new T.CatmullRomCurve3(
      [
        [4.53, 4.12],
        [4.66, 4.62],
        [5.02, 5.02],
      ].map(([r, y]) => new V(r * cos(a), y, r * sin(a))),
    );
    m.shape(p.brass, new T.TubeGeometry(rib, 6, 0.035, 5), at);
  }
  // A drum joins the bowl to the backs of the oxen.
  m.turned(
    p.bronze,
    [
      [2.9, -0.55],
      [3.1, -0.5],
      [3.05, -0.2],
      [2.6, 0.12],
      [2.5, 0.3],
    ],
    at,
    96,
  );
  m.turned(
    p.dark,
    [
      [0, -0.5],
      [2.9, -0.5],
    ],
    at,
    48,
  );
  return m.done();
}

// ------------------------------------------------------- the wheeled stands

// Four cubits square and three high, on wheels of a cubit and a half, with
// lions, oxen and cherubim on the panels (1 Kings 7:27–39). Bronze stands
// from Cyprus show the same wheels and open frames on a small scale.
function stand(p: Surfaces) {
  const m = new Build();
  const w = 2;
  for (const a of sides)
    for (const b of sides) {
      m.block(
        p.bronze,
        [a * (w - 0.13) - 0.13, a * (w - 0.13) + 0.13],
        [0.72, 4.15],
        [b * (w - 0.13) - 0.13, b * (w - 0.13) + 0.13],
      );
      m.shape(p.brass, new T.SphereGeometry(0.2, 14, 10), [
        a * (w - 0.13),
        4.28,
        b * (w - 0.13),
      ]);
    }
  for (let face = 0; face < 4; face++) {
    const q = (x: number, y: number, z: number): Point =>
      face === 0
        ? [x, y, z]
        : face === 1
          ? [z, y, -x]
          : face === 2
            ? [-x, y, -z]
            : [-z, y, x];
    const box = (
      mat: T.MeshStandardMaterial,
      x: [number, number],
      y: [number, number],
      z: [number, number],
    ) => {
      const a = q(x[0], y[0], z[0]),
        b = q(x[1], y[1], z[1]);
      m.block(mat, [a[0], b[0]], [a[1], b[1]], [a[2], b[2]]);
    };
    for (const y of [1.2, 2.5, 3.9])
      box(p.brass, [-w, w], [y - 0.1, y + 0.1], [w - 0.24, w + 0.02]);
    box(p.bronze, [-w + 0.2, w - 0.2], [1.3, 2.4], [w - 0.16, w - 0.08]);
    box(p.bronze, [-w + 0.2, w - 0.2], [2.6, 3.8], [w - 0.16, w - 0.08]);
    for (const x of [-0.62, 0.62])
      box(p.brass, [x - 0.06, x + 0.06], [1.2, 3.9], [w - 0.2, w]);
    const kinds = ["lion", "cherub", "ox"] as const;
    for (const [i, x] of [-1.24, 0, 1.24].entries())
      for (const [j, y] of [1.42, 2.76].entries()) {
        const g = emblem(kinds[(i + j + face) % 3]);
        g.translate(x, y, w - 0.08);
        if (face) g.rotateY((face * PI) / 2);
        m.shape(p.brass, g);
      }
    // Wreaths of beveled work hang under the panels.
    for (let k = -3; k <= 3; k++) {
      const swag = new T.TorusGeometry(0.24, 0.035, 5, 12, PI).rotateZ(PI);
      const [sx, sy, sz] = q(k * 0.52, 1.1, w - 0.05);
      if (face % 2) swag.rotateY(PI / 2);
      m.shape(p.brass, swag, [sx, sy, sz]);
    }
  }
  // Four wheels "like chariot wheels", with axles, rims, spokes and hubs.
  for (const a of sides) {
    m.rod(
      p.bronze,
      [a * 1.32, 0.75, -w - 0.3],
      [a * 1.32, 0.75, w + 0.3],
      0.085,
      0.085,
      12,
    );
    for (const b of sides) {
      const at: Point = [a * 1.32, 0.75, b * (w + 0.16)];
      m.shape(p.bronze, new T.TorusGeometry(0.66, 0.09, 8, 28), at);
      m.shape(
        p.brass,
        new T.CylinderGeometry(0.17, 0.17, 0.3, 20).rotateX(PI / 2),
        at,
      );
      for (let i = 0; i < 6; i++)
        m.shape(
          p.bronze,
          new T.CylinderGeometry(0.045, 0.065, 0.6, 8)
            .translate(0, 0.36, 0)
            .rotateZ((i * PI) / 3),
          at,
        );
    }
  }
  m.block(p.bronze, [-w, w], [3.98, 4.14], [-w, w]);
  // The round band above, and the basin of four cubits.
  m.turned(
    p.bronze,
    [
      [1.45, 4.1],
      [1.3, 4.3],
      [1.25, 4.62],
      [1.4, 4.72],
    ],
    [0, 0, 0],
    56,
  );
  m.turned(
    p.bronze,
    [
      [0, 4.62],
      [0.9, 4.64],
      [1.6, 4.98],
      [1.92, 5.55],
      [2, 5.98],
      [2.06, 6.06],
      [1.96, 6.08],
      [1.84, 5.6],
      [1.5, 5.12],
      [0, 4.8],
    ],
    [0, 0, 0],
    72,
  );
  m.ring(p.brass, 1.95, 0.05, [0, 5.72, 0], 72);
  for (const [x, , z] of around(28, 1.98, 0))
    m.shape(p.brass, new T.SphereGeometry(0.06, 8, 6), [x, 5.86, z]);
  return m;
}
// Small animals in relief, modelled with a few rounded forms.
function emblem(kind: "lion" | "ox" | "cherub") {
  const parts: T.BufferGeometry[] = [];
  const oval = (
    x: number,
    y: number,
    w: number,
    h: number,
    turn = 0,
    d = 0.07,
  ) =>
    parts.push(
      new T.SphereGeometry(1, 9, 6)
        .scale(w, h, d)
        .rotateZ(turn)
        .translate(x, y, 0),
    );
  oval(0, 0.5, 0.3, 0.14);
  for (const x of [-0.24, -0.15, 0.16, 0.25])
    oval(x, 0.24, 0.042, 0.2, x * 0.3, 0.05);
  if (kind === "lion") {
    oval(0.28, 0.6, 0.17, 0.2, 0, 0.085);
    oval(0.36, 0.64, 0.12, 0.1, 0, 0.11);
    oval(-0.38, 0.62, 0.03, 0.17, 0.5, 0.04);
  } else if (kind === "ox") {
    oval(0.33, 0.6, 0.16, 0.1, 0.6, 0.08);
    oval(0.42, 0.62, 0.11, 0.07, -0.5, 0.1);
    oval(0.37, 0.76, 0.025, 0.09, -0.5, 0.05);
    oval(-0.32, 0.4, 0.022, 0.18, 0, 0.04);
  } else {
    oval(0.27, 0.66, 0.08, 0.17, -0.1, 0.08);
    oval(0.29, 0.84, 0.085, 0.1, 0, 0.1);
    for (let i = 0; i < 5; i++)
      oval(
        -0.02 - i * 0.055,
        0.74 - i * 0.02,
        0.035,
        0.24 - i * 0.02,
        0.75 + i * 0.12,
        0.06,
      );
  }
  return merge(parts);
}
function merge(parts: T.BufferGeometry[]) {
  const total = parts.map(g => (g.index ? g.toNonIndexed() : g));
  const out = new T.BufferGeometry();
  for (const [name, size] of [
    ["position", 3],
    ["normal", 3],
    ["uv", 2],
  ] as const) {
    const all = total.flatMap(g => Array.from(g.attributes[name].array));
    out.setAttribute(name, new T.Float32BufferAttribute(all, size));
  }
  return out;
}
function lavers(p: Surfaces) {
  const m = stand(p);
  const model = m.done();
  const group = new T.Group();
  for (const { x, z } of stands) {
    const copy = model.clone();
    copy.position.set(x, 0, z);
    group.add(copy);
  }
  return group;
}

// ------------------------------------------------------------------- altar

// Twenty cubits square and ten high (2 Chronicles 4:1). The two stages, the
// horns and the ramp are reconstructions.
export const hearth = altar.top + 0.9;
function greatAltar(p: Surfaces) {
  const m = new Build();
  const { x, half, top } = altar;
  const tier = (h: number, y0: number, y1: number) => {
    m.block(p.bronze, [x - h, x + h], [y0, y1], [-h, h]);
    for (let face = 0; face < 4; face++) {
      const at = (a: number, y: number, d: number): Point => {
        const o = h + d;
        return face === 0
          ? [x + o, y, a]
          : face === 1
            ? [x - o, y, a]
            : face === 2
              ? [x + a, y, o]
              : [x + a, y, -o];
      };
      const box = (
        mat: T.MeshStandardMaterial,
        a: [number, number],
        y: [number, number],
        d: [number, number],
      ) => {
        const q = at(a[0], y[0], d[0]),
          r = at(a[1], y[1], d[1]);
        m.block(mat, [q[0], r[0]], [q[1], r[1]], [q[2], r[2]]);
      };
      for (const [y, t, d] of [
        [y0, 0.55, 0.2],
        [y1 - 0.5, 0.52, 0.22],
      ])
        box(p.brass, [-h - d, h + d], [y, y + t], [-0.1, d]);
      const n = 6;
      for (let i = 0; i <= n; i++) {
        const a = -h + (2 * h * i) / n;
        const out: Point =
          face === 0
            ? [1, 0, 0]
            : face === 1
              ? [-1, 0, 0]
              : [0, 0, face === 2 ? 1 : -1];
        if (i < n)
          m.panel(
            p.plate,
            at(a + 0.2, y0 + 0.55, 0.04),
            at(a + (2 * h) / n - 0.2, y1 - 0.5, 0.04),
            out,
          );
        if (face === 2 && Math.abs(a) < ramp.half) continue;
        box(p.brass, [a - 0.2, a + 0.2], [y0, y1], [-0.1, 0.12]);
        for (let y = y0 + 0.9; y < y1 - 0.6; y += 0.7) {
          const [rx, ry, rz] = at(a, y, 0.12);
          m.shape(p.bronze, new T.SphereGeometry(0.1, 8, 6), [rx, ry, rz]);
        }
      }
    }
  };
  tier(half, 0, 4.6);
  tier(half - 0.9, 4.6, top);
  // A raised curb contains the wood and leaves a walk for the priests.
  const pit = 5.6;
  for (const s of sides) {
    m.block(
      p.dark,
      [x - pit, x + pit],
      [top, top + 0.7],
      [s * (pit - 0.5), s * pit],
    );
    m.block(
      p.dark,
      [x + s * (pit - 0.5), x + s * pit],
      [top, top + 0.7],
      [-pit, pit],
    );
  }
  m.block(
    p.black,
    [x - pit + 0.4, x + pit - 0.4],
    [top, top + 0.32],
    [-pit + 0.4, pit - 0.4],
  );
  for (const a of sides)
    for (const b of sides) {
      const c = half - 1.7;
      m.block(
        p.bronze,
        [x + a * c - 0.72, x + a * c + 0.72],
        [top, top + 0.5],
        [b * c - 0.72, b * c + 0.72],
      );
      m.shape(
        p.bronze,
        horn(
          [
            [a * c, top + 0.35, b * c],
            [a * (c + 0.05), top + 1.1, b * (c + 0.05)],
            [a * (c + 0.22), top + 1.75, b * (c + 0.22)],
            [a * (c + 0.5), top + 2.2, b * (c + 0.5)],
          ],
          0.62,
          0.1,
        ),
        [x, 0, 0],
      );
    }
  // Logs in crossed tiers.
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 1.08 + 0.12 * sin(i * 5 + layer);
      const l = 4.4 + 0.4 * sin(i * 3 + layer * 2);
      const y = top + 0.52 + layer * 0.42;
      const r = 0.23 + 0.03 * cos(i * 2.7);
      if (layer % 2)
        m.rod(
          p.olive,
          [x - l, y, a],
          [x + l, y, a + 0.2 * sin(i)],
          r,
          r * 0.9,
          9,
        );
      else
        m.rod(
          p.olive,
          [x + a, y, -l],
          [x + a + 0.2 * sin(i), y, l],
          r,
          r * 0.9,
          9,
        );
    }
  const group = m.done();
  const way = new Build();
  const face = new T.Shape(
    [
      [ramp.from, 0],
      [9, 0],
      [9, top],
      [ramp.to, top],
    ].map(([a, b]) => new T.Vector2(a, b)),
  );
  way.shape(
    p.stone,
    new T.ExtrudeGeometry(face, {
      depth: 2 * ramp.half,
      bevelEnabled: false,
    }).rotateY(-PI / 2),
    [x + ramp.half, 0, 0],
  );
  const slope = Math.atan2(top, ramp.from - ramp.to);
  const length = Math.hypot(top, ramp.from - ramp.to);
  for (const s of sides) {
    const curb = new T.BoxGeometry(0.5, 0.6, length).rotateX(slope);
    way.shape(p.stone, curb, [
      x + s * (ramp.half - 0.05),
      top / 2 + 0.16,
      (ramp.from + ramp.to) / 2,
    ]);
  }
  group.add(way.done());
  return group;
}

// The bronze platform, five by five by three cubits (2 Chronicles 6:13).
function scaffold(p: Surfaces) {
  const m = new Build();
  const w = stage.width / 2,
    { x, height: h } = stage;
  m.block(p.bronze, [x - w, x + w], [0.35, h - 0.3], [-w, w]);
  m.block(p.brass, [x - w - 0.2, x + w + 0.2], [0, 0.4], [-w - 0.2, w + 0.2]);
  m.block(
    p.brass,
    [x - w - 0.14, x + w + 0.14],
    [h - 0.34, h],
    [-w - 0.14, w + 0.14],
  );
  for (let i = -2; i <= 2; i++)
    for (const s of sides) {
      m.shape(p.brass, bloom(0.36).rotateX((-s * PI) / 2), [
        x + i * 0.95,
        h / 2,
        s * w,
      ]);
      if (s > 0)
        m.shape(p.brass, bloom(0.36).rotateZ(PI / 2), [
          x + s * w,
          h / 2,
          i * 0.95,
        ]);
    }
  for (let i = 0; i < 4; i++)
    m.block(
      p.bronze,
      [x - w - 0.8 * (4 - i), x - w],
      [0, ((i + 1) * h) / 5],
      [-1.3, 1.3],
    );
  return m.done();
}

export function vessels(p: Surfaces) {
  const at = (s: number): Point => [pillar.x, floor, s * pillar.z];
  // "He named the pillar on the south Jachin" (1 Kings 7:21).
  return {
    jachin: column(p, at(1)),
    boaz: column(p, at(-1)),
    sea: basinSea(p),
    stands: lavers(p),
    altar: greatAltar(p),
    platform: scaffold(p),
  };
}
