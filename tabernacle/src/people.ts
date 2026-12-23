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

const { smoothstep, lerp } = T.MathUtils;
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

function head(face: Face) {
  const look = looks[face];
  const s = new Sculpture(bones);
  const w = look.width;
  const hair = look.hair;
  const at = (x: number, y: number, z: number): Vec => [x * w, y, z];
  const c = look.skin;
  s.cone("chest", c, at(0, 2.9, 0.035), at(0, 2.98, 0.035), 0.15, 0.13, 0.06);
  s.cone("head", c, at(0, 3.08, 0.03), at(0, 3.36, 0.02), 0.115, 0.115, 0.06);
  s.oval("head", c, at(0, 3.565, 0.02), [0.178 * w, 0.195, 0.222], 0.06);
  s.oval("head", c, at(0, 3.45, -0.06), [0.142 * w, 0.2, 0.155], 0.07);
  s.oval("head", c, at(0, 3.315, -0.115), [0.082 * w, 0.055, 0.08], 0.09);
  s.oval("head", c, at(0, 3.6, -0.13), [0.12 * w, 0.075, 0.07], 0.06);
  for (const side of [-1, 1]) {
    s.oval(
      "head",
      c,
      at(side * 0.093, 3.447, -0.142),
      [0.052, 0.036, 0.05],
      0.06,
    );
    s.cone(
      "head",
      c,
      at(side * 0.108, 3.4, -0.02),
      at(side * 0.065, 3.315, -0.12),
      0.045,
      0.04,
      0.06,
    );
    // The upper lid casts a small shadow over the recessed eye.
    s.oval(
      "head",
      c,
      at(side * 0.066, 3.5, -0.236),
      [0.05, 0.027, 0.045],
      0.035,
      [0, 0, 0],
      true,
    );
    s.oval(
      "head",
      c,
      at(side * 0.066, 3.498, -0.17),
      [0.035, 0.035, 0.035],
      0.003,
    );
    s.cone(
      "head",
      c,
      at(side * 0.034, 3.5225, -0.2),
      at(side * 0.102, 3.5165, -0.183),
      0.0095,
      0.009,
      0.01,
    );
    s.cone(
      "head",
      c,
      at(side * 0.038, 3.4725, -0.197),
      at(side * 0.098, 3.476, -0.181),
      0.0075,
      0.007,
      0.012,
    );
    s.cone(
      "head",
      c,
      at(side * 0.03, 3.54, -0.197),
      at(side * 0.112, 3.541, -0.166),
      0.022 + 0.004 * look.brow,
      0.019,
      0.04,
    );
    s.oval(
      "head",
      c,
      at(side * 0.03, 3.421, -0.226),
      [0.021 * look.nose, 0.018, 0.026],
      0.02,
    );
    s.oval(
      "head",
      0x4a2417,
      at(side * 0.017, 3.4055, -0.238),
      [0.008, 0.007, 0.011],
      0.006,
      [0, 0, 0],
      true,
    );
    s.oval(
      "head",
      c,
      at(side * 0.181, 3.47, 0.012),
      [0.016, 0.052, 0.032],
      0.02,
      [0.12, side * 0.35, 0],
    );
    s.oval(
      "head",
      c,
      at(side * 0.193, 3.475, 0.008),
      [0.013, 0.033, 0.018],
      0.01,
      [0, 0, 0],
      true,
    );
  }
  s.cone(
    "head",
    c,
    at(0, 3.525, -0.197),
    at(0, 3.435, -0.252 * lerp(1, look.nose, 0.4)),
    0.02,
    0.029 * look.nose,
    0.034,
  );
  s.oval("head", 0x86402f, at(0, 3.371, -0.211), [0.045, 0.0115, 0.02], 0.016);
  s.oval("head", 0x8d4634, at(0, 3.35, -0.207), [0.037, 0.0125, 0.02], 0.014);
  if (look.age > 0.5)
    for (const side of [-1, 1])
      s.cone(
        "head",
        c,
        at(side * 0.05, 3.425, -0.232),
        at(side * 0.078, 3.37, -0.2),
        0.006,
        0.006,
        0.02,
        1,
        true,
      );

  // Hair at the nape, side locks and a full beard, all slightly raised.
  s.oval("head", hair, at(0, 3.55, 0.075), [0.194 * w, 0.19, 0.2], 0.02);
  for (const side of [-1, 1]) {
    s.cone(
      "head",
      hair,
      at(side * 0.166, 3.52, -0.035),
      at(side * 0.146, 3.4, -0.045),
      0.027,
      0.034,
      0.03,
    );
    s.cone(
      "head",
      hair,
      at(side * 0.146, 3.4, -0.045),
      at(side * 0.07, 3.295, -0.13),
      0.036,
      0.05,
      0.04,
    );
    s.cone(
      "head",
      hair,
      at(side * 0.01, 3.391, -0.226),
      at(side * 0.062, 3.368, -0.196),
      0.0125,
      0.012,
      0.012,
    );
    s.cone(
      "head",
      hair,
      at(side * 0.062, 3.368, -0.196),
      at(side * 0.074, 3.31, -0.16),
      0.013,
      0.02,
      0.02,
    );
    s.cone(
      "head",
      hair,
      at(side * 0.034, 3.556, -0.219),
      at(side * 0.108, 3.554, -0.181),
      0.0095,
      0.006,
      0.008,
    );
  }
  const drop = look.beard;
  s.oval("head", hair, at(0, 3.29, -0.147), [0.095, 0.045, 0.07], 0.04);
  s.cone(
    "head",
    hair,
    at(0, 3.25, -0.13),
    at(0, 3.23 - drop * 0.6, -0.155),
    0.09,
    0.075,
    0.05,
  );
  if (drop > 0.1)
    s.cone(
      "head",
      hair,
      at(0, 3.23 - drop * 0.6, -0.16),
      at(0, 3.21 - drop, -0.19),
      0.07,
      0.03,
      0.05,
    );
  s.ripple((x, y, z) => {
    const below = smoothstep(-y, -3.4, -3.33) * smoothstep(-z, 0, 0.09);
    const back = smoothstep(z, 0.02, 0.1);
    const wave = 0.03 * noise(x * 5, y * 6, z * 5);
    return (
      0.0075 *
        below *
        (noise((x + wave) * 60, y * 9, z * 34) +
          0.6 * noise((x + wave) * 28, y * 5, z * 20)) +
      0.006 * back * noise(x * 40, y * 7, z * 40)
    );
  });
  const tint = new T.Color(c);
  const locks = new T.Color(hair);
  return s.mesh(
    [
      lines([-0.26, 0.022], [-0.14, 0.0115], [0.14, 0.022], [0.26, 1]),
      lines([2.78, 0.03], [3.3, 0.011], [3.58, 0.026], [3.8, 1]),
      lines([-0.34, 0.012], [-0.12, 0.024], [0.32, 1]),
    ],
    (p, n, color) => {
      const x = Math.abs(p.x) / w;
      if (
        p.z < -0.18 &&
        Math.hypot(x - 0.066, p.y - 3.498, p.z + 0.17) < 0.0362
      ) {
        const iris = Math.hypot(x - 0.0645, p.y - 3.4985);
        color
          .setHex(0xb9ab99)
          .multiplyScalar(1 - 0.35 * smoothstep(p.y, 3.5, 3.518));
        if (iris < 0.0172) color.setHex(iris < 0.008 ? 0x050302 : 0x2e180c);
        return;
      }
      const isHair =
        Math.abs(color.r / (color.g + 1e-4) - locks.r / (locks.g + 1e-4)) <
        Math.abs(color.r / (color.g + 1e-4) - tint.r / (tint.g + 1e-4));
      if (isHair) {
        const strand = noise(p.x * 95, p.y * 13, p.z * 60);
        color.multiplyScalar(0.92 + 0.3 * strand);
        // Younger beards soften toward the cheek.
      } else {
        const flush =
          Math.exp(-(((x - 0.09) / 0.045) ** 2 + ((p.y - 3.44) / 0.05) ** 2)) *
          (p.z < 0 ? 1 : 0);
        color.r *= 1 + 0.12 * flush;
        color.multiplyScalar(0.98 + 0.06 * noise(p.x * 30, p.y * 30, p.z * 30));
        // Stubble under the beard line and faint creases on older foreheads.
        if (p.y > 3.575 && p.z < -0.1 && look.age)
          color.multiplyScalar(
            1 -
              0.11 *
                look.age *
                Math.max(0, Math.sin(p.y * 260 + 2 * Math.cos(p.x * 18))) ** 4,
          );
      }
      void n;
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

function legs() {
  const s = new Sculpture(bones);
  const strap = 0x4b2c1a;
  for (const side of [-1, 1]) {
    const b = side < 0 ? "L" : "R",
      x = side * 0.165;
    s.cone("leg" + b, skin, [x, 1.35, 0], [x, 1.08, 0], 0.13, 0.105, 0.05);
    s.oval("knee" + b, skin, [x, 1.02, -0.035], [0.08, 0.09, 0.075], 0.06);
    s.cone("knee" + b, skin, [x, 1, 0.01], [x, 0.72, 0.03], 0.09, 0.098, 0.05);
    s.cone(
      "knee" + b,
      skin,
      [x, 0.72, 0.03],
      [x, 0.2, 0.012],
      0.095,
      0.054,
      0.05,
    );
    s.oval("ankle" + b, skin, [x, 0.115, 0.045], [0.064, 0.075, 0.075], 0.04);
    s.cone(
      "ankle" + b,
      skin,
      [x, 0.17, -0.01],
      [x, 0.085, -0.17],
      0.062,
      0.05,
      0.05,
      1.1,
    );
    s.cone(
      "ankle" + b,
      skin,
      [x, 0.08, -0.12],
      [x, 0.07, -0.24],
      0.055,
      0.04,
      0.03,
      1.45,
    );
    for (let toe = 0; toe < 5; toe++) {
      const d = (toe - 2) * 0.034 * side,
        r = toe === 0 ? 0.027 : 0.02 - toe * 0.0012;
      s.cone(
        "ankle" + b,
        skin,
        [x + d, 0.068, -0.25 + Math.abs(toe - 1) * 0.008],
        [x + d * 1.06, 0.06, -0.325 + toe * 0.014],
        r,
        r * 0.86,
        0.01,
      );
    }
    // Leather sole, toe strap and ankle ties.
    s.cone(
      "ankle" + b,
      strap,
      [x, 0.026, 0.07],
      [x, 0.026, -0.27],
      0.026,
      0.026,
      0.006,
      3.2,
    );
    s.cone(
      "ankle" + b,
      strap,
      [x - 0.09, 0.075, -0.19],
      [x, 0.13, -0.165],
      0.013,
      0.014,
      0.01,
    );
    s.cone(
      "ankle" + b,
      strap,
      [x + 0.09, 0.075, -0.19],
      [x, 0.13, -0.165],
      0.013,
      0.014,
      0.01,
    );
    s.cone(
      "ankle" + b,
      strap,
      [x, 0.13, -0.165],
      [x, 0.225, -0.045],
      0.013,
      0.013,
      0.01,
    );
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        e = ((i + 1) * Math.PI) / 5;
      const ring = (t: number): Vec => [
        x + 0.066 * Math.sin(t),
        0.225,
        0.012 + 0.068 * Math.cos(t),
      ];
      s.cone("ankle" + b, strap, ring(a), ring(e), 0.012, 0.012, 0.008);
    }
  }
  const across = lines([0.02, 0.016], [0.32, 1]);
  return s.mesh(
    [
      [...across.map(x => -x).reverse(), ...across],
      lines([-0.03, 0.013], [0.26, 0.045], [1.5, 1]),
      lines([-0.38, 0.015], [0.2, 1]),
    ],
    undefined,
    0.02,
  );
}

function tunic() {
  const s = new Sculpture(bones);
  const c = 0xffffff;
  s.oval("chest", c, [0, 2.62, 0.015], [0.37, 0.4, 0.245], 0.08);
  s.oval("chest", c, [0, 2.76, -0.055], [0.3, 0.19, 0.175], 0.09);
  s.cone(
    "chest",
    c,
    [-0.36, 2.935, 0.02],
    [0.36, 2.935, 0.02],
    0.098,
    0.098,
    0.13,
  );
  s.cone("chest", c, [0, 2.94, 0.025], [0, 3.05, 0.03], 0.2, 0.145, 0.07);
  s.oval("hips", c, [0, 2.14, 0.005], [0.34, 0.3, 0.255], 0.14);
  s.oval("hips", c, [0, 1.97, 0.015], [0.29, 0.18, 0.215], 0.1);
  s.cone(
    "chest",
    0x3a2a20,
    [0, 3.02, 0.03],
    [0, 3.14, 0.02],
    0.125,
    0.135,
    0.02,
    1,
    true,
  );
  for (const side of [-1, 1]) {
    const b = side < 0 ? "L" : "R";
    const p = (along: number, inward = 0, front = 0) =>
      armPoint(side, along, inward, front);
    s.cone("arm" + b, c, p(0), p(upperArm - 0.02), 0.112, 0.122, 0.09);
    s.cone("elbow" + b, c, p(upperArm), p(upperArm + 0.37), 0.124, 0.178, 0.08);
    s.cone(
      "elbow" + b,
      0xcfc6b8,
      p(upperArm + 0.37),
      p(upperArm + 0.7),
      0.116,
      0.126,
      0.02,
      1,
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
      (1 - smoothstep(across, upperArm + 0.2, upperArm + 0.36));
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
          0.007 * Math.sin(across * 17 + 4 * warp + 7 * z))
    );
  });
  const reach = lines([0, 0.032], [0.34, 0.026], [0.85, 0.018], [1.24, 1]);
  return s.mesh(
    [
      [
        ...reach
          .slice(1)
          .map(x => -x)
          .reverse(),
        ...reach,
      ],
      lines([1.72, 0.02], [2.3, 0.03], [3.14, 1]),
      lines([-0.34, 0.021], [0.34, 1]),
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
      if (p.y > 3 && n.y < 0.2 && n.x * p.x + n.z * (p.z - 0.03) < 0)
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
