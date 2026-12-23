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
const cycle = 2.5;
const sole = 0.16;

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
    uv[2 * i] = 2.4 * (flat ? p.getZ(i) : p.getX(i));
    uv[2 * i + 1] = 2.4 * p.getY(i);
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
  const g = new T.SphereGeometry(0.0357, 32, 24);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color(),
    iris = new T.Color(0x3a2010);
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i));
    c.setHex(0xcfc3b2).multiplyScalar(
      1 - 0.45 * smoothstep(p.getY(i), 0.002, 0.021),
    );
    if (p.getZ(i) < 0) {
      c.lerp(iris, 1 - smoothstep(d, 0.0165, 0.0195));
      c.multiplyScalar(smoothstep(d, 0.0065, 0.009) * 0.98 + 0.02);
    }
    c.toArray(colors, i * 3);
  }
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
  private readonly spin = new Q();
  private readonly chest = new V();
  private readonly chestTurn = new Q();
  private readonly head = new Q();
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
    this.bones.head.position.y -= 0.1;
    this.bones.head.position.z -= 0.025;
    this.skin("face-" + face, skinMaterial);
    for (const side of sides) {
      const eye = new T.Mesh(globe, wet);
      eye.name = "face-eye";
      eye.position.set(side * 0.066 * (breadth[face] ?? 1), 0.3585, -0.1905);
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
      0.045 * walk * Math.sin(wave) + 0.022 * sway,
      hipHeight -
        walk * (0.055 + 0.028 * Math.cos(2 * wave)) -
        0.012 -
        0.86 * kneel -
        0.5 * bow -
        0.42 * crouch,
      0.03 * walk + 0.1 * kneel + 0.52 * bow + 0.2 * crouch,
    );
    hips.rotation.set(
      -0.06 * walk - 0.62 * bow - 0.32 * crouch,
      0.1 * walk * Math.cos(wave),
      -0.035 * walk * Math.sin(wave) - 0.016 * sway,
      "YXZ",
    );
    hips.updateMatrix();
    const lean =
      (p.lean ?? 0) + 0.12 * kneel * (1 - bow) + 1.16 * bow + 0.28 * crouch;
    bones.chest.rotation.set(
      -lean + 0.008 * breath,
      -0.15 * walk * Math.cos(wave) + (p.turn ?? 0),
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
      const stance = 0.62,
        reach = (stance * cycle) / 2;
      let z: number,
        y = 0,
        pitch = 0;
      if (u < stance) {
        const t = u / stance;
        z = lerp(-reach, reach, t);
        pitch = 0.3 * (1 - smoothstep(t, 0, 0.16));
        const heel = smoothstep(t, 0.62, 1);
        pitch -= 0.72 * heel;
        y = 0.2 * Math.sin(0.72 * heel);
      } else {
        const t = (u - stance) / (1 - stance);
        z = lerp(reach, -reach, t * t * (3 - 2 * t));
        pitch = lerp(-0.72, 0.3, smoothstep(t, 0, 0.75));
        y = 0.13 * (1 - t) ** 1.4 + 0.13 * Math.sin(Math.PI * t);
      }
      const rest = side * 0.035 - 0.02;
      ankle.set(
        side * lerp(0.17, 0.12, walk),
        sole + y * walk,
        lerp(rest, z * 0.86 + 0.02, walk),
      );
      pitch *= walk;
      // Meet a ramp with each foot.
      const slope = p.slope ?? 0;
      ankle.y -= ankle.z * slope;
      pitch += Math.atan(slope);
      if (kneel || crouch) {
        // Lower onto one knee, then the other.
        const k = smoothstep(kneel, side < 0 ? 0 : 0.3, side < 0 ? 0.72 : 1);
        ankle.lerp(a.set(side * 0.16, 0.2, 0.93), k);
        ankle.y += 0.16 * Math.sin(Math.PI * k);
        pitch = lerp(pitch, -1.42, k);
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
        .premultiply(this.spin);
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
      side * 0.2,
      -1,
      0.1 - 0.34 * swing + hang - 0.5 * bow,
    ).normalize();
    const low = new V(
      side * 0.07,
      -1,
      -0.13 - 0.38 * swing - 0.18 * walk - 0.3 * kneel,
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
