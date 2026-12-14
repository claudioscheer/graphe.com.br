import { altarX, ramp } from "./altar.js";
import { linenWeave, wardrobe } from "./wardrobe.js";
import {
  Access,
  loadBoundary,
  loadPosition,
  stations,
  type Action,
  type Reason,
  type Restriction,
  type Choice,
  type Station,
} from "./access.js";
import { roomAt, type Room } from "./rooms.js";
import { Motion } from "./motion.js";
import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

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

  [20.2, 25.8, -2.8, 2.8, 3.7],
  [
    altarX - ramp.halfWidth,
    altarX + ramp.halfWidth,
    ramp.top,
    ramp.top + ramp.run,
    ramp.height,
  ],
  [4, 6, -1, 1, 2.4],
].map(([x1, x2, z1, z2, height]) =>
  new T.Box3(v(x1, 0, z1), v(x2, height, z2)).expandByScalar(0.85),
);

// Clearance includes the visitor's shoulders. Leave a passage between the
// second and third posts on the south half of the screen and through the veil.
const interiorBounds = [
  [-40.7, -9.6, -8.3, -4.08, 10.6],
  [-40.7, -9.6, 4.08, 8.3, 10.6],
  [-41, -39.05, -5, 5, 10.6],
  [-10.85, -9.15, -5, 0.82, 10.6],
  [-10.85, -9.15, 1.68, 5, 10.6],
  [-30.78, -29.22, -5, -0.91, 10.6],
  [-30.78, -29.22, 0.91, 5, 10.6],
  [-21.97, -18.03, -4.2, -1.84, 2.55], // table and poles
  [-21.5, -18.5, 1.6, 4.2, 3.65], // lampstand
  [-28.35, -25.65, -1.09, 1.09, 2.7], // incense altar
  [-37.81, -32.19, -1.45, 1.45, 3.82], // ark and poles
];
for (const [a, b, c, d, h] of interiorBounds)
  barriers.push(new T.Box3(v(a, -0.1, c), v(b, h, d)));
barriers.push(new T.Box3(v(-40.7, 9.35, -5.5), v(-9.5, 11, 5.5)));
// The posts and incense altar leave a narrow but walkable turning space.
const portals = [
  v(-9, 0, 1.25),
  v(-11, 0, 1.25),
  v(-28.8, 0, 0),
  v(-31.1, 0, 0),
];

// The hanging cord only obstructs a raised camera.
barriers.push(new T.Box3(v(49.7, 4.7, -2), v(50.3, 5.3, 2)));

const ray = new T.Ray();
const hit = v();

function clearance(start: T.Vector3, end: T.Vector3, boxes = barriers) {
  let length = start.distanceTo(end);
  ray.origin.copy(start);
  ray.direction.subVectors(end, start).normalize();
  for (const box of boxes) {
    if (ray.intersectBox(box, hit)) {
      length = Math.min(length, hit.distanceTo(start));
    }
  }
  return length;
}

// A small visibility graph routes taps through the gate and around the altar.
function corners(boxes: T.Box3[]) {
  return boxes
    .flatMap(({ min, max }) =>
      [min.x - 0.2, max.x + 0.2].flatMap(x =>
        [min.z - 0.2, max.z + 0.2].map(z => v(x, 0, z)),
      ),
    )
    .filter(p => !boxes.some(box => box.containsPoint(p)));
}

function route(from: T.Vector3, to: T.Vector3, boxes: T.Box3[]) {
  const nodes = [from, to, ...portals, ...corners(boxes)];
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
      if (cost[next] > cost[nearest] + d && clearance(a, b, boxes) >= d) {
        cost[next] = cost[nearest] + d;
        previous[next] = nearest;
      }
    }
  }
  return [];
}

export class Movement {
  readonly keys = new Set<string>();
  access = new Access();
  denial?: Reason;
  relocated = false;
  private limits: Restriction[] = [];
  private obstacles = barriers;
  get feet() {
    return this.person.body.position;
  }
  private restriction(p: T.Vector3) {
    return this.limits.find(limit => limit.box.containsPoint(p))?.reason;
  }
  private refreshAccess() {
    this.limits = this.access.restrictions();
    this.obstacles = [...barriers, ...this.limits.map(limit => limit.box)];
    if (this.access.hasLoad) this.obstacles.push(loadBoundary);
    this.person.dress(this.access.outfit);
    this.denial = undefined;
    this.relocated = false;
  }
  choose(choice: Choice) {
    this.stop();
    this.path = [];
    this.access = new Access(choice);
    this.refreshAccess();
    const reason = this.restriction(this.feet);
    if (
      reason ||
      (this.access.hasLoad && loadBoundary.containsPoint(this.feet))
    ) {
      this.feet.copy(stations[reason ? "entrance" : "load"]);
      this.relocated = true;
      this.denial = reason;
    }
    this.update(0);
  }
  station(station: Station) {
    const point = stations[station];
    const reason = this.restriction(point);
    if (reason) {
      this.denial = reason;
      return;
    }
    this.path = [];
    this.denial = undefined;
    this.relocated = false;
    this.feet.copy(point);
    this.person.body.rotation.y =
      station === "load"
        ? Math.atan2(point.x - loadPosition.x, point.z - loadPosition.z)
        : Math.PI / 2;
    this.framePoint(point.x - 2, point.z, 14, 1.15, 0.55, "courtyard");
  }
  act(action: Action) {
    if (!this.access.perform(action, this.feet)) return false;
    this.path = [];
    this.refreshAccess();
    return true;
  }

  private readonly person = traveler();
  private path: T.Vector3[] = [];
  private motion = new Motion();
  private delta = v();
  private anchor = v();
  readonly observer = v(12, 1.5, 0);
  private exploringInterior = false;
  private distance = 120;
  private yaw = Math.atan2(91, 56);
  private pitch = 0.45;
  private transition?: {
    start: T.Vector3;
    end: T.Vector3;
    from: number;
    to: number;
    yaw: number;
    pitch: number;
    elapsed: number;
    room: Room;
  };
  private reduced =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(
    scene: T.Scene,
    private camera: T.PerspectiveCamera,
  ) {
    scene.add(this.person.body);
    this.feet.set(60, 0, 0);
    this.person.body.rotation.y = Math.PI / 2;
    this.update(0);
  }
  get walking() {
    return this.path.length > 0;
  }
  get moving() {
    return (
      this.walking ||
      !!this.transition ||
      this.motion.pending ||
      this.keys.size > 0
    );
  }
  get room() {
    return (
      this.transition?.room ??
      (this.distance <= 42 ? roomAt(this.observer) : "courtyard")
    );
  }
  get far() {
    return this.distance > 65;
  }
  private get tentProximity() {
    const { x, z } = this.observer;
    const outside = Math.max(-40 - x, x + 10, Math.abs(z) - 5);
    return 1 - T.MathUtils.smoothstep(outside, 0, 8);
  }
  get framingTent() {
    const { x, z } = this.observer;
    return this.distance <= 42 && x >= -43 && x <= -7 && Math.abs(z) < 7.5;
  }
  get cutaway() {
    // During a pan the lens can still be under the roof after the focus
    // has left the tent. Keep the coverings off until both have cleared it.
    const { x, y, z } = this.camera.position;
    return (
      this.framingTent || (x >= -43 && x <= -7 && Math.abs(z) <= 8 && y <= 13)
    );
  }
  showCurtain(x: number) {
    const eye = this.camera.position.x - x;
    return Math.abs(eye) > 2 && eye * (this.observer.x - x) > 0;
  }
  get restricted() {
    const room = this.room;
    return (
      this.denial ??
      (room === "courtyard" ? undefined : this.access.denied(room))
    );
  }
  private framePoint(
    x: number,
    z: number,
    distance: number,
    yaw: number,
    pitch: number,
    room: Room,
  ) {
    this.stop();
    this.transition = {
      start: this.observer.clone(),
      end: v(x, 1.5, z),
      from: this.distance,
      to: distance,
      yaw: Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)),
      pitch: pitch - this.pitch,
      elapsed: 0,
      room,
    };
    if (this.reduced) this.update(0);
  }
  visit(room: Room) {
    this.denial = undefined;
    this.relocated = false;
    if (room === "courtyard")
      this.framePoint(12, 0, 120, Math.atan2(91, 56), 0.45, room);
    else if (room === "holy-place")
      this.framePoint(-20, 0, 18, 1.18, 0.78, room);
    else this.framePoint(-35, 0, 10, 1.1, 0.68, room);
  }
  center() {
    this.framePoint(
      this.feet.x,
      this.feet.z,
      roomAt(this.feet) === "courtyard" ? 17 : 11,
      this.yaw,
      0.66,
      roomAt(this.feet),
    );
  }
  reset() {
    this.visit("courtyard");
  }
  suspend() {
    this.stop();
    this.person.body.visible = false;
  }
  stop() {
    this.keys.clear();
    this.motion.clear();
  }
  look(dx: number, dy: number) {
    this.transition = undefined;
    this.motion.drag(dx, dy);
  }

  // Intersect a pointer ray with the horizontal plane through the orbit
  // target. Limit the reach near the horizon to keep perspective drags stable.
  private underPointer(
    x: number,
    y: number,
    width: number,
    height: number,
    out: T.Vector3,
  ) {
    const half = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    const up = (1 - (2 * y) / height) * half;
    const rayScale =
      (this.distance * Math.sin(this.pitch)) /
      Math.max(0.22, Math.sin(this.pitch) - up * Math.cos(this.pitch));
    return out
      .set(
        ((2 * x) / width - 1) * half * this.camera.aspect * rayScale,
        0,
        (-up * rayScale) / Math.sin(this.pitch),
      )
      .applyAxisAngle(T.Object3D.DEFAULT_UP, this.yaw);
  }
  pan(
    x: number,
    y: number,
    dx: number,
    dy: number,
    width: number,
    height: number,
  ) {
    this.transition = undefined;
    const start = this.underPointer(x - dx, y - dy, width, height, this.delta);
    const end = this.underPointer(x, y, width, height, this.anchor);
    this.observer.add(start.sub(end));
    this.motion.clear();
  }
  zoom(delta: number, x = 0, y = 0, width = 0, height = 0) {
    this.transition = undefined;
    if (width && height)
      this.underPointer(x, y, width, height, this.anchor).add(this.observer);
    else this.anchor.copy(this.observer);
    this.motion.zoom(delta);
  }
  walkTo(point: T.Vector3) {
    const target = v(clamp(point.x, -71, 71), 0, clamp(point.z, -44, 44));
    this.path = [];
    this.denial = this.restriction(target);
    if (this.denial) return;
    // Snap requests at a post onto the far side of its actual opening.
    for (const [x, z, span] of [
      [50, 0, 10],
      [-10, 1.25, 5],
      [-30, 0, 5],
    ]) {
      if (Math.abs(target.x - x) < 0.92 && Math.abs(target.z) < span) {
        target.set(x + (this.feet.x > x ? -1.85 : 1.85), 0, z);
        break;
      }
    }
    this.denial = this.restriction(target);
    if (this.denial || this.obstacles.some(b => b.containsPoint(target)))
      return;
    this.relocated = false;
    this.path = route(this.feet, target, this.obstacles);
  }
  private stepWalker(dt: number) {
    const body = this.person.body;
    const oldX = this.feet.x,
      oldZ = this.feet.z;
    let remaining = dt * (roomAt(this.feet) === "courtyard" ? 8.6 : 5);
    while (this.path.length && remaining > 0) {
      const d = this.delta.subVectors(this.path[0], this.feet);
      const length = d.length();
      if (length > remaining) {
        this.feet.addScaledVector(d, remaining / length);
        break;
      }
      this.feet.copy(this.path.shift()!);
      remaining -= length;
    }
    const distance = Math.hypot(this.feet.x - oldX, this.feet.z - oldZ);
    if (distance > 0) {
      const turn =
        Math.atan2(oldX - this.feet.x, oldZ - this.feet.z) - body.rotation.y;
      body.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-18 * dt));
    }
    this.person.animate(distance, dt);
    body.visible = true;
  }
  update(dt: number) {
    const pressed = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b));
    const front = pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown");
    const right = pressed("KeyD", "ArrowRight") - pressed("KeyA", "ArrowLeft");
    const rise = Number(this.keys.has("KeyQ")) - Number(this.keys.has("KeyE"));
    if (front || right || rise) this.transition = undefined;
    const tr = this.transition;
    if (tr) {
      const ease = (t: number) => T.MathUtils.smoothstep(t, 0, 0.64);
      const before = ease(tr.elapsed);
      tr.elapsed += this.reduced ? 1 : dt;
      const f = ease(tr.elapsed);
      this.observer.lerpVectors(tr.start, tr.end, f);
      this.distance = T.MathUtils.lerp(tr.from, tr.to, f);
      this.yaw += tr.yaw * (f - before);
      this.pitch += tr.pitch * (f - before);
      if (f === 1) this.transition = undefined;
    }
    const { dx, dy, zoom } = this.motion.step(dt);
    this.yaw -= dx * 0.004;
    this.pitch = clamp(this.pitch + dy * 0.004, 0.23, 1.54);
    if (zoom || rise) {
      const old = this.distance;
      this.distance = clamp(
        old * Math.exp(zoom * 0.00185 + rise * dt * 1.55),
        4 + 2.5 * this.tentProximity,
        215,
      );
      if (zoom) this.observer.lerp(this.anchor, 1 - this.distance / old);
    }
    if (front || right) {
      const speed =
        clamp(this.distance * 0.62, 5, 78) *
        (pressed("ShiftLeft", "ShiftRight") ? 2 : 1);
      this.observer.add(
        this.delta
          .set(right, 0, -front)
          .normalize()
          .applyAxisAngle(T.Object3D.DEFAULT_UP, this.yaw)
          .multiplyScalar(dt * speed),
      );
    }
    // At room scale slide along the side and back walls. The east entrance,
    // a wider zoom and explicit destinations always allow a return outside.
    const close = this.distance <= 24 && !tr;
    const inside = close && this.exploringInterior && this.observer.x <= -10;
    this.observer.x = clamp(this.observer.x, inside ? -36.5 : -122, 122);
    // Narrow the focus area beyond the veil to keep the Ark in view when
    // holding forward at an angle instead of ending up in an empty corner.
    const side = inside
      ? 3.25 - 1.75 * T.MathUtils.smoothstep(-this.observer.x, 30, 36.5)
      : 94;
    this.observer.z = clamp(this.observer.z, -side, side);
    this.exploringInterior =
      this.distance <= 24 &&
      this.observer.x >= -36.5 &&
      this.observer.x <= -10 &&
      Math.abs(this.observer.z) <= 3.25;

    // Leave room above the furnishings even when orbiting at a low angle.
    // Blend the limits at the edges so approaching from outside stays smooth.
    const proximity = this.tentProximity;
    this.distance = Math.max(this.distance, 4 + 2.5 * proximity);
    this.pitch = Math.max(
      this.pitch,
      Math.asin((4 * proximity) / this.distance),
    );
    this.stepWalker(dt);
    const camera = this.camera;
    camera.position
      .setFromSphericalCoords(this.distance, Math.PI / 2 - this.pitch, this.yaw)
      .add(this.observer);
    camera.rotation.set(-this.pitch, this.yaw, 0, "YXZ");
    const fov = clamp(45 / camera.aspect, 45, 104);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
}

// A linen-clad visitor. The wrap, sandals and woven belt are illustrative.
export function traveler(articulated = false) {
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
      const uv = geometry.attributes.uv;
      uv.setXY(i, uv.getX(i) * (depth > 1 ? 2 : 5), t * 1.8);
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
  const belt = new T.Group();
  torso.add(belt);
  cloth(
    belt,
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
      belt,
      ochre,
      [
        [y, 0.465],
        [y + 0.014, 0.465],
      ],
      0.785,
      0.015,
    );
  }
  const knot = oval(belt, indigo, 0.29, 2.11, -0.27, 0.113, 0.095, 0.095);
  knot.rotation.z = -0.3;
  const ties = new T.Group();
  if (articulated) {
    ties.position.set(0, 2.11, -0.27);
    torso.add(ties);
  }
  for (const x of [0.07, 0.26]) {
    const sash = shape(
      articulated ? ties : belt,
      new T.BoxGeometry(0.124, 0.75, 0.04),
      indigo,
      x + 0.12,
      1.79,
      -0.33,
    );
    sash.position.sub(ties.position);
    sash.rotation.x = 0.19;
    sash.rotation.z = x - 0.21;
  }

  oval(torso, skin, 0, 3.15, 0, 0.133, 0.22, 0.132);
  oval(torso, skin, 0, 3.44, -0.05, 0.211, 0.292, 0.233);
  oval(torso, hair, 0, 3.45, 0.067, 0.228, 0.281, 0.205);
  oval(torso, hair, 0, 3.249, -0.13, 0.193, 0.187, 0.168);
  oval(torso, skin, 0, 3.397, -0.274, 0.04, 0.074, 0.057);
  const wrap = new T.Group();
  torso.add(wrap);
  oval(wrap, flax, 0, 3.64, -0.005, 0.255, 0.167, 0.286);
  for (let i = 0; i < 4; i++) {
    const fold = shape(
      wrap,
      new T.TorusGeometry(0.232 - i * 0.006, 0.046, 10, 36),
      i % 2 ? flax : ivory,
      0,
      3.546 + i * 0.048,
      -0.006,
    );
    fold.rotation.set(Math.PI / 2 + 0.17, 0.18 * Math.cos(i * 2), 0);
    fold.scale.y = 1.16;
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
    const elbow = new T.Group();
    const palm = new T.Group();
    if (articulated) {
      oval(arm, flax, 0, -0.61, 0, 0.155, 0.117, 0.164);
      arm.add(elbow);
      elbow.position.y = -0.62;
      oval(elbow, skin, 0, -0.235, 0, 0.103, 0.333, 0.098);
      elbow.add(palm);
      palm.position.y = -0.57;
      oval(palm, skin, 0, 0.02, 0, 0.067, 0.126, 0.102);
      oval(palm, skin, -side * 0.056, 0, -0.071, 0.04, 0.087, 0.043);
      for (let i = 0; i < 4; i++)
        oval(
          palm,
          skin,
          -side * 0.01,
          -0.096,
          (i - 1.5) * 0.042,
          0.038,
          0.089 - Math.abs(i - 1) * 0.009,
          0.024,
        );
    } else {
      oval(arm, skin, 0, -0.8, -0.068, 0.102, 0.34, 0.099).rotation.x = 0.207;
      oval(arm, skin, 0, -1.144, -0.138, 0.076, 0.149, 0.099);
      oval(arm, skin, -side * 0.061, -1.114, -0.215, 0.041, 0.064, 0.034);
    }
    const foot = new T.Group();
    body.add(foot);
    foot.position.x = side * 0.174;
    oval(foot, skin, 0, 0.355, 0, 0.103, 0.355, 0.104);
    oval(foot, leather, 0, 0.05, -0.09, 0.138, 0.05, 0.294);
    oval(foot, skin, 0, 0.114, -0.09, 0.123, 0.084, 0.275);
    oval(foot, leather, 0, 0.123, -0.196, 0.129, 0.088, 0.054);
    oval(foot, leather, 0, 0.193, 0, 0.109, 0.054, 0.117);
    return { side, arm, elbow, palm, foot };
  });

  // Bake fixed pieces into one vertex-colored mesh for each moving part.
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.94,
    map: linenWeave,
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
      if (
        item.material === hair ||
        item.material === skin ||
        item.material === leather
      )
        geometry.attributes.uv.array.fill(0);
      const colors = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) item.material.color.toArray(colors, i * 3);
      geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
      return geometry;
    });
    group.remove(...shapes);
    return shape(group, mergeGeometries(pieces), surface);
  }
  for (const { arm, elbow, palm, foot } of limbs) {
    if (articulated) {
      bake(palm);
      bake(elbow);
    }
    bake(arm);
    bake(foot);
  }
  bake(wrap);
  bake(belt);
  if (articulated) bake(ties);
  const tunic = bake(torso);
  const robe = bake(skirt);
  // Only the lower folds stretch over the stride. Lock the waistband in place.
  const stridePose = robe.geometry.attributes.position.clone();
  for (let i = 0; i < stridePose.count; i++) {
    const weight = 1 - T.MathUtils.smoothstep(stridePose.getY(i), 0.4, 1.95);
    stridePose.setZ(i, stridePose.getZ(i) * (1 + 0.75 * weight));
  }
  robe.geometry.morphAttributes.position = [stridePose];
  robe.updateMorphTargets();
  const dress = wardrobe(torso, tunic, robe, belt, ties, wrap);
  const down = v(0, -1, 0),
    axis = v(),
    bend = v(),
    wrist = v(),
    inverse = new T.Quaternion();
  let phase = 0,
    amplitude = 0;
  return {
    body,
    dress,
    joints: { torso, limbs, robe, ties },
    // Solve each arm in torso space, with the elbow bent down and out.
    // Targets are relative to the actor's feet, even during the approach.
    reach(side: number, target: T.Vector3, roll: number, lean: number) {
      const { arm, elbow, palm } = limbs[side < 0 ? 0 : 1];
      torso.rotation.x = -lean;
      torso.position.z = 0.45 * Math.sin(lean);
      inverse.copy(torso.quaternion).invert();
      wrist
        .copy(target)
        .sub(torso.position)
        .applyQuaternion(inverse)
        .sub(arm.position);
      const length = clamp(wrist.length(), 0.1, 1.189);
      axis.copy(wrist).normalize();
      const along = (length * length + 0.62 ** 2 - 0.57 ** 2) / (2 * length);
      bend.set(side * 0.65, -1, 0.24);
      bend
        .addScaledVector(axis, -bend.dot(axis))
        .setLength(Math.sqrt(0.62 ** 2 - along ** 2))
        .addScaledVector(axis, along);
      wrist.copy(axis).multiplyScalar(length).sub(bend).normalize();
      arm.quaternion.setFromUnitVectors(down, bend.normalize());
      elbow.quaternion
        .setFromUnitVectors(down, wrist)
        .premultiply(inverse.copy(arm.quaternion).invert());
      palm.rotation.y = roll;
    },
    animate(
      distance: number,
      dt: number,
      reach = 0,
      spread = 0,
      otherReach = reach,
    ) {
      phase = (phase + (distance * Math.PI) / 1.32) % (Math.PI * 2);
      amplitude = T.MathUtils.damp(amplitude, distance > 0 ? 1 : 0, 14, dt);
      torso.position.y = amplitude * 0.04 * Math.sin(phase) ** 2;
      torso.rotation.x = torso.position.z = 0;
      torso.rotation.y = amplitude * 0.084 * Math.cos(phase);
      robe.morphTargetInfluences![0] =
        amplitude * (0.16 + 0.84 * Math.abs(Math.cos(phase)));
      for (const { side, arm, elbow, palm, foot } of limbs) {
        const stride = Math.cos(phase) * amplitude * side;
        const rise = Math.max(0, Math.sin(phase) * side) * amplitude;
        foot.position.z = 0.51 * stride;
        foot.position.y = 0.185 * rise;
        foot.rotation.x = -0.2 * rise;
        arm.rotation.set(
          0.305 * stride + (side < 0 ? reach : otherReach),
          0,
          side * (0.122 + spread),
        );
        if (articulated) {
          elbow.rotation.set(0.22, 0, 0);
          palm.rotation.y = 0;
        }
      }
    },
  };
}
