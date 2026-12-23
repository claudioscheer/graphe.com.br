import * as T from "three/webgpu";
import {
  person as layout,
  splay,
  upperArm,
  foreArm,
  thigh,
  shin,
  hipHeight,
  shoulder,
  ball,
  type Face,
} from "./rig.js";
import type { Figures } from "./figures.js";
import { Skirt } from "./skirt.js";
import { linenWeave } from "./cloth.js";
import { Garments, type Dress } from "./wardrobe.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const V = T.Vector3,
  Q = T.Quaternion;
const X = new V(1, 0, 0),
  Y = new V(0, 1, 0);
const sides = [-1, 1] as const;
// One full stride of a calm walk, in cubits.
const cycle = 2.1;
const stance = 0.62;
const sole = 0.16;
// Pitch of the foot as the heel lands and as the toes push off.
const strike = 0.26,
  push = 0.68;
const heelRise = (pitch: number) =>
  sole * (Math.cos(pitch) - 1) + 0.13 * Math.sin(pitch);
// Lift and place of the ankle when the foot turns on the ball of the toes.
const tiptoe = (a: number, z: number): [number, number] => [
  -ball[0] * (Math.cos(a) - 1) - ball[1] * Math.sin(a),
  z + ball[1] + ball[0] * Math.sin(a) - ball[1] * Math.cos(a),
];
const complexion: Record<Face, number> = {
  aaron: 0x9c603c,
  moses: 0x8f5433,
  priest: 0xa3663f,
  young: 0xb3754a,
  elder: 0x90583a,
};

export type Hand = {
  // Wrist target in the space of the figure.
  at: T.Vector3;
  // Direction in which the palm faces.
  face?: T.Vector3;
  // Direction of the fingers.
  point?: T.Vector3;
  weight?: number;
  curl?: number;
};
export type Pose = {
  // Progress of a kneel, and of the bow that may follow it.
  kneel?: number;
  bow?: number;
  // Forward lean and turn of the upper body, in radians.
  lean?: number;
  turn?: number;
  // Point in the space of the figure that holds the attention.
  look?: T.Vector3;
  nod?: number;
  left?: Hand;
  right?: Hand;
  // Hands that hang at rest.
  crouch?: number;
  // How far each foot, left then right, stands ahead of the hips.
  feet?: [number, number];
  // Rise of the ground per cubit walked.
  slope?: number;
};

const surface = (color: number, map: T.Texture | null = null) =>
  new T.MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: map ? 0.92 : 0.62,
    map,
  });
const skinMaterial = surface(0xffffff);
const planar = new WeakMap<T.BufferGeometry, T.BufferGeometry>();
// Project the weave from the side that each part of the cloth faces.
function woven(g: T.BufferGeometry) {
  let copy = planar.get(g);
  if (copy) return copy;
  copy = g.clone();
  const { position: p, normal: n } = g.attributes;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const flat = Math.abs(n.getX(i)) > Math.abs(n.getZ(i));
    uv[2 * i] = 4.2 * (flat ? p.getZ(i) : p.getX(i));
    uv[2 * i + 1] = 4.2 * p.getY(i);
  }
  copy.setAttribute("uv", new T.BufferAttribute(uv, 2));
  planar.set(g, copy);
  return copy;
}

// The iris is too fine for the sculpted grid, so each eye is a small globe.
const breadth: Partial<Record<Face, number>> = {
  moses: 1.03,
  young: 0.97,
  elder: 1.04,
};
const globe = (() => {
  const g = new T.SphereGeometry(0.0285, 32, 24);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color(),
    iris = new T.Color(0x3a2010);
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i));
    c.setHex(0xc9bdac).multiplyScalar(
      (1 - 0.5 * smoothstep(p.getY(i), 0, 0.012)) *
        (1 - 0.35 * smoothstep(Math.abs(p.getX(i)), 0.012, 0.024)),
    );
    if (p.getZ(i) < 0) {
      c.lerp(iris, 1 - smoothstep(d, 0.0125, 0.0148));
      c.multiplyScalar(smoothstep(d, 0.005, 0.0068) * 0.98 + 0.02);
    }
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  return g;
})();
// Each lid is half of a slightly larger globe. Its rim is a great circle, so
// the two lids meet at the corners and leave an almond between them.
const lid = (() => {
  const g = new T.SphereGeometry(
    0.0308,
    32,
    14,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++)
    colors.fill(
      0.36 + 0.64 * smoothstep(p.getY(i), 0.0005, 0.0045),
      i * 3,
      i * 3 + 3,
    );
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  return g;
})();
const wet = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 });

export class Person {
  readonly body = new T.Group();
  readonly bones: Record<string, T.Bone> = {};
  readonly skirts: Skirt[] = [];
  readonly garments: Garments;
  private readonly skeleton: T.Skeleton;
  private readonly lids: [T.Mesh, T.Mesh][] = [];
  private readonly spin = new Q();
  private readonly chest = new V();
  private readonly chestTurn = new Q();
  private readonly head = new Q();
  private readonly toe = new Q();
  private readonly a = new V();
  private readonly b = new V();
  private readonly c = new V();
  private readonly m = new T.Matrix4();
  private readonly legs = sides.map(
    () => [new V(), new V(), new V()] as [T.Vector3, T.Vector3, T.Vector3],
  );
  readonly wrists = sides.map(() => new V());
  readonly palms = sides.map(() => new Q());
  private readonly phase: number;
  constructor(
    private readonly figures: Figures,
    readonly face: Face,
    seed = 0,
  ) {
    this.phase = seed * 1.7;
    this.body.name = "Person";
    const bones: T.Bone[] = [];
    for (const [name, parent, x, y, z] of layout) {
      const bone = new T.Bone();
      bone.name = name;
      bone.position.set(x, y, z);
      if (name.startsWith("arm"))
        bone.quaternion.setFromAxisAngle(
          new V(0, 0, 1),
          name.endsWith("R") ? splay : -splay,
        );
      this.bones[name] = bone;
      bones.push(bone);
      (parent ? this.bones[parent] : this.body).add(bone);
    }
    this.body.updateMatrixWorld(true);
    this.skeleton = new T.Skeleton(bones);
    // Settle the modelled neck into the collar.
    this.bones.head.position.y -= 0.125;
    this.bones.head.position.z -= 0.025;
    this.skin("face-" + face, skinMaterial);
    for (const side of sides) {
      const eye = new T.Mesh(globe, wet);
      eye.name = "face-eye";
      eye.position.set(side * 0.068 * (breadth[face] ?? 1), 0.3685, -0.1925);
      const cover = new T.MeshStandardMaterial({
        color: complexion[face],
        vertexColors: true,
        roughness: 0.6,
        side: T.DoubleSide,
      });
      const pair = [0, 1].map(() => {
        const mesh = new T.Mesh(lid, cover);
        mesh.name = "face-lid";
        mesh.position.copy(eye.position);
        mesh.rotation.order = "YXZ";
        mesh.rotation.y = -side * 0.2;
        this.bones.head.add(mesh);
        return mesh;
      });
      this.lids.push([pair[0], pair[1]]);
      this.bones.head.add(eye);
    }
    this.skin("hands", skinMaterial);
    this.skin("legs", skinMaterial);
    this.skirts.push(new Skirt(0.985, 0, 80, 24, seed * 2.1));
    this.skirts.push(new Skirt(0.84, 0.042, 80, 21, seed * 2.1));
    for (const skirt of this.skirts) this.body.add(skirt.mesh);
    this.garments = new Garments(this);
    this.pose({}, 0, 0, 0, 0);
  }
  skin(name: string, material: T.Material) {
    const source = this.figures[name];
    const mesh = new T.SkinnedMesh(
      (material as T.MeshStandardMaterial).map ? woven(source) : source,
      material,
    );
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.body.add(mesh);
    mesh.bind(this.skeleton, new T.Matrix4());
    return mesh;
  }
  // Bind a finished garment to the skeleton.
  wrap({ geometry, material, name }: T.Mesh) {
    const mesh = new T.SkinnedMesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.body.add(mesh);
    mesh.bind(this.skeleton, new T.Matrix4());
    return mesh;
  }
  dress(outfit: Dress) {
    this.garments.wear(outfit);
  }
  settle() {
    for (const skirt of this.skirts) skirt.settle();
  }

  // Everything follows from the lesson clock and the distance walked, so a
  // pause, a replay or a seek always shows the same pose.
  pose(p: Pose, travelled: number, speed: number, dt: number, time: number) {
    const { bones, legs, a, b, c } = this;
    const walk = smoothstep(speed, 0.05, 1.1);
    const step = travelled / cycle;
    const kneel = p.kneel ?? 0,
      bow = p.bow ?? 0,
      crouch = p.crouch ?? 0;
    const wave = step * Math.PI * 2;
    const breath = Math.sin(time * 1.45 + this.phase);
    const idle = (1 - walk) * (1 - kneel);
    const sway = Math.sin(time * 0.47 + this.phase * 2) * idle;

    // Weight shifts over the standing leg and rises at mid stance.
    const hips = bones.hips;
    hips.position.set(
      0.04 * walk * Math.sin(wave) + 0.022 * sway,
      hipHeight -
        walk * (0.09 + 0.03 * Math.cos(2 * wave)) -
        0.012 -
        0.86 * kneel -
        0.5 * bow -
        0.42 * crouch,
      0.03 * walk + 0.1 * kneel + 0.52 * bow + 0.2 * crouch,
    );
    hips.rotation.set(
      -0.035 * walk - 0.62 * bow - 0.32 * crouch,
      0.07 * walk * Math.cos(wave),
      -0.022 * walk * Math.sin(wave) - 0.016 * sway,
      "YXZ",
    );
    hips.updateMatrix();
    const lean =
      (p.lean ?? 0) + 0.12 * kneel * (1 - bow) + 1.16 * bow + 0.28 * crouch;
    bones.chest.rotation.set(
      -lean + 0.008 * breath,
      -0.12 * walk * Math.cos(wave) + (p.turn ?? 0),
      0.02 * walk * Math.sin(wave) + 0.012 * sway,
      "YXZ",
    );
    bones.chest.scale.setScalar(1 + 0.004 * breath);
    bones.chest.updateMatrix();
    this.m.multiplyMatrices(hips.matrix, bones.chest.matrix);
    this.m.decompose(this.chest, this.chestTurn, c);

    // Feet stay where they land during the stance.
    sides.forEach((side, i) => {
      const [hip, knee, ankle] = legs[i];
      const s = side < 0 ? "L" : "R";
      hip.copy(bones["leg" + s].position).applyMatrix4(hips.matrix);
      const u = (((step + (side < 0 ? 0 : 0.5)) % 1) + 1) % 1;
      const reach = (stance * cycle) / 2;
      let z: number,
        y = 0,
        pitch = 0,
        rise = 0;
      if (u < stance) {
        const t = u / stance;
        z = lerp(-reach, reach, t);
        pitch = strike * (1 - smoothstep(t, 0, 0.16));
        y = heelRise(pitch);
        // The heel peels off while the toes stay flat on the ground.
        rise = push * smoothstep(t, 0.6, 1);
        if (rise > 0) {
          [y, z] = tiptoe(rise, z);
          pitch = -rise;
        }
      } else {
        const t = (u - stance) / (1 - stance);
        const [high, back] = tiptoe(push, reach);
        const k = t * t * (3 - 2 * t);
        z = lerp(back, -reach, k);
        pitch = lerp(-push, strike, smoothstep(t, 0, 0.8));
        rise = push * (1 - smoothstep(t, 0, 0.4));
        y = Math.max(
          lerp(high, heelRise(strike), k) + 0.07 * Math.sin(Math.PI * t),
          tiptoe(Math.max(0, -pitch), 0)[0],
        );
      }
      const rest = side * 0.035 - 0.02;
      ankle.set(
        side * lerp(0.17, 0.12, walk),
        sole + y * walk,
        lerp(rest - (p.feet?.[i] ?? 0), z, walk),
      );
      pitch *= walk;
      rise *= walk;
      // Meet a ramp with each foot.
      const slope = p.slope ?? 0;
      ankle.y -= ankle.z * slope;
      pitch += Math.atan(slope);
      if (kneel || crouch) {
        // Lower onto one knee, then the other.
        const k = smoothstep(kneel, side < 0 ? 0 : 0.3, side < 0 ? 0.72 : 1);
        ankle.lerp(a.set(side * 0.16, 0.2, 0.93), k);
        ankle.y += 0.16 * Math.sin(Math.PI * k);
        pitch = lerp(pitch, -1.3, k);
        rise = lerp(rise, 1.15, k);
        if (crouch) {
          ankle.z += side * 0.14 * crouch;
        }
      }
      // Bend each knee forward between the hip and the ankle.
      a.subVectors(ankle, hip);
      const d = clamp(a.length(), 0.2, thigh + shin - 0.002);
      a.normalize();
      ankle.copy(hip).addScaledVector(a, d);
      const along = (d * d + thigh * thigh - shin * shin) / (2 * d);
      b.set(side * 0.08, 0, -1)
        .addScaledVector(a, -b.dot(a))
        .normalize();
      knee
        .copy(hip)
        .addScaledVector(a, along)
        .addScaledVector(
          b,
          Math.sqrt(Math.max(0, thigh * thigh - along * along)),
        );
      this.limb(bones["leg" + s], hips.quaternion, hip, knee, b);
      this.spin.copy(hips.quaternion).multiply(bones["leg" + s].quaternion);
      this.limb(bones["knee" + s], this.spin, knee, ankle, b);
      this.spin.multiply(bones["knee" + s].quaternion).invert();
      bones["ankle" + s].quaternion
        .setFromAxisAngle(X, pitch)
        .premultiply(this.toe.setFromAxisAngle(Y, -side * 0.12))
        .premultiply(this.spin);
      bones["toe" + s].rotation.x = rise;
    });

    this.arm(0, p.left, walk, wave, time, kneel, bow);
    this.arm(1, p.right, walk, wave, time, kneel, bow);

    // The gaze leads a turn of the head within a comfortable range.
    const glance = 0.14 * Math.sin(time * 0.31 + this.phase) * idle;
    let yaw = glance,
      pitch = -0.05 - (p.nod ?? 0);
    if (p.look) {
      a.copy(bones.head.position)
        .applyQuaternion(this.chestTurn)
        .add(this.chest);
      a.y += 0.4;
      b.subVectors(p.look, a);
      b.applyQuaternion(this.spin.copy(this.chestTurn).invert());
      yaw = clamp(Math.atan2(-b.x, -b.z), -1, 1) + glance * 0.25;
      pitch =
        clamp(Math.atan2(b.y, Math.hypot(b.x, b.z)), -0.62, 0.5) - (p.nod ?? 0);
    }
    this.head.setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ"));
    // A blink takes a fifth of a second, every few seconds. The lids also
    // follow the gaze down.
    const beat = (time * 0.29 + this.phase * 0.37) % 1;
    const shut = beat < 0.055 ? Math.sin((beat / 0.055) * Math.PI) : 0;
    const down = smoothstep(-pitch, 0.1, 0.6);
    for (const [upper, lower] of this.lids) {
      upper.rotation.x = lerp(0.21 - 0.16 * down, -0.2, shut);
      lower.rotation.x = Math.PI - 0.22;
    }
    if (dt) bones.head.quaternion.slerp(this.head, 1 - Math.exp(-6 * dt));
    else bones.head.quaternion.copy(this.head);

    this.body.updateMatrixWorld(true);
    const waist = a.set(0, 0.17, 0).applyMatrix4(hips.matrix);
    for (const skirt of this.skirts)
      if (skirt.mesh.visible) skirt.update({ waist, legs }, dt, time);
    this.garments.follow(time, walk, wave);
  }
  // Aim a bone along a segment, with its front toward the given direction.
  private limb(
    bone: T.Bone,
    parent: T.Quaternion,
    from: T.Vector3,
    to: T.Vector3,
    bend: T.Vector3,
  ) {
    const y = new V().subVectors(from, to).normalize();
    const z = new V().copy(bend).negate();
    z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new V().crossVectors(y, z);
    bone.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    bone.quaternion.premultiply(new Q().copy(parent).invert());
  }
  private arm(
    i: number,
    hand: Hand | undefined,
    walk: number,
    wave: number,
    time: number,
    kneel: number,
    bow: number,
  ) {
    const { bones } = this;
    const side = sides[i],
      s = side < 0 ? "L" : "R";
    const upper = bones["arm" + s],
      fore = bones["elbow" + s],
      palm = bones["palm" + s];
    const start = new V()
      .copy(upper.position)
      .applyQuaternion(this.chestTurn)
      .add(this.chest);
    const swing = Math.cos(wave + (side < 0 ? Math.PI : 0)) * walk;
    const hang = 0.03 * Math.sin(time * 0.8 + side + this.phase) * (1 - walk);
    // Rest: the elbow stays slightly bent and the hand falls by the thigh.
    const down = new V(
      side * 0.13,
      -1,
      0.1 - 0.28 * swing + hang - 0.5 * bow,
    ).normalize();
    const low = new V(
      side * 0.03,
      -1,
      -0.13 - 0.26 * swing - 0.18 * walk - 0.3 * kneel,
    ).normalize();
    const elbow = new V().copy(start).addScaledVector(down, upperArm);
    const wrist = new V().copy(elbow).addScaledVector(low, foreArm);
    const facing = new V(-side, 0, 0.25);
    const fingers = new V()
      .copy(low)
      .add(new V(-side * 0.05, 0, -0.12))
      .normalize();
    let curl = 0.42;
    const weight = hand ? (hand.weight ?? 1) : 0;
    if (hand && weight > 0) {
      const target = new V().copy(wrist).lerp(hand.at, weight);
      const dir = new V().subVectors(target, start);
      const d = clamp(dir.length(), 0.25, upperArm + foreArm - 0.004);
      dir.normalize();
      const along = (d * d + upperArm ** 2 - foreArm ** 2) / (2 * d);
      const bend = new V(side * 0.62, -1, 0.42).applyQuaternion(
        new Q().identity().slerp(this.chestTurn, 0.5),
      );
      bend.addScaledVector(dir, -bend.dot(dir)).normalize();
      elbow
        .copy(start)
        .addScaledVector(dir, along)
        .addScaledVector(
          bend,
          Math.sqrt(Math.max(0, upperArm ** 2 - along ** 2)),
        );
      wrist.copy(start).addScaledVector(dir, d);
      if (hand.face) facing.lerp(hand.face, weight);
      const natural = new V().subVectors(wrist, elbow).normalize();
      fingers.copy(natural);
      if (hand.point) fingers.lerp(hand.point, weight).normalize();
      curl = lerp(curl, hand.curl ?? 0.25, weight);
    }
    const back = new V(0, 0, -1);
    // The shortest turn from the modelled pose keeps the shoulder seam still.
    const rest = new V(side * Math.sin(splay), -Math.cos(splay), 0);
    const aim = new V()
      .subVectors(elbow, start)
      .normalize()
      .applyQuaternion(new Q().copy(this.chestTurn).invert());
    upper.quaternion
      .setFromUnitVectors(rest, aim)
      .multiply(new Q().setFromAxisAngle(new V(0, 0, 1), side * splay));
    this.spin.copy(this.chestTurn).multiply(upper.quaternion);
    // Turn the forearm with the palm, as the two bones of the arm do.
    const along = new V().subVectors(wrist, elbow).normalize();
    const thumb = new V().crossVectors(facing, along).multiplyScalar(-side);
    if (thumb.lengthSq() < 0.02) thumb.copy(back);
    this.limb(fore, this.spin, elbow, wrist, thumb.normalize());
    this.spin.multiply(fore.quaternion);
    // Palm axes: the fingers point down its -Y and it faces -side X.
    const y = fingers.clone().negate();
    const x = facing.clone().multiplyScalar(-side);
    x.addScaledVector(y, -x.dot(y)).normalize();
    const z = new V().crossVectors(x, y);
    const world = this.palms[i].setFromRotationMatrix(
      new T.Matrix4().makeBasis(x, y, z),
    );
    palm.quaternion.copy(this.spin).invert().multiply(world);
    this.wrists[i].copy(wrist);
    bones["grip" + s].rotation.set(0, 0, -side * curl * 0.95);
    bones["curl" + s].rotation.set(0, 0, -side * curl * 1.35);
    bones["thumb" + s].rotation.set(
      0.12 * curl,
      side * 0.5 * curl,
      -side * 0.35 * curl,
    );
  }
  // A point relative to a palm: outward from the skin, toward the fingertips.
  grip(i: number, out: number, along: number, target: T.Vector3) {
    return target
      .set(-sides[i] * out, -along, 0)
      .applyQuaternion(this.palms[i])
      .add(this.wrists[i]);
  }
  static up = Y;
}
