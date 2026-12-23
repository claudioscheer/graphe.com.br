import * as T from "three/webgpu";
import { Sculpture, lines, noise, type Vec } from "./sculpt.js";
import { headcloth, turban } from "./people-wraps.js";
import {
  person,
  shoulder,
  splay,
  upperArm,
  foreArm,
  faces,
  type Face,
} from "./rig.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const bones = person.map(([name]) => name);
const skin = 0xa8683f;

// Complexions and ages vary the same features. No portrait is implied.
type Look = {
  skin: number;
  hair: number;
  beard: number;
  brow: number;
  nose: number;
  width: number;
  age: number;
};
const looks: Record<Face, Look> = {
  aaron: {
    skin: 0x9c603c,
    hair: 0xbdb3a4,
    beard: 0.36,
    brow: 0.6,
    nose: 1.12,
    width: 1,
    age: 1,
  },
  moses: {
    skin: 0x8f5433,
    hair: 0x9a8f82,
    beard: 0.3,
    brow: 1,
    nose: 1.05,
    width: 1.03,
    age: 0.8,
  },
  priest: {
    skin: 0xa3663f,
    hair: 0x22160f,
    beard: 0.13,
    brow: 0.8,
    nose: 1,
    width: 1,
    age: 0.2,
  },
  young: {
    skin: 0xb3754a,
    hair: 0x2e1b10,
    beard: 0.05,
    brow: 0.4,
    nose: 0.92,
    width: 0.97,
    age: 0,
  },
  elder: {
    skin: 0x90583a,
    hair: 0x55483d,
    beard: 0.2,
    brow: 0.9,
    nose: 1.14,
    width: 1.04,
    age: 0.6,
  },
};

// Facial proportions: the eyes sit halfway up the skull, one eye apart, with
// the base of the nose and the mouth at the lower thirds of the face.
function head(face: Face) {
  const look = looks[face];
  const s = new Sculpture(bones);
  const w = look.width;
  const at = (x: number, y: number, z: number): Vec => [x * w, y, z];
  const c = look.skin;
  const cone = (a: Vec, b: Vec, ra: number, rb: number, blend: number) =>
    s.cone("head", c, a, b, ra, rb, blend);
  const oval = (p: Vec, r: Vec, blend: number, turn?: Vec, carve?: boolean) =>
    s.oval("head", c, p, r, blend, turn, carve);
  s.cone("chest", c, at(0, 2.9, 0.035), at(0, 3, 0.035), 0.16, 0.14, 0.06);
  cone(at(0, 3.08, 0.035), at(0, 3.4, 0.03), 0.128, 0.122, 0.06);
  oval(at(0, 3.572, 0.025), [0.178 * w, 0.198, 0.222], 0.06);
  oval(at(0, 3.45, -0.055), [0.138 * w, 0.19, 0.15], 0.07);
  oval(at(0, 3.305, -0.128), [0.062 * w, 0.046, 0.06], 0.08);
  oval(at(0, 3.605, -0.122), [0.122 * w, 0.08, 0.076], 0.06);
  oval(at(0, 3.378, -0.172), [0.058, 0.042, 0.043], 0.05);
  for (const side of [-1, 1]) {
    cone(
      at(side * 0.116, 3.42, -0.005),
      at(side * 0.062, 3.315, -0.12),
      0.042,
      0.036,
      0.06,
    );
    oval(at(side * 0.1, 3.466, -0.122), [0.044, 0.03, 0.046], 0.07);
    // A wide, soft socket. The eye and its lids are fitted in the scene.
    oval(
      at(side * 0.069, 3.509, -0.232),
      [0.05, 0.03, 0.04],
      0.045,
      [0, 0, 0],
      true,
    );
    cone(
      at(side * 0.026, 3.556, -0.196),
      at(side * 0.112, 3.554, -0.158),
      0.018 + 0.005 * look.brow,
      0.017,
      0.045,
    );
    oval(
      at(side * 0.0245 * look.nose, 3.4345, -0.219),
      [0.0165, 0.016, 0.022],
      0.018,
    );
    oval(
      at(side * 0.0135, 3.42, -0.236),
      [0.0065, 0.006, 0.01],
      0.006,
      [0, 0, 0],
      true,
    );
    oval(at(side * 0.181, 3.488, 0.02), [0.015, 0.055, 0.034], 0.02, [
      0.12,
      side * 0.35,
      0,
    ]);
    oval(
      at(side * 0.193, 3.493, 0.015),
      [0.012, 0.035, 0.019],
      0.01,
      [0, 0, 0],
      true,
    );
  }
  const tip = -0.243 - 0.012 * look.nose;
  cone(at(0, 3.538, -0.196), at(0, 3.478, -0.228), 0.0165, 0.0165, 0.03);
  cone(at(0, 3.478, -0.228), at(0, 3.441, tip), 0.0165, 0.0195, 0.024);
  const lip = new T.Color(c)
    .lerp(new T.Color(0x8a3f34), 0.5)
    .getHex(T.SRGBColorSpace);
  s.oval("head", lip, at(0, 3.3875, -0.208), [0.041, 0.0088, 0.0135], 0.009);
  s.oval("head", lip, at(0, 3.369, -0.205), [0.035, 0.0105, 0.0145], 0.009);

  // Hair at the nape and a full beard that grows from the jaw.
  oval(at(0, 3.545, 0.07), [0.193 * w, 0.2, 0.2], 0.02);
  const drop = look.beard;
  for (const side of [-1, 1]) {
    cone(
      at(side * 0.158, 3.5, -0.03),
      at(side * 0.138, 3.4, -0.045),
      0.024,
      0.034,
      0.03,
    );
    cone(
      at(side * 0.138, 3.4, -0.045),
      at(side * 0.07, 3.3, -0.125),
      0.036,
      0.05,
      0.04,
    );
    // Moustache and brows.
    cone(
      at(side * 0.008, 3.4065, -0.2215),
      at(side * 0.055, 3.383, -0.2),
      0.0115,
      0.0105,
      0.01,
    );
    cone(
      at(side * 0.055, 3.383, -0.2),
      at(side * 0.064, 3.325, -0.172),
      0.012,
      0.02,
      0.02,
    );
    cone(
      at(side * 0.034, 3.558, -0.2145),
      at(side * 0.108, 3.561, -0.1775),
      0.0085,
      0.005,
      0.01,
    );
  }
  oval(at(0, 3.302, -0.148), [0.09, 0.044, 0.062], 0.04);
  // The beard falls as a broad, flat lock that narrows toward its end.
  s.cone(
    "head",
    c,
    at(0, 3.27, -0.135),
    at(0, 3.24 - drop * 0.55, -0.165),
    0.066,
    0.05 + 0.02 * drop,
    0.05,
    1.5,
  );
  if (drop > 0.1)
    s.cone(
      "head",
      c,
      at(0, 3.24 - drop * 0.55, -0.165),
      at(0, 3.23 - drop, -0.185),
      0.05,
      0.02,
      0.05,
      1.5,
    );
  // Where hair grows, from zero on bare skin to one. Strands fray the edge.
  const growth = (x: number, y: number, z: number) => {
    const a = Math.abs(x) / w;
    const fray =
      0.009 * noise(x * 120, y * 20, z * 90) +
      0.005 * noise(x * 40, y * 30, z * 40);
    const soft = (v: number, r = 0.012, rough = 1) =>
      smoothstep(v + rough * fray, -r, r);
    const cheek = z > -0.06 ? 3.47 : lerp(3.4, 3.47, (z + 0.2) / 0.14);
    const mouth = Math.hypot(a / 0.047, (y - 3.377) / 0.0185);
    const jaw =
      soft(cheek - y, 0.016) *
      soft(-0.018 - z - 1.15 * Math.max(0, 3.33 - y)) *
      smoothstep(y, 3.17, 3.215);
    const beard = Math.max(jaw, y < 3.25 && z < -0.125 ? 1 : 0);
    const lip =
      z < -0.17 ? soft(3.418 - y - 0.25 * a, 0.007) * soft(0.075 - a, 0.01) : 0;
    const face =
      Math.max(beard, lip) *
      (z < -0.17 ? smoothstep(mouth + 4 * fray, 0.92, 1.14) : 1);
    const side =
      soft(a - 0.135) * soft(-0.005 - z) * soft(z + 0.075) * soft(y - 3.4);
    const nape =
      soft(z - 0.052 - 0.5 * Math.max(0, 3.42 - y)) * soft(y - 3.32, 0.03);
    const brow =
      z < -0.12
        ? soft(
            0.0115 -
              0.05 * a -
              Math.abs(y - 3.5615 + 7 * (a - 0.075) ** 2) +
              0.002,
            0.006,
            0.3,
          ) *
          soft(a - 0.026, 0.01, 0.4) *
          soft(0.122 - a, 0.016, 0.4)
        : 0;
    return clamp(Math.max(face, side, nape, brow * 0.92), 0, 1);
  };
  s.ripple((x, y, z) => {
    const below = smoothstep(-y, -3.41, -3.34) * smoothstep(-z, 0, 0.09);
    const back = smoothstep(z, 0.05, 0.1) * smoothstep(y, 3.3, 3.36);
    const wave = 0.03 * noise(x * 5, y * 6, z * 5);
    const lips = Math.exp(-((x / 0.045) ** 2) - ((y - 3.378) / 0.022) ** 2);
    return (
      0.0075 *
        below *
        (1 - lips) *
        (noise((x + wave) * 60, y * 9, z * 34) +
          0.6 * noise((x + wave) * 28, y * 5, z * 20)) +
      0.006 * back * noise(x * 40, y * 7, z * 40)
    );
  });
  const tint = new T.Color(c),
    locks = new T.Color(look.hair);
  const ratio = [locks.r / tint.r, locks.g / tint.g, locks.b / tint.b];
  return s.mesh(
    [
      lines([-0.26, 0.02], [-0.125, 0.0078], [0.125, 0.02], [0.26, 1]),
      lines([2.82, 0.026], [3.3, 0.0082], [3.58, 0.026], [3.8, 1]),
      lines([-0.32, 0.0095], [-0.13, 0.022], [0.32, 1]),
    ],
    (p, _, color) => {
      const x = Math.abs(p.x) / w;
      const hairy = growth(p.x, p.y, p.z);
      const strand = noise(p.x * 95, p.y * 13, p.z * 60);
      const flush =
        Math.exp(-(((x - 0.095) / 0.045) ** 2 + ((p.y - 3.45) / 0.045) ** 2)) *
          (p.z < 0 ? 1 : 0) +
        Math.exp(
          -((x / 0.03) ** 2 + ((p.y - 3.44) / 0.025) ** 2) -
            ((p.z + 0.26) / 0.04) ** 2,
        );
      const tone = 0.98 + 0.05 * noise(p.x * 30, p.y * 30, p.z * 30);
      const crease =
        p.y > 3.585 && p.z < -0.1
          ? 1 -
            0.1 *
              look.age *
              Math.max(0, Math.sin(p.y * 260 + 2 * Math.cos(p.x * 18))) ** 4
          : 1;
      color.r *= lerp(
        tone * crease * (1 + 0.1 * flush),
        ratio[0] * (0.95 + 0.3 * strand),
        hairy,
      );
      color.g *= lerp(tone * crease, ratio[1] * (0.95 + 0.3 * strand), hairy);
      color.b *= lerp(tone * crease, ratio[2] * (0.95 + 0.3 * strand), hairy);
    },
    0.03,
  );
}

const armPoint = (side: number, along: number, inward = 0, front = 0): Vec => {
  const x = -side * inward,
    y = -along;
  const a = side * splay;
  return [
    side * shoulder[0] + x * Math.cos(a) - y * Math.sin(a),
    shoulder[1] + x * Math.sin(a) + y * Math.cos(a),
    shoulder[2] - front,
  ];
};
function hands() {
  const s = new Sculpture(bones);
  const L = upperArm,
    F = foreArm;
  for (const side of [-1, 1]) {
    const b = side < 0 ? "L" : "R";
    const p = (along: number, inward = 0, front = 0) =>
      armPoint(side, along, inward, front);
    // Only the part of the forearm that shows below the sleeve.
    s.cone("elbow" + b, skin, p(L + 0.27), p(L + F - 0.03), 0.078, 0.05, 0.05);
    s.oval(
      "elbow" + b,
      skin,
      p(L + F - 0.05, -0.035, -0.015),
      [0.02, 0.02, 0.02],
      0.03,
    );
    const w = L + F;
    s.cone("palm" + b, skin, p(w - 0.02), p(w + 0.06), 0.045, 0.045, 0.04);
    for (const [f, z, len, r] of [
      [0, 0.054, 0.095, 0.0215],
      [1, 0.018, 0.108, 0.0225],
      [2, -0.018, 0.1, 0.0215],
      [3, -0.05, 0.078, 0.0185],
    ]) {
      const knuckle = w + 0.17 - 0.006 * Math.abs(f - 1);
      s.cone(
        "palm" + b,
        skin,
        p(w + 0.03, 0.004, z * 0.65),
        p(knuckle, 0, z),
        0.032,
        0.027,
        0.03,
      );
      s.cone(
        "grip" + b,
        skin,
        p(knuckle, 0, z),
        p(knuckle + 0.1, 0.004, z * 1.04),
        r + 0.0025,
        r,
        0.012,
      );
      s.cone(
        "curl" + b,
        skin,
        p(knuckle + 0.1, 0.004, z * 1.04),
        p(knuckle + 0.09 + len, 0.014, z * 1.02),
        r,
        r * 0.82,
        0.008,
      );
      s.oval(
        "curl" + b,
        0xc99272,
        p(knuckle + 0.085 + len, -0.006, z * 1.02),
        [0.012, 0.012, 0.011],
        0.006,
      );
    }
    s.cone(
      "palm" + b,
      skin,
      p(w + 0.03, 0.012, 0.045),
      p(w + 0.085, 0.03, 0.075),
      0.034,
      0.03,
      0.035,
    );
    s.cone(
      "thumb" + b,
      skin,
      p(w + 0.085, 0.03, 0.078),
      p(w + 0.155, 0.04, 0.108),
      0.028,
      0.023,
      0.02,
    );
    s.cone(
      "thumb" + b,
      skin,
      p(w + 0.155, 0.04, 0.108),
      p(w + 0.21, 0.045, 0.118),
      0.023,
      0.017,
      0.012,
    );
  }
  const reach = lines([0.6, 0.025], [1.13, 0.0125], [1.58, 1]);
  return s.mesh(
    [
      [...reach.map(x => -x).reverse(), ...reach],
      lines([1.56, 0.0125], [2.06, 0.025], [2.75, 1]),
      lines([-0.16, 0.012], [0.12, 1]),
    ],
    (p, _, color) => {
      color.multiplyScalar(0.98 + 0.07 * noise(p.x * 26, p.y * 26, p.z * 26));
    },
    0.028,
  );
}

// Read a smooth profile from a short table of stations.
function profile(...rows: number[][]) {
  return (z: number) => {
    let i = 0;
    while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
    const [a, b] = [rows[i], rows[i + 1]];
    const t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
    return a.slice(1).map((v, k) => lerp(v, b[k + 1], t * t * (3 - 2 * t)));
  };
}
// Half width, offset toward the small toe and height of the foot, from the
// ball at the front to the heel. It is a seventh of the height in length.
const foot = profile(
  [-0.315, 0.084, 0.006, 0.076],
  [-0.25, 0.094, 0.004, 0.092],
  [-0.16, 0.08, 0.006, 0.128],
  [-0.06, 0.066, 0.004, 0.176],
  [0.03, 0.061, 0, 0.19],
  [0.09, 0.056, 0, 0.15],
  [0.128, 0.034, 0, 0.1],
  [0.142, 0.012, 0, 0.07],
);
const leather = profile(
  [-0.432, 0.012, -0.024],
  [-0.415, 0.05, -0.02],
  [-0.37, 0.082, -0.008],
  [-0.29, 0.103, 0.004],
  [-0.2, 0.094, 0.006],
  [-0.08, 0.074, 0.002],
  [0.06, 0.071, 0],
  [0.12, 0.058, 0],
  [0.15, 0.03, 0],
  [0.158, 0.008, 0],
);
function legs() {
  const s = new Sculpture(bones);
  const strap = 0x4b2c1a;
  const ground = 0.032;
  for (const side of [-1, 1]) {
    const b = side < 0 ? "L" : "R",
      x = side * 0.165;
    // The robe always covers the knee, so the leg begins at the calf.
    s.cone(
      "knee" + b,
      skin,
      [x, 0.8, 0.03],
      [x, 0.5, 0.045],
      0.082,
      0.084,
      0.05,
    );
    s.cone(
      "knee" + b,
      skin,
      [x, 0.5, 0.045],
      [x, 0.21, 0.035],
      0.08,
      0.05,
      0.05,
    );
    const instep = (px: number, py: number, pz: number) => {
      const [w, c, h] = foot(pz);
      const u = Math.abs(((px - x) * side - c) / w),
        v = Math.max(0, py - ground) / (h - ground);
      const k = (u ** 2.4 + v ** 2.4) ** (1 / 2.4);
      return Math.max(
        (k - 1) * Math.min(w, h - ground) * 0.85,
        ground - py,
        pz - 0.142,
        -0.315 - pz,
      );
    };
    s.shape("ankle" + b, skin, instep, 0.035);
    for (const inner of [-1, 1])
      s.oval(
        "ankle" + b,
        skin,
        [x + inner * 0.05, inner * side < 0 ? 0.215 : 0.2, 0.022],
        [0.017, 0.024, 0.024],
        0.025,
      );
    // Toes from the great toe outward: offset, root, tip and radius.
    for (const [d, root, tip, r] of [
      [-0.064, -0.285, -0.383, 0.0285],
      [-0.0205, -0.29, -0.388, 0.0205],
      [0.0175, -0.282, -0.372, 0.0192],
      [0.0525, -0.268, -0.348, 0.018],
      [0.084, -0.25, -0.318, 0.017],
    ]) {
      const px = x + d * side,
        mid = lerp(root, tip, 0.55);
      s.cone(
        "toe" + b,
        skin,
        [px, 0.066, root],
        [px, 0.03 + r * 1.75, mid],
        r * 1.02,
        r * 0.94,
        0.012,
      );
      s.cone(
        "toe" + b,
        skin,
        [px, 0.03 + r * 1.75, mid],
        [px - side * 0.002, 0.03 + r, tip],
        r * 0.94,
        r * 0.9,
        0.006,
      );
    }
    // A leather sole, bent with the toes, and straps that hug the skin.
    const sole = (px: number, py: number, pz: number) => {
      const [w, c] = leather(pz);
      // Round the rim, as worn leather is.
      const a = Math.max(
          (Math.abs((px - x) * side - c) - w + 0.012) * 0.8,
          pz - 0.146,
          -0.42 - pz,
        ),
        h = Math.abs(py - 0.016) - 0.004;
      return (
        Math.min(0, Math.max(a, h)) +
        Math.hypot(Math.max(a, 0), Math.max(h, 0)) -
        0.012
      );
    };
    s.shape(
      "ankle" + b,
      strap,
      (px, py, pz) => Math.max(sole(px, py, pz), -0.28 - pz),
      0.004,
    );
    s.shape(
      "toe" + b,
      strap,
      (px, py, pz) => Math.max(sole(px, py, pz), pz + 0.28),
      0.004,
    );
    const shank = (px: number, py: number, pz: number) =>
      Math.min(
        instep(px, py, pz),
        Math.hypot(px - x, pz - 0.036) - 0.05 - 0.1 * Math.max(0, py - 0.21),
      );
    for (const band of [
      (py: number, pz: number, px: number) =>
        (pz + 0.215 - 0.35 * ((px - x) * side)) * 0.94,
      (py: number, pz: number) => (pz + 0.075 + 0.55 * (py - 0.15)) * 0.87,
      (py: number, pz: number) => (py - 0.205 - 0.28 * pz) * 0.96,
    ])
      s.shape(
        "ankle" + b,
        strap,
        (px, py, pz) =>
          Math.max(
            shank(px, py, pz) - 0.0085,
            Math.abs(band(py, pz, px)) - 0.017,
          ),
        0.003,
      );
  }
  const across = lines([0.03, 0.0105], [0.285, 1]);
  return s.mesh(
    [
      [...across.map(x => -x).reverse(), ...across],
      lines([-0.022, 0.0105], [0.26, 0.04], [0.92, 1]),
      lines([-0.46, 0.0105], [0.19, 1]),
    ],
    (p, n, color) => {
      // Nails catch the light on the tip of each toe.
      if (p.z < -0.3 && n.y > 0.45 && p.y > 0.04) {
        const d = (Math.abs(p.x) - 0.165) as number;
        [
          [-0.064, -0.383, 0.0285],
          [-0.0205, -0.388, 0.0205],
          [0.0175, -0.372, 0.0192],
          [0.0525, -0.348, 0.018],
          [0.084, -0.318, 0.017],
        ].forEach(([at, tip, r]) => {
          const e = Math.hypot(
            (d - at) / (r * 0.62),
            (p.z - tip + r * 0.25) / (r * 0.7),
          );
          if (e < 1) color.lerp(new T.Color(0xd3a183), 0.55);
        });
      }
    },
    0.02,
  );
}

function tunic() {
  const s = new Sculpture(bones);
  const c = 0xffffff;
  s.oval("chest", c, [0, 2.62, 0.015], [0.385, 0.42, 0.24], 0.08);
  s.oval("chest", c, [0, 2.76, -0.055], [0.3, 0.19, 0.175], 0.09);
  s.cone("chest", c, [-0.385, 2.93, 0.02], [0.385, 2.93, 0.02], 0.1, 0.1, 0.13);
  s.cone("chest", c, [0, 2.94, 0.025], [0, 3.1, 0.033], 0.2, 0.162, 0.07);
  for (const side of [-1, 1])
    s.cone(
      "chest",
      c,
      [side * 0.08, 3.03, 0.04],
      [side * 0.36, 2.96, 0.025],
      0.075,
      0.075,
      0.09,
    );
  s.oval("hips", c, [0, 2.14, 0.005], [0.34, 0.3, 0.255], 0.14);
  s.oval("hips", c, [0, 1.97, 0.015], [0.29, 0.18, 0.215], 0.1);
  s.cone(
    "chest",
    0x3a2a20,
    [0, 3.02, 0.033],
    [0, 3.2, 0.033],
    0.136,
    0.142,
    0.012,
    1,
    true,
  );
  // Cut the collar and the cuffs flat, like a hemmed edge.
  s.shape(
    "chest",
    0xd8cfbf,
    (x, y, z) =>
      Math.max(3.078 + 0.16 * (z - 0.03) - y, Math.hypot(x, z) - 0.3),
    0.012,
    true,
  );
  for (const side of [-1, 1]) {
    const b = side < 0 ? "L" : "R";
    const p = (along: number, inward = 0, front = 0) =>
      armPoint(side, along, inward, front);
    s.cone("arm" + b, c, p(0), p(upperArm - 0.02), 0.112, 0.122, 0.09);
    s.cone("elbow" + b, c, p(upperArm), p(upperArm + 0.52), 0.122, 0.168, 0.08);
    s.cone(
      "elbow" + b,
      0xcfc6b8,
      p(upperArm + 0.24),
      p(upperArm + 0.7),
      0.09,
      0.146,
      0.012,
      1,
      true,
    );
    s.shape(
      "elbow" + b,
      0xcfc6b8,
      (x, y, z) => {
        const dx = side * x - shoulder[0],
          dy = shoulder[1] - y;
        const along = dx * Math.sin(splay) + dy * Math.cos(splay);
        const away = Math.hypot(
          dx * Math.cos(splay) - dy * Math.sin(splay),
          z - shoulder[2],
        );
        return Math.max(upperArm + 0.42 - along, away - 0.32);
      },
      0.01,
      true,
    );
  }
  s.ripple((x, y, z) => {
    const side = Math.abs(x);
    const a = Math.atan2(x, -z);
    const waist =
      smoothstep(y, 2.04, 2.24) *
      smoothstep(-y, -2.62, -2.2) *
      (1 - smoothstep(side, 0.36, 0.42));
    const across =
      (side - shoulder[0]) * Math.sin(splay) +
      (shoulder[1] - y) * Math.cos(splay);
    const sleeve =
      smoothstep(side, 0.42, 0.55) *
      (1 - 0.6 * smoothstep(across, upperArm + 0.2, upperArm + 0.4));
    const warp = noise(x * 5, y * 4, z * 5);
    const chest =
      (1 - smoothstep(side, 0.42, 0.55)) * smoothstep(y, 2.25, 2.55);
    return (
      waist * 0.011 * Math.sin(a * 19 + 2.4 * warp) +
      chest *
        0.009 *
        Math.sin((side * 1.9 + y * 0.7) * 19 + 3 * warp + (z > 0 ? 1.6 : 0)) *
        smoothstep(side, 0.04, 0.2) +
      sleeve *
        (0.009 *
          Math.sin(
            5 *
              Math.atan2(
                z - shoulder[2],
                (side - shoulder[0]) * Math.cos(splay) -
                  (shoulder[1] - y) * Math.sin(splay),
              ) +
              across * 7 +
              2 * warp,
          ) +
          0.0035 * Math.sin(across * 14 + 5 * warp + 9 * z))
    );
  });
  const reach = lines([0, 0.032], [0.34, 0.026], [0.86, 0.0155], [1.28, 1]);
  return s.mesh(
    [
      [
        ...reach
          .slice(1)
          .map(x => -x)
          .reverse(),
        ...reach,
      ],
      lines([1.72, 0.0165], [2.44, 0.028], [2.96, 0.014], [3.14, 1]),
      lines([-0.34, 0.0185], [0.34, 1]),
    ],
    (p, n, color) => {
      const side = Math.abs(p.x);
      const along =
        (side - shoulder[0]) * Math.sin(splay) +
        (shoulder[1] - p.y) * Math.cos(splay);
      const facing =
        Math.sign(p.x) * Math.sin(splay) * n.x - Math.cos(splay) * n.y;
      if (along > upperArm + 0.3 && facing > -0.2 && facing < 0.5) {
        const q = armPoint(Math.sign(p.x) || 1, along);
        const off =
          n.x * (p.x - q[0]) + n.y * (p.y - q[1]) + n.z * (p.z - q[2]);
        if (off < 0) color.multiplyScalar(0.3);
      }
      if (p.y > 3 && n.y < 0.3 && n.x * p.x + n.z * (p.z - 0.03) < 0)
        color.multiplyScalar(0.4);
    },
    0.09,
  );
}

export function people() {
  return {
    ...Object.fromEntries(faces.map(face => ["face-" + face, head(face)])),
    hands: hands(),
    legs: legs(),
    tunic: tunic(),
    turban: turban(true),
    cap: turban(false),
    headcloth: headcloth(),
  } as Record<string, T.BufferGeometry>;
}
