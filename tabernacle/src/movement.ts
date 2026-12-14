import { Motion } from "./motion.js";
import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type WalkMode = "first" | "third";
type Mode = WalkMode | "fly";
const { clamp } = T.MathUtils;
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// Coordinates in cubits, with clearance for fabric, fittings and posts.
// The entrance leaves a four-cubit passage between the gathered panels.
const barriers = [
  [-50, 50, -28.4, -25, 5.5],
  [-50, 50, 25, 28.4, 5.5],
  [-53.4, -50, -25, 25, 5.5],
  [50, 50, -25, -2, 5.5],
  [50, 50, 2, 25, 5.5],
  [50, 53.8, -25, -10, 5],
  [50, 53.8, 10, 25, 5],
  [-40.5, -9.5, -8, 8, 11],
  [20.2, 25.8, -2.8, 2.8, 3.7],
  [19, 27, -2.8, -2.7, 1.6],
  [19, 27, 2.7, 2.8, 1.6],
  [4, 6, -1, 1, 2.4],
].map(([x1, x2, z1, z2, height]) =>
  new T.Box3(v(x1, 0, z1), v(x2, height, z2)).expandByScalar(0.85),
);

// The hanging cord only obstructs a raised camera.
barriers.push(new T.Box3(v(49.7, 4.7, -2), v(50.3, 5.3, 2)));

const blocked = (p: T.Vector3) => barriers.some(b => b.containsPoint(p));
const ray = new T.Ray();
const hit = v();

function clearance(start: T.Vector3, end: T.Vector3) {
  let length = start.distanceTo(end);
  ray.origin.copy(start);
  ray.direction.subVectors(end, start).normalize();
  for (const box of barriers) {
    if (ray.intersectBox(box, hit)) {
      length = Math.min(length, hit.distanceTo(start));
    }
  }
  return length;
}

// A small visibility graph routes taps through the gate and around the altar.
const corners = barriers
  .flatMap(({ min, max }) =>
    [min.x - 0.2, max.x + 0.2].flatMap(x =>
      [min.z - 0.2, max.z + 0.2].map(z => v(x, 0, z)),
    ),
  )
  .filter(p => !blocked(p));

function route(from: T.Vector3, to: T.Vector3) {
  const nodes = [from, to, ...corners];
  const cost = nodes.map(() => Infinity);
  const previous: number[] = [];
  const pending = new Set(nodes.keys());
  cost[0] = 0;
  while (pending.size) {
    let nearest = -1;
    for (const i of pending) {
      if (cost[i] < (cost[nearest] ?? Infinity)) nearest = i;
    }
    if (nearest < 0) break;
    if (nearest === 1) {
      const path: T.Vector3[] = [];
      for (let i = 1; i !== 0; i = previous[i]) path.unshift(nodes[i]);
      return path;
    }
    pending.delete(nearest);
    for (const next of pending) {
      const a = nodes[nearest],
        b = nodes[next];
      const d = a.distanceTo(b);
      if (cost[next] > cost[nearest] + d && clearance(a, b) >= d) {
        cost[next] = cost[nearest] + d;
        previous[next] = nearest;
      }
    }
  }
  return [];
}

export class Movement {
  readonly keys = new Set<string>();
  mode: Mode = "fly";
  lastWalk: WalkMode = "first";
  private readonly camera: T.PerspectiveCamera;
  private readonly person = traveler();
  private readonly aerial = v();
  private readonly heading = new T.Euler(0, 0, 0, "YXZ");
  private readonly flight = this.heading.clone();
  private readonly direction = v();
  private readonly pivot = v();
  private readonly delta = v();
  private readonly trial = v();
  private path: T.Vector3[] = [];
  private motion = new Motion();
  private boom = 9;
  private lens = 57;

  constructor(scene: T.Scene, camera: T.PerspectiveCamera) {
    this.camera = camera;
    scene.add(this.person.body);
    this.reset();
  }

  reset() {
    this.stop();
    this.person.body.position.set(60, 0, 0);
    this.heading.set(-0.065, Math.PI / 2, 0);
    this.person.body.rotation.y = this.heading.y;
    this.lastWalk = "first";
    this.mode = "fly";
    this.boom = 9;
    this.lens = 57;
    this.aerial.set(103, 53, 56);
    this.flight.set(-Math.atan2(52, Math.hypot(91, 56)), Math.atan2(91, 56), 0);
    this.update(0);
  }

  stop() {
    this.keys.clear();
    this.motion.clear();
    this.path = [];
  }

  switch(mode: Mode) {
    if (mode === this.mode) return;
    this.stop();
    if (mode === "fly") {
      this.flight.copy(this.heading);
      this.flight.x = -0.68;
      this.aerial
        .copy(this.person.body.position)
        .addScaledVector(this.forward(this.heading.y), -27);
      this.aerial.y = 25;
    } else {
      this.lastWalk = mode;
    }
    this.mode = mode;
    this.update(0);
  }

  look(dx: number, dy: number) {
    this.motion.drag(dx, dy);
    if (this.mode !== "fly") this.path = [];
  }

  zoom(delta: number) {
    this.motion.zoom(delta);
  }

  private applyInput(dt: number, angles: T.Euler) {
    const { dx, dy, zoom } = this.motion.step(dt);
    // Drag the landscape in flight. Walking retains the look-around controls.
    const speed = this.mode === "fly" ? 0.00135 : -0.0024;
    angles.y += dx * speed;
    angles.x = clamp(angles.x + dy * speed, -1.55, 1.3);
    if (!zoom) return;
    const amount = zoom * 0.72;
    if (this.mode === "fly") {
      this.delta
        .set(0, 0, -1)
        .applyEuler(this.flight)
        .multiplyScalar(-amount * Math.max(12, this.aerial.y) * 0.0018);
      this.move(this.aerial, this.delta);
    } else if (this.mode === "third") {
      this.boom = clamp(this.boom + amount * 0.012, 5, 19);
    } else {
      this.lens = clamp(this.lens + amount * 0.06, 29, 78);
    }
  }

  walkTo(point: T.Vector3) {
    const target = v(clamp(point.x, -71, 71), 0, clamp(point.z, -44, 44));
    if (blocked(target)) return;
    this.motion.clear();
    this.path = route(this.person.body.position, target);
  }

  private forward(yaw: number) {
    return this.direction.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  }

  // Small axis-separated steps let us slide along walls without tunneling.
  private move(p: T.Vector3, d: T.Vector3) {
    const flying = this.mode === "fly";
    const steps = Math.ceil(d.length() / 0.35);
    for (let i = 0; i < steps; i++) {
      for (const axis of ["x", "y", "z"] as const) {
        if (!d[axis]) continue;
        this.trial.copy(p);
        this.trial[axis] += d[axis] / steps;
        if (flying) {
          this.trial.clamp(flyMin, flyMax);
        } else {
          this.trial.clamp(walkMin, walkMax);
        }
        if (!blocked(this.trial)) p.copy(this.trial);
      }
    }
  }

  update(dt: number) {
    const flying = this.mode === "fly";
    const angles = flying ? this.flight : this.heading;
    this.applyInput(dt, angles);
    const pressed = (...codes: string[]) => +codes.some(c => this.keys.has(c));
    const front = pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown");
    const right = pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
    const rise = flying ? pressed("KeyE") - pressed("KeyQ") : 0;
    const boost = pressed("ShiftRight", "ShiftLeft");
    const speed =
      (flying ? 10 + this.aerial.y * 0.38 : 4.3) * (boost ? 1.9 : 1);
    const body = this.person.body;
    const p = flying ? this.aerial : body.position;
    const oldX = body.position.x,
      oldZ = body.position.z;

    if (front || right || rise) {
      this.path = [];
      this.delta
        .set(right, rise, -front)
        .normalize()
        .applyAxisAngle(T.Object3D.DEFAULT_UP, angles.y)
        .multiplyScalar(dt * speed);
      this.move(p, this.delta);
    } else if (this.path.length) {
      const walker = body.position;
      const d = this.delta.subVectors(this.path[0], walker);
      if (d.lengthSq() > 0.001) {
        const yaw = Math.atan2(-d.x, -d.z);
        const turn = yaw - this.heading.y;
        this.heading.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
      }
      const stride = dt * (flying ? 4.3 : speed);
      if (d.length() <= stride) walker.copy(this.path.shift()!);
      else walker.addScaledVector(d.normalize(), stride);
    }
    const distance = Math.hypot(body.position.x - oldX, body.position.z - oldZ);
    if (distance > 0) {
      const turn =
        Math.atan2(oldX - body.position.x, oldZ - body.position.z) -
        body.rotation.y;
      body.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-14 * dt));
    }
    this.person.animate(distance, dt);
    const camera = this.camera;
    camera.rotation.copy(angles);
    camera.position.copy(p);
    body.visible = flying && p.distanceTo(body.position) > 5;
    if (!flying) {
      camera.position.y = 3.52;
      if (this.mode === "third") {
        const pitch = clamp(angles.x - 0.17, -1.42, 0.09);
        const pivot = this.pivot.copy(p);
        pivot.y = 2.48;
        const back = this.direction
          .set(0, 0, 1)
          .applyAxisAngle(xAxis, pitch)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, angles.y);
        const limit = clearance(
          pivot,
          this.trial.copy(pivot).addScaledVector(back, this.boom),
        );
        if (limit > 3.5) {
          body.visible = true;
          camera.rotation.x = pitch;
          camera.position.copy(pivot).addScaledVector(back, limit - 0.15);
        }
      }
    }
    const fov = flying
      ? clamp(45 / camera.aspect, 45, 104)
      : this.mode === "third"
        ? 52
        : this.lens;
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
}

const flyMin = v(-122, 1.4, -94),
  flyMax = v(122, 126, 94);
const walkMin = v(-71, 0, -44),
  walkMax = v(71, 0, 44);
const xAxis = v(1, 0, 0);

// A linen-clad visitor. The wrap, sandals and woven belt are illustrative.
function traveler() {
  const body = new T.Group();
  body.name = "Visitor";
  const torso = new T.Group();
  body.add(torso);
  const material = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.94, side: T.DoubleSide });
  const flax = material(0xe2d3af),
    ivory = material(0xffedc9);
  const skin = material(0x99593a),
    hair = material(0x38211a);
  const leather = material(0x583a26),
    indigo = material(0x3b5367);
  const umber = material(0x964831),
    ochre = material(0xd39e52);

  function shape(
    parent: T.Group,
    geometry: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const mesh = new T.Mesh(geometry, m);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const ball = new T.SphereGeometry(1, 20, 14);
  function oval(
    parent: T.Group,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ) {
    const mesh = shape(parent, ball, m, x, y, z);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }

  // Elliptic cloth sections. The pleats shift slightly across each seam.
  function cloth(
    parent: T.Group,
    m: T.Material,
    profile: number[][],
    depth: number,
    fold: number,
  ) {
    const geometry = new T.LatheGeometry(
      profile.map(([h, r]) => new T.Vector2(r, h)),
      72,
    );
    const attr = geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const angle = Math.atan2(attr.getX(i), attr.getZ(i));
      const t = attr.getY(i);
      const a = angle + t * 0.08;
      const radius =
        1 + fold * (Math.cos(11 * a) + 0.42 * Math.sin(17 * a + t));
      attr.setXYZ(
        i,
        attr.getX(i) * radius,
        t + 0.012 * Math.sin(3 * a),
        attr.getZ(i) * radius * depth,
      );
    }
    geometry.computeVertexNormals();
    return shape(parent, geometry, m);
  }

  const skirt = new T.Group();
  torso.add(skirt);
  cloth(
    skirt,
    flax,
    [
      [0.34, 0.53],
      [0.39, 0.55],
      [0.67, 0.53],
      [1.3, 0.48],
      [1.92, 0.43],
      [2.16, 0.345],
    ],
    0.83,
    0.063,
  );
  cloth(
    skirt,
    umber,
    [
      [0.405, 0.554],
      [0.445, 0.55],
    ],
    0.83,
    0.063,
  );
  cloth(
    torso,
    ivory,
    [
      [2.02, 0.35],
      [2.19, 0.36],
      [2.21, 0.42],
      [2.45, 0.43],
      [2.73, 0.46],
      [2.93, 0.5],
      [3, 0.46],
      [3.09, 0.23],
      [3.11, 0.135],
    ],
    0.66,
    0.043,
  );
  cloth(
    torso,
    indigo,
    [
      [2, 0.453],
      [2.09, 0.445],
      [2.17, 0.449],
      [2.2, 0.45],
    ],
    0.78,
    0.018,
  );
  for (const y of [2.02, 2.125, 2.155]) {
    cloth(
      torso,
      ochre,
      [
        [y, 0.465],
        [y + 0.014, 0.465],
      ],
      0.785,
      0.015,
    );
  }
  const knot = oval(torso, indigo, 0.29, 2.11, -0.27, 0.113, 0.095, 0.095);
  knot.rotation.z = -0.3;
  for (const x of [0.07, 0.26]) {
    const sash = shape(
      torso,
      new T.BoxGeometry(0.124, 0.75, 0.04),
      indigo,
      x + 0.12,
      1.79,
      -0.33,
    );
    sash.rotation.x = 0.19;
    sash.rotation.z = x - 0.21;
  }

  oval(torso, skin, 0, 3.15, 0, 0.133, 0.22, 0.132);
  oval(torso, skin, 0, 3.44, -0.05, 0.211, 0.292, 0.233);
  oval(torso, hair, 0, 3.45, 0.067, 0.228, 0.281, 0.205);
  oval(torso, hair, 0, 3.249, -0.13, 0.193, 0.187, 0.168);
  oval(torso, skin, 0, 3.397, -0.274, 0.04, 0.074, 0.057);
  oval(torso, flax, 0, 3.64, -0.005, 0.255, 0.167, 0.286);
  for (let i = 0; i < 4; i++) {
    const wrap = shape(
      torso,
      new T.TorusGeometry(0.232 - i * 0.006, 0.046, 10, 36),
      i % 2 ? flax : ivory,
      0,
      3.546 + i * 0.048,
      -0.006,
    );
    wrap.rotation.set(Math.PI / 2 + 0.17, 0.18 * Math.cos(i * 2), 0);
    wrap.scale.y = 1.16;
  }

  const limbs = [-1, 1].map(side => {
    oval(torso, skin, side * 0.215, 3.4, -0.012, 0.041, 0.08, 0.046);
    oval(torso, hair, side * 0.08, 3.467, -0.266, 0.042, 0.011, 0.012);
    const arm = new T.Group();
    torso.add(arm);
    arm.position.set(side * 0.46, 2.89, 0);
    arm.rotation.z = side * 0.122;
    oval(arm, ivory, 0, -0.103, 0, 0.157, 0.21, 0.191);
    cloth(
      arm,
      ivory,
      [
        [-0.659, 0.159],
        [-0.49, 0.157],
        [-0.3, 0.149],
        [-0.09, 0.145],
      ],
      1.14,
      0.052,
    );
    cloth(
      arm,
      flax,
      [
        [-0.67, 0.16],
        [-0.62, 0.171],
      ],
      1.14,
      0.031,
    );
    oval(arm, skin, 0, -0.8, -0.068, 0.102, 0.34, 0.099).rotation.x = 0.207;
    oval(arm, skin, 0, -1.144, -0.138, 0.076, 0.149, 0.099);
    oval(arm, skin, -side * 0.061, -1.114, -0.215, 0.041, 0.064, 0.034);
    const foot = new T.Group();
    body.add(foot);
    foot.position.x = side * 0.174;
    oval(foot, skin, 0, 0.352, 0, 0.103, 0.355, 0.104);
    oval(foot, leather, 0, 0.05, -0.09, 0.138, 0.05, 0.294);
    oval(foot, skin, 0, 0.114, -0.09, 0.123, 0.084, 0.275);
    oval(foot, leather, 0, 0.123, -0.196, 0.129, 0.088, 0.054);
    oval(foot, leather, 0, 0.193, 0, 0.109, 0.054, 0.117);
    return { side, arm, foot };
  });

  // Bake fixed pieces into one vertex-colored mesh for each moving part.
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    side: T.DoubleSide,
  });
  function bake(group: T.Group) {
    const shapes = group.children.filter(
      (item): item is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> =>
        item instanceof T.Mesh,
    );
    const pieces = shapes.map(item => {
      item.updateMatrix();
      const geometry = item.geometry.clone().applyMatrix4(item.matrix);
      const n = geometry.attributes.position.count;
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) item.material.color.toArray(colors, i * 3);
      geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geometry;
    });
    group.remove(...shapes);
    return shape(group, mergeGeometries(pieces), surface);
  }
  for (const { arm, foot } of limbs) {
    bake(arm);
    bake(foot);
  }
  bake(torso);
  const robe = bake(skirt);
  // Only the lower folds stretch over the stride. Lock the waistband in place.
  const stridePose = robe.geometry.attributes.position.clone();
  for (let i = 0; i < stridePose.count; i++) {
    const weight = 1 - T.MathUtils.smoothstep(stridePose.getY(i), 0.4, 1.95);
    stridePose.setZ(i, stridePose.getZ(i) * (1 + 0.75 * weight));
  }
  robe.geometry.morphAttributes.position = [stridePose];
  robe.updateMorphTargets();
  let phase = 0,
    amplitude = 0;
  return {
    body,
    animate(distance: number, dt: number) {
      phase = (phase + (distance * Math.PI) / 1.32) % (Math.PI * 2);
      amplitude = T.MathUtils.damp(amplitude, distance > 0 ? 1 : 0, 14, dt);
      torso.position.y = amplitude * 0.04 * Math.sin(phase) ** 2;
      torso.rotation.y = amplitude * 0.084 * Math.cos(phase);
      robe.morphTargetInfluences![0] =
        amplitude * (0.16 + 0.84 * Math.abs(Math.cos(phase)));
      for (const { side, arm, foot } of limbs) {
        const stride = Math.cos(phase) * amplitude * side;
        const rise = Math.max(0, Math.sin(phase) * side) * amplitude;
        foot.position.z = 0.51 * stride;
        foot.position.y = 0.185 * rise;
        foot.rotation.x = -0.2 * rise;
        arm.rotation.x = 0.305 * stride;
      }
    },
  };
}
