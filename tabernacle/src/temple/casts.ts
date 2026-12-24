import * as T from "three/webgpu";
import { Creature } from "../creature.js";
import type { Figures } from "../figures.js";
import { Person, type Hand, type Pose } from "../person.js";
import type { Face } from "../rig.js";
import type { Dress } from "../wardrobe.js";
import {
  cast,
  meshes,
  parts,
  places,
  solid,
  thin,
  type Cast,
} from "./frozen.js";
import { cymbal, lyre, trumpet } from "./instruments.js";

const { lerp, smoothstep } = T.MathUtils;
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Arms raised with open palms, as in thanks or prayer.
export const raised = (side: number, k: number, sway = 0): Hand => ({
  at: v(
    side * lerp(0.42, 0.6, k) + sway,
    lerp(2.1, 3.42, k),
    lerp(-0.5, -0.42, k),
  ),
  face: v(-side * 0.35, lerp(0.9, 0.25, k), lerp(0.1, -0.8, k)).normalize(),
  point: v(side * 0.12, lerp(0.1, 1, k), lerp(-1, -0.28, k)).normalize(),
  curl: 0.12,
});
const folded = (): Pose => ({
  left: {
    at: v(-0.15, 2.13, -0.42),
    face: v(0.55, 0.3, 0.6).normalize(),
    point: v(0.75, -0.2, -0.5).normalize(),
    curl: 0.4,
  },
  right: {
    at: v(0.16, 2.17, -0.44),
    face: v(-0.55, 0.3, 0.6).normalize(),
    point: v(-0.75, -0.2, -0.5).normalize(),
    curl: 0.4,
  },
});
export const bowed = (k: number): Pose => {
  const kneel = smoothstep(k, 0, 0.55),
    bow = smoothstep(k, 0.45, 1);
  const hand = (side: number): Hand => ({
    at: v(
      side * lerp(0.3, 0.3, bow),
      lerp(2, 0.16, bow),
      lerp(-0.45, -1.32, bow),
    ),
    face: v(-side * 0.3, lerp(0.5, -1, bow), 0).normalize(),
    point: v(-side * 0.1, lerp(0.2, 0, bow), -1).normalize(),
    curl: 0.12,
    weight: smoothstep(k, 0.05, 0.4),
  });
  return { kneel, bow, nod: 0.25 * bow, left: hand(-1), right: hand(1) };
};
// Both hands hold a long straight trumpet to the lips.
export const blowing = (k: number): Pose => ({
  lean: -0.03,
  look: v(0, 3.5, -5),
  right: {
    at: v(0.14, 3.25 + 0.01 * k, -0.56),
    face: v(-0.3, 0.95, 0).normalize(),
    point: v(-0.95, -0.3, -0.2).normalize(),
    curl: 1,
  },
  left: {
    at: v(-0.14, 3.23 + 0.01 * k, -0.94),
    face: v(0.3, 0.95, 0).normalize(),
    point: v(0.95, -0.3, -0.2).normalize(),
    curl: 1,
  },
});
export const plucking = (u: number): Pose => ({
  nod: 0.1,
  look: v(-0.5, 2.5, -1.6),
  left: {
    at: v(-0.4, 2.12, -0.5),
    face: v(0.6, 0.7, 0.2).normalize(),
    point: v(0.5, 0, -1).normalize(),
    curl: 0.9,
  },
  right: {
    at: v(
      0.06 + 0.09 * Math.sin(u * Math.PI * 2),
      2.5 + 0.07 * Math.cos(u * Math.PI * 4),
      -0.66,
    ),
    face: v(-0.7, -0.2, 0.55).normalize(),
    point: v(-0.85, 0.15, -0.45).normalize(),
    curl: 0.55,
  },
});
export const clashing = (u: number): Pose => {
  const open = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
  const hand = (side: number): Hand => ({
    at: v(side * (0.14 + 0.3 * open), 2.6 + 0.16 * open, -0.64),
    face: v(-side, 0, 0),
    point: v(0, 0.5, -1).normalize(),
    curl: 0.8,
  });
  return { left: hand(-1), right: hand(1), look: v(0, 3.4, -5) };
};

export type Clip = { from: number; count: number };
type Shape = {
  face: Face;
  dress: Dress;
  dyed?: boolean;
  prop?: "trumpet" | "lyre" | "cymbals";
  clips: Record<
    string,
    { count: number; pose(u: number): Pose; walk?: boolean }
  >;
};
const calm = { count: 1, pose: folded };
const praise = {
  count: 6,
  pose: (u: number): Pose => {
    const s = 0.06 * Math.sin(u * Math.PI * 2);
    return {
      left: raised(-1, 0.95, s),
      right: raised(1, 0.95, s),
      look: v(0, 4.2, -4),
      turn: 0.8 * s,
      lean: -0.04,
    };
  },
};
const kneel = { count: 9, pose: (u: number) => bowed(u) };
const walk = { count: 12, pose: () => ({}), walk: true };
export const shapes: Record<string, Shape> = {
  man: {
    face: "elder",
    dress: "israelite",
    dyed: true,
    clips: { calm, praise, kneel, walk },
  },
  youth: {
    face: "young",
    dress: "attendant",
    dyed: true,
    clips: { calm, praise, kneel, walk },
  },
  priest: {
    face: "priest",
    dress: "priest",
    clips: { calm, praise, kneel, walk },
  },
  trumpeter: {
    face: "priest",
    dress: "linen",
    prop: "trumpet",
    clips: {
      calm: { count: 1, pose: () => blowing(0) },
      play: { count: 2, pose: u => blowing(1 - 0.08 * u) },
      kneel,
    },
  },
  harpist: {
    face: "elder",
    dress: "linen",
    prop: "lyre",
    clips: { play: { count: 6, pose: plucking }, kneel },
  },
  cymbalist: {
    face: "young",
    dress: "linen",
    prop: "cymbals",
    clips: { play: { count: 6, pose: clashing }, kneel },
  },
};

// Join two hands to what they hold.
export function carryProp(
  kind: Shape["prop"],
  person: Person,
  item: T.Object3D,
) {
  if (kind === "lyre") {
    item.position.set(-0.3, 2.26, -0.62);
    item.rotation.set(0.1, 0.5, 0.12);
    return;
  }
  const a = person.grip(0, 0.06, 0.13, v(0, 0, 0)),
    b = person.grip(1, 0.06, 0.13, v(0, 0, 0));
  if (kind === "trumpet") {
    // From the lips through both hands.
    person.bones.head.updateWorldMatrix(true, false);
    const lips = person.bones.head.localToWorld(v(0, 0.3, -0.255));
    const along = a.add(b).multiplyScalar(0.5).sub(lips).normalize();
    item.position.copy(lips);
    item.quaternion.setFromUnitVectors(v(0, 0, -1), along);
  } else
    item.children.forEach((plate, i) => {
      plate.position.copy(i ? b : a).add(v(i ? -0.05 : 0.05, 0, 0));
      plate.rotation.set(0, 0, i ? Math.PI / 2 : -Math.PI / 2);
    });
}
export const props = { trumpet, lyre, cymbals: cymbal };

export function crowdModel(figures: Figures, shape: Shape) {
  const person = new Person(figures, shape.face, 1);
  person.dress(shape.dress);
  person.settle();
  const item = shape.prop && props[shape.prop]();
  if (item) person.body.add(item);
  const set = (pose: Pose, travelled = 0, speed = 0) => {
    // Let the cloth come to rest in the pose before it is recorded.
    person.settle();
    person.pose(pose, travelled, speed, 0, 2);
    person.pose(pose, travelled, speed, 0.03, 2.03);
    if (item) carryProp(shape.prop, person, item);
    person.body.updateMatrixWorld(true);
  };
  set({});
  const list = meshes(person.body, true);
  const source = cast(list, person.body);
  const others = ["praise", "play"].flatMap(name => {
    const clip = shape.clips[name];
    if (!clip) return [];
    set(clip.pose(0));
    return [places(list, person.body)];
  });
  const rest = thin(
    source,
    (_x, y, z, part) =>
      part === parts.eye
        ? 0.021
        : part === parts.metal
          ? 0.04
          : part === parts.skin && y > 2.85 && z < 0.05
            ? 0.045
            : part === parts.skin && y < 0.6
              ? 0.07
              : y > 2.85
                ? 0.09
                : y > 1.95
                  ? 0.11
                  : 0.17,
    (_x, y, _z, part) => part !== 0 || y > 1.4 || y < 0.55,
    others,
  );
  const frames: Float32Array[] = [];
  const clips: Record<string, Clip> = {};
  for (const [name, { count, pose, walk }] of Object.entries(shape.clips)) {
    clips[name] = { from: frames.length, count };
    for (let i = 0; i < count; i++) {
      if (walk) set({}, (i / count) * 2.1, 1.7);
      else set(pose(name === "kneel" ? i / (count - 1) : i / count));
      frames.push(rest.average(places(list, person.body)));
    }
  }
  if (shape.dyed) undye(rest.cast);
  return { ...rest.cast, frames, clips };
}
// Keep the shading of a robe but not its color, so that each person in the
// crowd can wear another dye.
function undye({ color, part }: Cast) {
  const light = (i: number) =>
    0.3 * color[3 * i] + 0.59 * color[3 * i + 1] + 0.11 * color[3 * i + 2];
  for (const kind of [parts.robe, parts.head]) {
    const values = [...part.keys()].filter(i => part[i] === kind);
    const order = values.map(light).sort((a, b) => a - b);
    const full = order[Math.floor(order.length * 0.9)];
    for (const i of values)
      color.fill(Math.min(1, light(i) / full) ** 0.6, 3 * i, 3 * i + 3);
  }
}

// Cattle and sheep for the offerings, standing or walking.
export const herd = { ox: "bull", sheep: "ram", lamb: "lamb" } as const;
export function herdModel(figures: Figures, kind: keyof typeof herd) {
  const beast = new Creature(figures, herd[kind]);
  const h = beast.height;
  const list = meshes(beast.body);
  beast.pose({}, 0.4);
  beast.body.updateMatrixWorld(true);
  const rest = thin(cast(list, beast.body), () => 0.045 * h);
  const frames: Float32Array[] = [];
  const clips: Record<string, Clip> = {};
  for (const [name, count] of [
    ["calm", 6],
    ["walk", 12],
  ] as const) {
    clips[name] = { from: frames.length, count };
    for (let i = 0; i < count; i++) {
      const u = (i / count) * Math.PI * 2;
      beast.pose(
        name === "walk"
          ? { travelled: (i / count) * 0.87 * h, speed: 1.6 }
          : { dip: 0.3 + 0.22 * Math.sin(u), turn: 0.3 * Math.cos(u) },
        0.4,
      );
      frames.push(rest.average(places(list, beast.body)));
    }
  }
  return { ...rest.cast, frames, clips, stride: 0.87 * h };
}

// The two great cherubim stood ten cubits high (1 Kings 6:23–28), "on their
// feet" and facing the hall (2 Chronicles 3:13). Their form is not described.
export function guardian(figures: Figures) {
  const person = new Person(figures, "young", 0);
  person.dress("linen");
  person.settle();
  const hand = (side: number): Hand => ({
    at: v(side * 0.56, 1.92, -0.34),
    face: v(-side * 0.25, 0.25, -1).normalize(),
    point: v(side * 0.1, -0.85, -0.5).normalize(),
    curl: 0.12,
  });
  const pose: Pose = { left: hand(-1), right: hand(1), look: v(0, 3.3, -5) };
  person.pose(pose, 0, 0, 0, 4.2);
  person.pose(pose, 0, 0, 0.03, 4.2);
  const list = meshes(person.body);
  const made = thin(
    cast(list, person.body),
    (_x, y) => (y > 1.75 ? 0.011 : 0.03),
    (_x, y, _z, p) => p !== 0 || y > 1.4 || y < 0.3,
  );
  const eyes: T.BufferGeometry[] = [];
  person.body.traverse(o => {
    if (o.name === "face-eye" || o.name === "face-lid") {
      const m = o as T.Mesh;
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      eyes.push(g);
    }
  });
  return { body: solid(made.cast, true), eyes };
}
export function ox(figures: Figures) {
  const bull = new Creature(figures, "bull");
  bull.pose({}, 0.4);
  bull.body.updateMatrixWorld(true);
  return solid(
    thin(cast(meshes(bull.body), bull.body), (_x, _y, z) =>
      z < -1.5 ? 0.06 : 0.1,
    ).cast,
  );
}
export type { Cast };
