import * as T from "three/webgpu";
import { Sculpture, curls, lines, noise, type Vec } from "./sculpt.js";
import { beastJoints, builds, limbs } from "./beast-rig.js";
import type { Animal } from "./ceremonies/lessons.js";

const { smoothstep, lerp } = T.MathUtils;
type Coat = {
  body: number;
  leg: number;
  face: number;
  nose: number;
  horn: number;
};
const coats: Record<Animal, Coat> = {
  bull: {
    body: 0xa04c26,
    leg: 0x70341a,
    face: 0x874020,
    nose: 0x5a3a30,
    horn: 0xcdb893,
  },
  calf: {
    body: 0xb9703f,
    leg: 0x945430,
    face: 0xa66038,
    nose: 0x5a352b,
    horn: 0xcdb893,
  },
  ram: {
    body: 0xd8c7a4,
    leg: 0xa78f72,
    face: 0xb59d80,
    nose: 0x6f5548,
    horn: 0x8d6f4b,
  },
  lamb: {
    body: 0xe6d9bd,
    leg: 0xc6b293,
    face: 0xd2bfa1,
    nose: 0x8f7063,
    horn: 0,
  },
  goat: {
    body: 0x7c5a42,
    leg: 0x46322a,
    face: 0x8a6549,
    nose: 0x3a2822,
    horn: 0x8a745a,
  },
};

function beast(kind: Animal) {
  const {
    height: h,
    width: w,
    trunk: t,
    neck,
    poll,
    muzzle,
    limb,
    wool,
  } = builds[kind];
  const c = coats[kind];
  const s = new Sculpture(beastJoints(kind).map(([name]) => name));
  const cow = kind === "bull" || kind === "calf";
  const p = (x: number, y: number, z: number): Vec => [x * h, y * h, z * t * h];
  const r = (x: number, y: number, z: number): Vec => [x * h, y * h, z * t * h];
  const k = (n: number) => n * h;

  // Ribcage, shoulders, belly and haunches.
  s.oval("chest", c.body, p(0, 0.715, -0.14), r(w, 0.245, 0.36), k(0.08));
  s.oval("chest", c.body, p(0, 0.69, -0.4), r(w * 0.78, 0.2, 0.17), k(0.09));
  s.oval(
    "pelvis",
    c.body,
    p(0, cow ? 0.68 : 0.7, 0.14),
    r(w * 1.02, cow ? 0.215 : 0.2, 0.3),
    k(0.09),
  );
  s.oval("pelvis", c.body, p(0, 0.77, 0.4), r(w * 0.82, 0.18, 0.18), k(0.09));
  s.cone(
    "chest",
    c.body,
    p(0, 0.925, -0.38),
    p(0, 0.905, 0.05),
    k(0.055),
    k(0.045),
    k(0.09),
  );
  s.cone(
    "pelvis",
    c.body,
    p(0, 0.905, 0.05),
    p(0, 0.915, 0.48),
    k(0.045),
    k(0.05),
    k(0.09),
  );
  if (kind === "bull")
    s.oval("chest", c.body, p(0, 0.95, -0.4), r(0.1, 0.11, 0.17), k(0.1));
  // Neck and dewlap.
  const [ny, nz] = neck,
    [py, pz] = poll,
    [my, mz] = muzzle;
  const thick = cow ? (kind === "bull" ? 0.175 : 0.125) : wool ? 0.135 : 0.1;
  s.cone(
    "neck",
    c.body,
    p(0, ny - 0.05, nz + 0.05),
    p(0, lerp(ny, py, 0.5) - 0.02, lerp(nz, pz, 0.5)),
    k(thick),
    k(thick * 0.82),
    k(0.1),
    0.72,
  );
  s.cone(
    "neck",
    c.body,
    p(0, lerp(ny, py, 0.5) - 0.02, lerp(nz, pz, 0.5)),
    p(0, py - 0.05, pz + 0.05),
    k(thick * 0.82),
    k(thick * 0.58),
    k(0.07),
    0.74,
  );
  if (cow) {
    const deep = kind === "bull" ? 1 : 0.55;
    s.cone(
      "neck",
      c.body,
      p(0, 0.86, -0.78),
      p(0, 0.6, -0.6),
      k(0.03),
      k(0.05 * deep),
      k(0.09),
      0.55,
    );
    s.cone(
      "chest",
      c.body,
      p(0, 0.62, -0.6),
      p(0, 0.46, -0.44),
      k(0.05 * deep),
      k(0.05),
      k(0.1),
      0.6,
    );
  }

  // Skull, cheeks and muzzle follow the slope from the poll to the lips.
  const f = (u: number, v: number, x = 0): Vec => {
    const dy = my - py,
      dz = (mz - pz) * t;
    const l = Math.hypot(dy, dz);
    // The second value is measured above the line of the face.
    return [
      x * h,
      (py + dy * u + (-dz / l) * v) * h,
      (pz * t + dz * u + (dy / l) * v) * h,
    ];
  };
  const size = cow ? (kind === "bull" ? 1 : 0.84) : 0.8;
  const q = (n: number) => k(n * size);
  s.oval("head", c.face, f(0.12, -0.02), [q(0.094), q(0.088), q(0.1)], k(0.05));
  s.cone(
    "head",
    c.face,
    f(0.2, -0.018),
    f(0.92, -0.026),
    q(0.088),
    q(0.056),
    k(0.04),
    0.86,
  );
  s.oval(
    "head",
    c.face,
    f(0.95, -0.03),
    [q(0.062), q(0.056), q(0.05)],
    k(0.03),
  );
  s.oval(
    "head",
    c.nose,
    f(1.04, -0.006),
    [q(cow ? 0.05 : 0.032), q(0.03), q(0.03)],
    k(0.014),
  );
  s.cone(
    "jaw",
    c.face,
    f(0.2, -0.092),
    f(0.84, -0.082),
    q(0.052),
    q(0.032),
    k(0.03),
    0.9,
  );
  s.oval(
    "jaw",
    c.face,
    f(0.9, -0.082),
    [q(0.036), q(0.026), q(0.036)],
    k(0.02),
  );
  for (const side of [-1, 1]) {
    const e = side < 0 ? "L" : "R";
    s.oval(
      "head",
      c.face,
      f(0.3, -0.07, side * 0.045 * size),
      [q(0.04), q(0.055), q(0.07)],
      k(0.04),
    );
    // Brow, eyelids and a dark wet eye on the side of the head.
    s.oval(
      "head",
      c.face,
      f(0.3, 0.028, side * 0.07 * size),
      [q(0.027), q(0.02), q(0.036)],
      k(0.025),
    );
    s.oval(
      "head",
      0x0a0504,
      f(0.33, 0.006, side * 0.08 * size),
      [q(0.0205), q(0.02), q(0.0245)],
      k(0.002),
    );
    s.cone(
      "head",
      c.face,
      f(0.22, 0.029, side * 0.084 * size),
      f(0.45, 0.026, side * 0.078 * size),
      q(0.0075),
      q(0.006),
      k(0.008),
    );
    s.cone(
      "head",
      c.face,
      f(0.23, -0.018, side * 0.083 * size),
      f(0.44, -0.017, side * 0.075 * size),
      q(0.007),
      q(0.006),
      k(0.008),
    );
    s.oval(
      "head",
      0x140a08,
      f(1.05, 0.003, side * 0.029 * size),
      [q(0.0115), q(0.0095), q(0.017)],
      k(0.01),
      [0, 0, 0],
      true,
    );
    // Ears stand out sideways, or droop on the goat.
    const droop = kind === "goat" ? -0.13 : cow ? -0.015 : -0.045;
    const root = f(0.06, -0.012, side * 0.075 * size),
      tip: Vec = [
        root[0] + side * k(cow ? 0.135 : 0.1),
        root[1] + k(droop),
        root[2] + k(0.012),
      ];
    const blade = (
      inset: number,
      color: number,
      a: number,
      b: number,
      blend: number,
      carve = false,
    ) =>
      s.cone(
        "ear" + e,
        color,
        [
          lerp(root[0], tip[0], 0.12),
          lerp(root[1], tip[1], 0.12),
          root[2] - k(inset),
        ],
        [
          lerp(root[0], tip[0], 0.72),
          lerp(root[1], tip[1], 0.72),
          root[2] - k(inset),
        ],
        q(a),
        q(b),
        k(blend),
        1,
        carve,
      );
    blade(0, c.face, 0.021, 0.033, 0.012);
    s.cone(
      "ear" + e,
      c.face,
      [lerp(root[0], tip[0], 0.72), lerp(root[1], tip[1], 0.72), root[2]],
      tip,
      q(0.031),
      q(0.008),
      k(0.012),
    );
    blade(0.03, 0x7c4a3c, 0.012, 0.022, 0.008, true);
    // Horns grow from the poll. The curls of the ram are heavy and ringed.
    const horn: Vec[] =
      kind === "bull"
        ? [
            [0.05, 0.05, 0.02],
            [0.115, 0.066, 0.015],
            [0.175, 0.1, -0.03],
            [0.195, 0.16, -0.06],
          ]
        : kind === "goat"
          ? [
              [0.03, 0.05, 0.0],
              [0.04, 0.13, 0.04],
              [0.06, 0.19, 0.11],
              [0.09, 0.215, 0.2],
              [0.12, 0.2, 0.27],
            ]
          : kind === "ram"
            ? [
                [0.04, 0.045, 0.01],
                [0.085, 0.085, 0.05],
                [0.125, 0.06, 0.115],
                [0.142, -0.02, 0.135],
                [0.142, -0.095, 0.09],
                [0.145, -0.115, 0.01],
                [0.155, -0.08, -0.05],
                [0.172, -0.03, -0.06],
              ]
            : [];
    const path = horn.length
      ? new T.CatmullRomCurve3(
          horn.map(
            ([x, y, z]) =>
              new T.Vector3(side * x * h, (py + y) * h, (pz * t + z) * h),
          ),
        )
      : undefined;
    if (path) {
      const n = kind === "ram" ? 30 : 14;
      const base = kind === "ram" ? 0.043 : kind === "bull" ? 0.034 : 0.025;
      for (let i = 0; i < n; i++) {
        const radius = (u: number) =>
          k(base * (1 - u) ** 0.65 + 0.003) *
          (kind === "bull" ? 1 : 1 + 0.07 * Math.sin(u * 75));
        s.cone(
          "head",
          c.horn,
          path.getPoint(i / n).toArray(),
          path.getPoint((i + 1) / n).toArray(),
          radius(i / n),
          radius((i + 1) / n),
          k(0.004),
        );
      }
    }

    for (const end of ["fore", "hind"] as const) {
      const [a, b, d, o] = limbs[end].map(([x, y, z]) => p(side * x * w, y, z));
      const bone = (i: number) => end + i + e;
      const m = limb;
      if (end === "fore") {
        s.cone(
          "chest",
          c.body,
          p(side * w * 0.5, 0.86, -0.32),
          p(side * w * 0.62, 0.68, -0.42),
          k(0.075),
          k(0.1),
          k(0.09),
          0.75,
        );
        s.cone(bone(0), c.body, a, b, k(0.088), k(0.074), k(0.07), 0.8);
        s.cone(bone(1), c.leg, b, d, k(0.066 * m), k(0.036 * m), k(0.05), 0.9);
        s.oval(
          bone(1),
          c.leg,
          d,
          [k(0.036 * m), k(0.043), k(0.041 * m)],
          k(0.025),
        );
      } else {
        s.cone(
          "pelvis",
          c.body,
          p(side * w * 0.5, 0.82, 0.4),
          p(side * w * 0.62, 0.7, 0.38),
          k(0.11),
          k(0.125),
          k(0.08),
          0.75,
        );
        s.cone(bone(0), c.body, a, b, k(0.125), k(0.09), k(0.08), 0.72);
        s.cone(
          bone(0),
          c.body,
          p(side * w * 0.6, 0.72, 0.47),
          p(side * w * 0.6, 0.53, 0.43),
          k(0.075),
          k(0.05),
          k(0.08),
          0.75,
        );
        s.cone(bone(1), c.leg, b, d, k(0.078 * m), k(0.032 * m), k(0.06), 0.8);
        s.oval(
          bone(1),
          c.leg,
          [d[0], d[1] + k(0.015), d[2] + k(0.018)],
          [k(0.03 * m), k(0.045), k(0.038 * m)],
          k(0.025),
        );
      }
      const ankle: Vec = [o[0], k(0.105), o[2]];
      s.cone(
        bone(2),
        c.leg,
        d,
        ankle,
        k(0.031 * m),
        k(0.026 * m),
        k(0.025),
        0.9,
      );
      s.oval(
        bone(2),
        c.leg,
        ankle,
        [k(0.032 * m), k(0.032), k(0.034 * m)],
        k(0.02),
      );
      s.cone(
        bone(3),
        c.leg,
        ankle,
        [o[0], k(0.055), o[2] - k(0.026)],
        k(0.026 * m),
        k(0.032 * m),
        k(0.015),
      );
      for (const toe of [-1, 1])
        s.cone(
          bone(3),
          0x1b1310,
          [o[0] + toe * k(0.0165 * m), k(0.04), o[2] - k(0.018)],
          [o[0] + toe * k(0.018 * m), k(0.018), o[2] - k(0.062)],
          k(0.0235 * m),
          k(0.018 * m),
          k(0.004),
        );
    }
  }
  if (kind === "goat") {
    s.cone(
      "jaw",
      c.leg,
      f(0.86, -0.11),
      f(0.7, -0.24),
      q(0.022),
      q(0.008),
      k(0.015),
    );
  }
  // Tail.
  if (cow) {
    s.cone(
      "tail",
      c.body,
      p(0, 0.92, 0.53),
      p(0, 0.68, 0.61),
      k(0.028),
      k(0.0175),
      k(0.03),
    );
    s.cone(
      "tip",
      c.body,
      p(0, 0.68, 0.61),
      p(0, 0.46, 0.6),
      k(0.0165),
      k(0.0135),
      k(0.01),
    );
    s.cone(
      "tip",
      0x1e120d,
      p(0, 0.46, 0.6),
      p(0, 0.33, 0.6),
      k(0.024),
      k(0.026),
      k(0.015),
    );
    s.cone(
      "tip",
      0x1e120d,
      p(0, 0.33, 0.6),
      p(0, 0.27, 0.6),
      k(0.024),
      k(0.006),
      k(0.01),
    );
  } else if (kind === "goat")
    s.cone(
      "tail",
      c.body,
      p(0, 0.9, 0.52),
      p(0, 0.99, 0.62),
      k(0.03),
      k(0.012),
      k(0.02),
    );
  else {
    // A broad tail, as on the fat-tailed sheep of Lev 3:9.
    s.cone(
      "tail",
      c.body,
      p(0, 0.85, 0.52),
      p(0, 0.62, 0.6),
      k(0.06),
      k(0.075),
      k(0.05),
      1.3,
    );
    s.cone(
      "tip",
      c.body,
      p(0, 0.62, 0.6),
      p(0, 0.5, 0.6),
      k(0.07),
      k(0.025),
      k(0.03),
      1.2,
    );
  }

  const face = (x: number, y: number, z: number) => {
    // Bare skin around the muzzle and brow, and smooth horns.
    const a = f(0.06, 0.01),
      b = f(1, -0.03);
    const dy = b[1] - a[1],
      dz = b[2] - a[2];
    const u = T.MathUtils.clamp(
      ((y - a[1]) * dy + (z - a[2]) * dz) / (dy * dy + dz * dz),
      0,
      1,
    );
    const d = Math.hypot(x, y - a[1] - dy * u, z - a[2] - dz * u) / h;
    const wide = kind === "ram" ? 0.19 : kind === "goat" ? 0.17 : 0.125;
    const horns = c.horn ? smoothstep(y / h, py + 0.02, py + 0.07) : 0;
    return Math.max(horns, 1 - smoothstep(d, wide * 0.78, wide * 1.12));
  };
  if (wool)
    s.ripple((x, y, z) => {
      const body = smoothstep(y / h, 0.42, 0.54) * (1 - face(x, y, z));
      if (body < 0.02) return 0;
      const n = 16 / h;
      const near = curls(x * n, y * n, z * n);
      return (
        body *
        wool *
        h *
        (0.047 - 0.043 * near ** 1.25 + 0.005 * noise(x * 46, y * 46, z * 46))
      );
    });
  else
    s.ripple((x, y, z) => {
      const flank = smoothstep(y / h, 0.42, 0.6) * (1 - face(x, y, z));
      const strand = kind === "goat" ? 0.0105 : 0.0022;
      return (
        flank *
          strand *
          h *
          noise(x * (34 / h) * 3, y * (4.5 / h) * 3, z * (30 / h) * 3) +
        flank * 0.004 * h * noise(x * 3, y * 2.5, z * 4)
      );
    });

  const dark = new T.Color(c.leg);
  return s.mesh(
    [
      lines(
        [-0.36 * h, 0.03 * h],
        [-0.1 * h, 0.0105 * h],
        [0.1 * h, 0.03 * h],
        [0.36 * h, 1],
      ).map(x => x + 0.0003),
      lines(
        [-0.02 * h, 0.012 * h],
        [0.11 * h, 0.019 * h],
        [Math.min(my, 0.9) * h - 0.1 * h, 0.013 * h],
        [1.44 * h, 1],
      ),
      lines(
        [(mz * t - 0.12) * h, 0.0105 * h],
        [(pz * t + 0.06) * h, 0.0205 * h],
        [0.72 * t * h, 1],
      ),
    ],
    (at, n, color, bone) => {
      const y = at.y / h;
      const coat = noise(at.x * 5, at.y * 4, at.z * 4);
      if (color.r + color.g < 0.05) return;
      color.multiplyScalar(1 + 0.13 * coat);
      if (!wool) {
        // A darker neck and lower legs, with fine streaks of hair.
        const lower = 1 - smoothstep(y, 0.2, 0.5);
        color.lerp(dark, 0.45 * lower);
        const strand = noise(at.x * 60, at.y * 9, at.z * 40);
        color.multiplyScalar(1 + (kind === "goat" ? 0.34 : 0.1) * strand);
        if (cow && n.y > 0.5) color.multiplyScalar(1.08);
      } else if (bone < 7) {
        const dust = 1 - smoothstep(y, 0.45, 0.85);
        color.r *= 1 - 0.12 * dust;
        color.g *= 1 - 0.18 * dust;
        color.b *= 1 - 0.28 * dust;
      }
    },
    0.022 * h,
  );
}

// Portions laid on the wood. The origin is the underside of each piece.
function cut(kind: "haunch" | "ribs" | "fat") {
  const s = new Sculpture(["root"]);
  const meat = 0x8d2f22,
    fat = 0xe2c7a0,
    bone = 0xeadfc8;
  if (kind === "haunch") {
    s.oval("root", meat, [-0.16, 0.2, 0], [0.31, 0.19, 0.2], 0.1);
    s.cone("root", meat, [0, 0.19, 0], [0.33, 0.13, 0.02], 0.15, 0.075, 0.1);
    s.cone(
      "root",
      bone,
      [0.32, 0.13, 0.02],
      [0.47, 0.115, 0.03],
      0.036,
      0.034,
      0.02,
    );
    s.oval("root", bone, [0.485, 0.115, 0.03], [0.045, 0.043, 0.055], 0.02);
    s.oval("root", fat, [-0.24, 0.3, -0.02], [0.2, 0.075, 0.13], 0.05);
  } else if (kind === "ribs") {
    s.oval("root", meat, [0, 0.12, 0], [0.4, 0.085, 0.25], 0.06);
    s.cone(
      "root",
      fat,
      [-0.34, 0.19, -0.15],
      [0.34, 0.19, -0.15],
      0.055,
      0.05,
      0.05,
    );
    for (let i = 0; i < 6; i++) {
      const x = -0.32 + i * 0.128;
      s.cone(
        "root",
        bone,
        [x, 0.2, -0.13],
        [x + 0.03, 0.2, 0.1],
        0.023,
        0.022,
        0.022,
      );
      s.cone(
        "root",
        bone,
        [x + 0.03, 0.2, 0.1],
        [x + 0.05, 0.135, 0.3],
        0.022,
        0.018,
        0.022,
      );
    }
  } else {
    for (const [x, y, z, r] of [
      [0, 0.1, 0, 0.17],
      [0.15, 0.09, 0.05, 0.13],
      [-0.16, 0.09, -0.04, 0.14],
      [0.03, 0.16, -0.07, 0.11],
      [-0.06, 0.17, 0.08, 0.1],
    ])
      s.oval("root", fat, [x, y, z], [r, r * 0.62, r * 0.85], 0.045);
    s.oval("root", 0x8a4030, [0.08, 0.15, 0.1], [0.085, 0.05, 0.055], 0.02);
    s.oval("root", 0x8a4030, [-0.11, 0.15, -0.09], [0.08, 0.05, 0.055], 0.02);
  }
  s.ripple(
    (x, y, z) =>
      0.012 * noise(x * 9, y * 9, z * 9) +
      0.005 * noise(x * 26, y * 22, z * 26),
  );
  const tallow = new T.Color(fat);
  return s.mesh(
    [
      lines([-0.55, 0.022], [0.6, 1]),
      lines([-0.05, 0.022], [0.46, 1]),
      lines([-0.36, 0.022], [0.38, 1]),
    ],
    (p, _, color) => {
      if (color.r < color.g * 2.2) return;
      const vein = Math.abs(noise(p.x * 7 + 3, p.y * 7, p.z * 7));
      color.lerp(tallow, 0.5 * (1 - smoothstep(vein, 0.02, 0.12)));
    },
    0.03,
  );
}

export function beasts() {
  return Object.fromEntries([
    ...(Object.keys(coats) as Animal[]).map(kind => [
      "beast-" + kind,
      beast(kind),
    ]),
    ...(["haunch", "ribs", "fat"] as const).map(kind => [
      "cut-" + kind,
      cut(kind),
    ]),
  ]) as Record<string, T.BufferGeometry>;
}
