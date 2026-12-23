import * as T from "three/webgpu";
import type { Animal } from "./ceremonies/lessons.js";
import { beastJoints, builds, eyeScale, eyeSpot } from "./beast-rig.js";
import type { Figures } from "./figures.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const V = T.Vector3,
  Q = T.Quaternion;
const ball = new T.SphereGeometry(1, 14, 10);
const wet = new T.MeshStandardMaterial({ color: 0x0d0604, roughness: 0.12 });
// A second animal of the same kind has a lighter coat.
const pale = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
  color: new T.Color(1.55, 1.45, 1.35),
});
const material = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
});

export type Bearing = {
  travelled?: number;
  speed?: number;
  // Turn and dip of the head, in radians.
  turn?: number;
  dip?: number;
  // Lying down with folded legs, from 0 to 1.
  rest?: number;
};
export class Creature {
  readonly body = new T.Group();
  readonly bones: Record<string, T.Bone> = {};
  readonly height: number;
  private readonly rest: Record<string, T.Vector3> = {};
  private readonly seed: number;
  constructor(
    figures: Figures,
    readonly kind: Animal,
    seed = 0,
  ) {
    this.seed = seed * 2.3;
    this.height = builds[kind].height;
    const bones: T.Bone[] = [];
    for (const [name, parent, x, y, z] of beastJoints(kind)) {
      const bone = new T.Bone();
      bone.name = name;
      bone.position.set(x, y, z);
      this.bones[name] = bone;
      bones.push(bone);
      (parent ? this.bones[parent] : this.body).add(bone);
    }
    this.body.updateMatrixWorld(true);
    for (const bone of bones)
      this.rest[bone.name] = new V().setFromMatrixPosition(bone.matrixWorld);
    const mesh = new T.SkinnedMesh(
      figures["beast-" + kind],
      seed ? pale : material,
    );
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.body.add(mesh);
    mesh.bind(new T.Skeleton(bones), new T.Matrix4());
    for (const side of [-1, 1]) {
      const eye = new T.Mesh(ball, wet);
      eye.position.fromArray(eyeSpot(kind, side)).sub(this.rest.head);
      eye.scale.setScalar(0.0195 * eyeScale(kind) * this.height);
      bones.find(bone => bone.name === "head")!.add(eye);
    }
  }
  // The top of the head, where a hand may rest, in the space of the group.
  crown(target: T.Vector3) {
    const { height } = this;
    return target
      .set(0, 0.075 * height, -0.045 * height)
      .applyMatrix4(this.bones.head.matrixWorld)
      .applyMatrix4(new T.Matrix4().copy(this.body.matrixWorld).invert());
  }
  halter(target: T.Vector3) {
    return target
      .set(0, -0.13 * this.height, -0.13 * this.height)
      .applyMatrix4(this.bones.head.matrixWorld);
  }
  pose(b: Bearing, time: number) {
    const { bones, height: h, rest: home, seed } = this;
    const speed = b.speed ?? 0,
      walk = smoothstep(speed, 0.05, 0.9),
      lie = b.rest ?? 0;
    const reach = 0.58 * h;
    const step = (b.travelled ?? 0) / (1.5 * reach);
    const tau = Math.PI * 2;
    const still = (1 - walk) * (1 - lie);
    const breath = Math.sin(time * 1.9 + seed);
    const shift = Math.sin(time * 0.37 + seed) * still;

    const pelvis = bones.pelvis;
    pelvis.position.copy(home.pelvis);
    pelvis.position.y +=
      h * (0.008 * walk * Math.cos(step * tau * 2) - 0.49 * lie);
    pelvis.position.x =
      h * (0.012 * shift + 0.008 * walk * Math.sin(step * tau));
    pelvis.rotation.set(
      0,
      0.035 * walk * Math.sin(step * tau),
      0.02 * shift + 0.02 * walk * Math.sin(step * tau) + 0.07 * lie,
    );
    bones.chest.rotation.set(
      0.012 * walk * Math.sin(step * tau * 2),
      -0.06 * walk * Math.sin(step * tau),
      -0.015 * shift,
    );
    bones.chest.scale.set(1 + 0.012 * breath, 1 + 0.008 * breath, 1);
    // The head balances each stride. At rest it looks about and chews.
    const look =
      Math.sin(time * 0.29 + seed) * 0.5 +
      Math.sin(time * 0.71 + seed * 2) * 0.22;
    const nod = 0.055 * walk * Math.sin(step * tau * 2 + 0.6);
    const turn = (b.turn ?? 0) + 0.3 * look * still;
    const dip =
      (b.dip ?? 0) + 0.05 * Math.sin(time * 0.53 + seed) * still + 0.1 * walk;
    bones.neck.rotation.set(-dip * 0.8 + nod, turn * 0.55, 0, "YXZ");
    bones.head.rotation.set(
      -dip * 0.2 - nod * 0.7,
      turn * 0.5,
      0.05 * look * still,
      "YXZ",
    );
    const cud = smoothstep(Math.sin(time * 0.23 + seed), 0.05, 0.4) * still;
    bones.jaw.rotation.set(
      0.075 * cud * (0.5 + 0.5 * Math.sin(time * 5.4)),
      0.05 * cud * Math.sin(time * 5.4 + 1),
      0,
    );
    for (const [i, s] of ["L", "R"].entries()) {
      const flick = Math.max(0, Math.sin(time * 0.9 + i * 2.6 + seed)) ** 14;
      bones["ear" + s].rotation.set(
        0,
        (i ? -1 : 1) * (0.12 * Math.sin(time * 0.6 + i) + 0.55 * flick),
        0.24 * flick,
      );
    }
    const cow = this.kind === "bull" || this.kind === "calf";
    const lash = Math.max(0, Math.sin(time * 0.41 + seed)) ** 5;
    const wag = cow
      ? 0.1 * Math.sin(time * 1.1) + 0.62 * lash * Math.sin(time * 3.4)
      : 0.12 * Math.sin(time * 1.3) + 0.35 * lash * Math.sin(time * 15);
    bones.tail.rotation.set(-0.06 * walk, 0, wag);
    bones.tip.rotation.set(
      0,
      0,
      cow
        ? 0.55 * lash * Math.sin(time * 3.4 - 1) +
            0.13 * Math.sin(time * 1.1 - 0.7)
        : 0,
    );
    this.body.updateMatrixWorld(true);
    const inverse = new T.Matrix4().copy(this.body.matrixWorld).invert();

    for (const [i, s] of ["L", "R"].entries())
      for (const end of ["hind", "fore"] as const) {
        const name = (n: number) => end + n + s;
        const hoof = home[name(3)].clone();
        // Lateral sequence: each hind foot lands before the fore foot.
        const offset = (i ? 0.5 : 0) + (end === "fore" ? 0.27 : 0);
        const u = (((step + offset) % 1) + 1) % 1;
        const stance = 0.64;
        let z: number,
          lift = 0,
          fold = 0;
        if (u < stance) {
          const f = u / stance;
          z = lerp(-0.5, 0.5, f);
          fold = 0.5 * smoothstep(f, 0.78, 1);
          lift = 0.05 * smoothstep(f, 0.8, 1);
        } else {
          const f = (u - stance) / (1 - stance);
          z = lerp(0.5, -0.5, f * f * (3 - 2 * f));
          lift = 0.05 * (1 - f) + 0.115 * Math.sin(Math.PI * f);
          fold =
            0.5 * (1 - f) +
            (end === "fore" ? 1.05 : 0.6) * Math.sin(Math.PI * f) -
            0.12 * smoothstep(f, 0.7, 1);
        }
        hoof.z += z * reach * 0.96 * walk;
        hoof.y += lift * h * walk;
        fold *= walk;
        const joint = new V()
          .setFromMatrixPosition(bones[name(0)].matrixWorld)
          .applyMatrix4(inverse);
        if (lie) {
          // Tuck the fore legs under the chest and the hind legs alongside.
          hoof.lerp(
            new V(
              home[name(3)].x * (end === "fore" ? 0.8 : 1.7),
              0.05 * h,
              home[name(0)].z + (end === "fore" ? 0.13 : -0.22) * h,
            ),
            lie,
          );
          fold = lerp(fold, end === "fore" ? 1.35 : -1.2, lie);
        }
        // The cannon tilts, then two bones reach its upper joint.
        const cannon = new V().subVectors(home[name(2)], home[name(3)]);
        cannon.applyAxisAngle(
          new V(1, 0, 0),
          (end === "fore" ? -fold : -fold) - 0.24 * z * walk,
        );
        const upper = home[name(0)].distanceTo(home[name(1)]),
          lower = home[name(1)].distanceTo(home[name(2)]);
        const mid = new V().addVectors(hoof, cannon);
        const aim = new V().subVectors(mid, joint);
        const d = clamp(
          aim.length(),
          Math.abs(upper - lower) + 0.01,
          upper + lower - 0.003,
        );
        aim.normalize();
        mid.copy(joint).addScaledVector(aim, d);
        const along = (d * d + upper * upper - lower * lower) / (2 * d);
        const bend = new V(i ? 0.12 : -0.12, 0, end === "fore" ? 1 : -1);
        bend.addScaledVector(aim, -bend.dot(aim)).normalize();
        const knee = joint
          .clone()
          .addScaledVector(aim, along)
          .addScaledVector(
            bend,
            Math.sqrt(Math.max(0, upper * upper - along * along)),
          );
        const base = mid.clone().sub(cannon);
        this.swing(name(0), home[name(0)], home[name(1)], joint, knee);
        this.swing(name(1), home[name(1)], home[name(2)], knee, mid);
        this.swing(name(2), home[name(2)], home[name(3)], mid, base);
        const flat = new Q().setFromRotationMatrix(bones[name(2)].matrixWorld);
        const own = new Q().setFromRotationMatrix(this.body.matrixWorld);
        const pitch =
          fold * (u < stance ? 0.35 : 0.75) * (1 - lie) +
          lie * (end === "fore" ? 1.3 : -1);
        bones[name(3)].quaternion
          .copy(flat.invert())
          .multiply(own)
          .multiply(new Q().setFromAxisAngle(new V(1, 0, 0), -pitch));
        bones[name(3)].updateMatrixWorld(true);
      }
  }
  // Turn a bone from its modelled direction to a new one, in body space.
  private swing(
    name: string,
    a: T.Vector3,
    b: T.Vector3,
    from: T.Vector3,
    to: T.Vector3,
  ) {
    const bone = this.bones[name];
    const turn = new Q().setFromUnitVectors(
      new V().subVectors(b, a).normalize(),
      new V().subVectors(to, from).normalize(),
    );
    const parent = new Q().setFromRotationMatrix(bone.parent!.matrixWorld);
    const own = new Q().setFromRotationMatrix(this.body.matrixWorld);
    bone.quaternion.copy(parent.invert()).multiply(own).multiply(turn);
    bone.updateMatrixWorld(true);
  }
}
