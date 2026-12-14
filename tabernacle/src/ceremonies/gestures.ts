import * as T from "three/webgpu";
import type { traveler } from "../movement.js";
import type { Run } from "./run.js";

const { smoothstep, lerp } = T.MathUtils;
const v = () => new T.Vector3();
const surface = 1.95;
type Actor = ReturnType<typeof traveler>;

// Time comes from the lesson clock. A paused or replayed gesture always
// shows the same pose, including any drops already in flight.
export class Gestures {
  readonly group = new T.Group();
  private readonly drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshStandardMaterial({ roughness: 0.19 }),
    48,
  );
  private readonly particle = new T.Object3D();
  private readonly rings = [0, 1].map(
    () =>
      new T.Mesh(
        new T.TorusGeometry(1, 0.024, 5, 48).rotateX(Math.PI / 2),
        new T.MeshBasicMaterial({
          color: 0xd7f5fb,
          transparent: true,
          depthWrite: false,
        }),
      ),
  );
  private readonly hand = v();
  private readonly grip = v();
  private readonly lip = v();
  private readonly axis = v();
  private readonly water = new T.Mesh(
    new T.PlaneGeometry(1, 1, 32, 1).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      color: 0x6caab6,
      roughness: 0.2,
      side: T.DoubleSide,
    }),
  );

  constructor() {
    this.drops.frustumCulled = false;
    this.group.add(this.water, this.drops, ...this.rings);
  }
  private drop(x: number, y: number, z: number, r: number, h = r) {
    this.particle.position.set(x, y, z);
    this.particle.scale.set(r, h, r);
    this.particle.updateMatrix();
    this.drops.setMatrixAt(this.drops.count++, this.particle.matrix);
  }
  frame(actor: Actor, bowl: T.Mesh, run: Run, reduced: boolean) {
    this.group.visible = true;
    this.group.position.z = actor.body.position.z;
    this.drops.count = 0;
    for (const ring of this.rings) ring.visible = false;
    const washing = run.step.visual === "wash";
    this.water.visible = washing;
    this.drops.material.color.setHex(washing ? 0xa1ddea : 0x922d20);
    const t = run.waiting
      ? 0
      : reduced
        ? washing
          ? 2.8
          : 1.945
        : Math.min(run.elapsed, run.duration);
    if (washing) this.wash(actor, bowl, t);
    else this.sprinkle(actor, bowl, t, run.step.site === "ark");
    bowl.position.z += actor.body.position.z;
    this.drops.visible = this.drops.count > 0;
    this.drops.instanceMatrix.needsUpdate = true;
  }

  // Slice the bowl at the height of its lower rim. The water stays
  // horizontal as the bowl tilts and recedes toward the pouring edge.
  private fill(bowl: T.Mesh, angle: number, side: number) {
    const pos = this.water.geometry.attributes.position;
    const slope = Math.tan(angle);
    const start = Math.max(-0.35, 0.35 - 0.14 / Math.max(0.01, slope));
    for (let i = 0; i <= 32; i++) {
      const along = lerp(start, 0.35, 0.5 - 0.5 * Math.cos((i * Math.PI) / 32));
      const height = 0.065 + (along - 0.35) * slope;
      const radius = 0.32 + 0.28 * (height + 0.075);
      const span = Math.sqrt(Math.max(0, radius * radius - along * along));
      for (const edge of [-1, 1]) {
        const across = edge * span;
        pos.setXYZ(
          i + (edge < 0 ? 0 : 33),
          0.6 * side * along + 0.8 * across,
          height,
          -0.8 * along + 0.6 * side * across,
        );
      }
    }
    pos.needsUpdate = true;
    this.water.geometry.computeVertexNormals();
    this.water.position.copy(bowl.position);
    this.water.quaternion.copy(bowl.quaternion);
  }

  private wash(actor: Actor, bowl: T.Mesh, t: number) {
    // Pour over one palm, take the bowl with both hands, then change hands.
    const side = t < 4.1 ? 1 : -1;
    const time = side === 1 ? t : t - 3.15;
    const lift =
      smoothstep(time, 0.95, 1.9) * (1 - smoothstep(time, 3.37, 4.1));
    const tilt =
      smoothstep(time, 1.69, 2.36) * (1 - smoothstep(time, 3.1, 3.56));
    const flow = smoothstep(tilt, 0.38, 0.9);
    const lean = 0.095 * lift;
    bowl.position.set(
      -side * 0.22 * lift,
      2.27 + 0.61 * lift,
      -0.75 - 0.06 * lift,
    );
    this.axis.set(-0.8, 0, -0.6 * side);
    bowl.quaternion.setFromAxisAngle(this.axis, 0.61 * tilt);
    this.fill(bowl, 0.61 * tilt, side);
    this.grip
      .set(-side * 0.32, -0.075, 0.09)
      .applyQuaternion(bowl.quaternion)
      .add(bowl.position);
    actor.reach(-side, this.grip, side * 0.5 * lift, lean);
    this.hand.set(side * 0.32, -0.075, 0.09).add(bowl.position);
    const rub = Math.sin(time * 9);
    this.hand.lerp(
      this.axis.set(
        side * (0.155 + 0.046 * rub),
        2.31 + 0.032 * Math.cos(time * 9),
        -1.065 + 0.034 * rub,
      ),
      lift,
    );
    actor.reach(side, this.hand, -side * lift * (1.31 + 0.38 * rub), lean);
    if (!flow) return;

    // Follow the lowered lip and arc onto the palm, then break into
    // smaller rivulets that end at the modelled surface of the laver.
    this.lip
      .set(side * 0.241, 0.09, -0.322)
      .applyQuaternion(bowl.quaternion)
      .add(bowl.position);
    for (let i = 0; i < 23; i++) {
      const u = i / 22;
      const r = flow * (0.034 - 0.012 * u + 0.003 * Math.sin(32 * t - i));
      this.drop(
        lerp(this.lip.x, this.hand.x, u),
        lerp(this.lip.y, this.hand.y + 0.055, u * u),
        lerp(this.lip.z, this.hand.z, u) - 0.045 * Math.sin(u * Math.PI),
        r,
        r * 1.55,
      );
    }
    const impactX = side * 0.21,
      impactZ = -1.27;
    for (let i = 0; i < 16; i++) {
      const u = (i / 16 + time * 3.8) % 1;
      const spread = Math.sin(i * 8.7);
      this.drop(
        lerp(this.hand.x, impactX, u) + 0.055 * spread,
        lerp(this.hand.y, surface + 0.04, u * u),
        lerp(this.hand.z - 0.06, impactZ, u) + 0.038 * spread,
        0.015 * flow,
        0.039 * flow,
      );
    }
    for (let i = 0; i < 8; i++) {
      const u = (time * 4 + i / 8) % 1;
      this.drop(
        impactX + 0.13 * u * Math.cos(i * 5),
        surface + 0.024 + 0.32 * u * (1 - u),
        impactZ + 0.13 * u * Math.sin(i * 5),
        0.013 * flow,
      );
    }
    this.rings.forEach((ring, i) => {
      const u = (time * 1.66 + i / 2) % 1;
      ring.visible = true;
      ring.position.set(impactX, surface + 0.018, impactZ);
      ring.scale.setScalar(0.045 + u * 0.35);
      ring.material.opacity = 0.67 * (1 - u) * flow;
    });
  }

  private sprinkle(actor: Actor, bowl: T.Mesh, t: number, ark: boolean) {
    // One application at the eastern edge of the cover precedes seven
    // distinct flicks in front of it. Keep the bowl level in the other hand.
    const lift = smoothstep(t, 0.7, 1.35) * (1 - smoothstep(t, 7.38, 7.95));
    bowl.rotation.set(0, 0, 0);
    bowl.position.set(-0.245, 2.17 + 0.13 * lift, -0.8);
    this.grip.set(-0.43, bowl.position.y - 0.14, -0.76);
    actor.reach(-1, this.grip, 1.2, 0.055 * lift);
    const beat = (t - 1.4) / 0.75;
    const index = Math.floor(beat);
    const u = beat - index;
    const active = index >= 0 && index < 8;
    const dip = active
      ? smoothstep(u, 0, 0.17) * (1 - smoothstep(u, 0.17, 0.4))
      : 0;
    const raise = active
      ? smoothstep(u, 0.17, 0.41) * (1 - smoothstep(u, 0.41, 0.59))
      : 0;
    const flick = active
      ? smoothstep(u, 0.41, 0.59) * (1 - smoothstep(u, 0.62, 1))
      : 0;
    this.hand.set(0.12, 2.32 + 0.21 * lift, -0.77);
    this.hand.x -= 0.1 * dip;
    this.hand.y -= 0.14 * dip;
    this.hand.addScaledVector(this.axis.set(0.24, 0.58, 0.04), raise);
    this.hand.addScaledVector(
      this.axis.set(0.16, ark ? 0.11 : 0.51, -0.37),
      flick,
    );
    actor.reach(1, this.hand, -0.65 + 0.82 * raise - 0.5 * flick, 0.055 * lift);
    if (!active || u < 0.59) return;

    // The Ark is 2.96 cubits ahead of the actor, with the eastern edge
    // 1.25 cubits nearer. The other seven arcs fall short of that edge.
    const cover = ark && index === 0;
    for (let i = 0; i < 5; i++) {
      const f = (u - 0.59 - i * 0.013) / (ark && !cover ? 0.35 : 0.29);
      if (f < 0 || f >= 1) continue;
      const y = ark ? 2.68 : 3.08;
      const endY = cover ? 1.58 : ark ? 0.04 : 3.05;
      const endZ = cover ? -1.98 : ark ? -1.58 : -1.69;
      this.drop(
        lerp(0.27, 0.18 * Math.sin(index * 2.1) + 0.074 * (i - 2), f),
        lerp(y, endY, f) + f * (1 - f) * (ark ? 0.76 : 1.1),
        lerp(-1.27, endZ + 0.055 * Math.sin(i * 3.8), f),
        0.025 - i * 0.002,
        0.036 - i * 0.002,
      );
    }
  }
}
