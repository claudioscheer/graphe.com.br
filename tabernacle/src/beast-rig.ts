import type { Joint } from "./rig.js";
import type { Animal } from "./ceremonies/lessons.js";

// Proportions as fractions of the height at the withers. Forward is -Z.
export type Build = {
  height: number;
  width: number;
  trunk: number;
  neck: [number, number];
  poll: [number, number];
  muzzle: [number, number];
  limb: number;
  wool: number;
};
export const builds: Record<Animal, Build> = {
  bull: {
    height: 3.05,
    width: 0.215,
    trunk: 1,
    neck: [0.84, -0.5],
    poll: [1.04, -0.84],
    muzzle: [0.76, -1.09],
    limb: 1,
    wool: 0,
  },
  calf: {
    height: 2.2,
    width: 0.165,
    trunk: 0.9,
    neck: [0.84, -0.46],
    poll: [1.1, -0.74],
    muzzle: [0.89, -0.98],
    limb: 0.95,
    wool: 0,
  },
  ram: {
    height: 1.72,
    width: 0.225,
    trunk: 0.94,
    neck: [0.84, -0.44],
    poll: [1.17, -0.69],
    muzzle: [0.96, -0.96],
    limb: 0.8,
    wool: 1,
  },
  lamb: {
    height: 1.36,
    width: 0.2,
    trunk: 0.86,
    neck: [0.84, -0.42],
    poll: [1.19, -0.63],
    muzzle: [1.0, -0.88],
    limb: 0.85,
    wool: 0.85,
  },
  goat: {
    height: 1.66,
    width: 0.165,
    trunk: 0.9,
    neck: [0.85, -0.44],
    poll: [1.2, -0.66],
    muzzle: [1.0, -0.94],
    limb: 0.8,
    wool: 0,
  },
};
// Shoulder, elbow, knee and hoof. Then hip, stifle, hock and hoof.
export const limbs = {
  fore: [
    [0.62, 0.66, -0.43],
    [0.66, 0.535, -0.31],
    [0.58, 0.29, -0.345],
    [0.56, 0.06, -0.345],
  ],
  hind: [
    [0.6, 0.79, 0.4],
    [0.72, 0.58, 0.28],
    [0.58, 0.33, 0.5],
    [0.56, 0.06, 0.455],
  ],
} as const;
export function beastJoints(kind: Animal): Joint[] {
  const { height: h, width: w, trunk: t, neck, poll, muzzle } = builds[kind];
  const place: Record<string, [number, number, number]> = {
    pelvis: [0, 0.8, 0.36 * t],
    chest: [0, 0.8, -0.2 * t],
    neck: [0, neck[0], neck[1] * t],
    head: [0, poll[0], poll[1] * t],
    jaw: [0, poll[0] - 0.1, poll[1] * t - 0.05],
    tail: [0, 0.9, 0.555 * t],
    tip: [0, 0.68, 0.61 * t],
  };
  const parents: Record<string, string> = {
    pelvis: "",
    chest: "pelvis",
    neck: "chest",
    head: "neck",
    jaw: "head",
    tail: "pelvis",
    tip: "tail",
  };
  for (const side of [-1, 1]) {
    const s = side < 0 ? "L" : "R";
    place["ear" + s] = [side * 0.055, poll[0] + 0.01, poll[1] * t + 0.02];
    parents["ear" + s] = "head";
    for (const [end, top] of [
      ["fore", "chest"],
      ["hind", "pelvis"],
    ] as const) {
      let parent: string = top;
      limbs[end].forEach(([x, y, z], i) => {
        const name = end + i + s;
        place[name] = [side * x * w, y, z * t];
        parents[name] = parent;
        parent = name;
      });
    }
  }
  void muzzle;
  return Object.entries(place).map(([name, p]) => {
    const parent = parents[name];
    const q = parent ? place[parent] : [0, 0, 0];
    return [
      name,
      parent,
      h * (p[0] - q[0]),
      h * (p[1] - q[1]),
      h * (p[2] - q[2]),
    ];
  });
}

export const eyeScale = (kind: Animal) =>
  kind === "bull" ? 1 : kind === "calf" ? 0.84 : 0.8;
// Eyes sit on the side of the skull, a third of the way to the lips.
export function eyeSpot(kind: Animal, side: number): [number, number, number] {
  const { height: h, trunk: t, poll, muzzle } = builds[kind];
  const dy = muzzle[0] - poll[0],
    dz = (muzzle[1] - poll[1]) * t;
  const l = Math.hypot(dy, dz),
    v = 0.005;
  return [
    side * 0.0835 * eyeScale(kind) * h,
    (poll[0] + dy * 0.33 - (dz / l) * v) * h,
    (poll[1] * t + dz * 0.33 + (dy / l) * v) * h,
  ];
}
