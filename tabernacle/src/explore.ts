import * as T from "three/webgpu";
import type { Room } from "./rooms.js";

const { clamp, lerp, smoothstep } = T.MathUtils;
const V = T.Vector3;
type Orbit = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  distance: number;
};
type Look = { x: number; z: number; yaw: number; pitch: number };
export type Stop = {
  at: [number, number, number];
  yaw: number;
  pitch: number;
};
const west = Math.PI / 2;
type Chamber = Exclude<Room, "courtyard">;
// Something the lens keeps out of. A view of it aims `lift` above the ground
// and stays `reach` away. `soft` is the distance over which this takes hold.
type Mass = {
  box: T.Box3;
  core: { west: number; east: number; side: number; z?: number };
  lift: number;
  reach: number;
  soft: number;
};
// The measures of one sanctuary, as far as the camera needs them.
export type Site = {
  eye: number;
  overview: Orbit;
  bounds: { west: number; east: number; side: number };
  far: number;
  // Where the visitor stands on entering each room, and how far a step may go.
  views: Record<Chamber, Look & { fov?: number }>;
  floors: Record<Chamber, { west: number; east: number; side: number }>;
  obstacles: [x: number, z: number, radius: number][];
  // The lens always travels through these openings.
  door: Stop[];
  veil: Stop[];
  leaving: Stop;
  approach(p: T.Vector3, look: T.Euler): Stop[];
  masses: Mass[];
  inside(p: T.Vector3): boolean;
};

export const tabernacle: Site = {
  eye: 3.35,
  overview: { x: 8, z: 0, yaw: 1.02, pitch: 0.44, distance: 118 },
  bounds: { west: -75, east: 90, side: 55 },
  far: 185,
  views: {
    "holy-place": { x: -11.7, z: 0.55, yaw: west - 0.03, pitch: -0.1 },
    "most-holy-place": { x: -31.3, z: 3, yaw: west - 0.64, pitch: -0.25 },
  },
  floors: {
    "holy-place": { west: -28.1, east: -11.2, side: 2.7 },
    "most-holy-place": { west: -38.8, east: -31.1, side: 3.9 },
  },
  obstacles: [
    [-35, 0, 2.15],
    [-20, 3, 1.25],
    [-20, -3, 1.45],
    [-27, 0, 1.05],
  ],
  // The posts leave a passage south of the center in the screen, and at the
  // center of the veil.
  door: [
    { at: [-2.5, 4, 1.3], yaw: west, pitch: -0.12 },
    { at: [-9.6, 3.45, 1.25], yaw: west, pitch: -0.07 },
  ],
  veil: [
    { at: [-23, 3.55, 0.62], yaw: west, pitch: -0.08 },
    { at: [-29.9, 3.55, 0.35], yaw: west, pitch: -0.12 },
  ],
  leaving: { at: [17, 11, 8], yaw: west - 0.2, pitch: -0.3 },
  approach(p, look) {
    const stops: Stop[] = [];
    // Rise over the roof when starting behind or beside the tent.
    if (p.x < 0)
      stops.push({
        at: [Math.min(-6, p.x * 0.55), Math.max(17, p.y), p.z * 0.6],
        yaw: look.y,
        pitch: Math.min(look.x, -0.5),
      });
    if (p.x < 6 || Math.abs(p.z) > 26)
      stops.push({ at: [9, 8.5, 3], yaw: west, pitch: -0.32 });
    return stops;
  },
  masses: [
    {
      box: new T.Box3(new V(-42, -1, -7), new V(-8.4, 11.6, 7)),
      core: { west: -41, east: -9, side: 6 },
      lift: 5.6,
      reach: 15,
      soft: 11,
    },
  ],
  inside: ({ x, y, z }) => x < -9.9 && x > -40 && Math.abs(z) < 5 && y < 10,
};
type Flight = {
  curve: T.CatmullRomCurve3;
  angles: { yaw: number; pitch: number }[];
  marks: number[];
  times: number[];
  elapsed: number;
  room: Room;
  fov: [number, number];
  haste: number;
};

// One way to look at everything. Outside, the camera orbits a point on the
// ground. Inside, the visitor stands still and looks around. The rooms are
// joined only by deliberate moves through the curtains.
export class Explorer {
  room: Room = "courtyard";
  readonly orbit: Orbit;
  private readonly goal: Orbit;
  private readonly spot: Look;
  private readonly step: Look;
  private flight?: Flight;
  private pace = 14;
  private readonly ray = new T.Ray();
  private readonly hit = new V();
  private readonly target = new V();
  private readonly reduced =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  constructor(
    readonly camera: T.PerspectiveCamera,
    private readonly site: Site = tabernacle,
  ) {
    this.orbit = { ...site.overview };
    this.goal = { ...site.overview };
    this.spot = { ...site.views["holy-place"] };
    this.step = { ...this.spot };
    this.update(0);
  }
  get moving() {
    if (this.flight) return true;
    const [a, b] =
      this.room === "courtyard"
        ? [this.orbit, this.goal]
        : [this.spot, this.step];
    return Object.keys(a).some(
      k =>
        Math.abs(a[k as keyof Look] - b[k as keyof Look]) >
        (k === "yaw" || k === "pitch" ? 0.0004 : 0.004),
    );
  }
  get flying() {
    return !!this.flight;
  }
  // The lens is under the roof, whichever room it is heading for.
  get inside() {
    return this.site.inside(this.camera.position);
  }
  get far() {
    return !this.flight && this.room === "courtyard";
  }

  // ---- Destinations
  visit(room: Room) {
    if (this.flight) this.land();
    const { views, door, veil, overview, leaving, eye } = this.site;
    const from = this.room;
    if (room === "courtyard" && from === "courtyard")
      return this.glide(overview);
    if (room === from) {
      Object.assign(this.step, views[room as keyof typeof views]);
      this.pace = 3.6;
      if (this.reduced) this.settle();
      return;
    }
    const p = this.camera.position;
    const e = new T.Euler().setFromQuaternion(this.camera.quaternion, "YXZ");
    const stops: Stop[] = [{ at: [p.x, p.y, p.z], yaw: e.y, pitch: e.x }];
    if (from === "courtyard") {
      stops.push(...this.site.approach(p, e));
      stops.push(...door);
    }
    if (from === "most-holy-place") stops.push(...[...veil].reverse());
    if (room === "most-holy-place") stops.push(...veil);
    if (room === "courtyard") {
      stops.push(...[...door].reverse());
      stops.push(leaving);
      Object.assign(this.goal, overview);
      Object.assign(this.orbit, overview);
      const at = this.lens(overview);
      stops.push({
        at: [at.x, at.y, at.z],
        yaw: overview.yaw,
        pitch: -overview.pitch,
      });
    } else {
      const view = views[room];
      Object.assign(this.spot, view);
      Object.assign(this.step, view);
      stops.push({
        at: [view.x, eye, view.z],
        yaw: view.yaw,
        pitch: view.pitch,
      });
    }
    this.flight = this.plan(stops, room);
    this.room = room;
    if (this.reduced) this.land();
  }
  // Slow near both ends and steady between them, whatever the distance.
  private plan(stops: Stop[], room: Room): Flight {
    const points = stops.map(s => new V(...s.at));
    const curve = new T.CatmullRomCurve3(points, false, "centripetal");
    let yaw = stops[0].yaw;
    const angles = stops.map(s => {
      yaw += Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw));
      return { yaw, pitch: s.pitch };
    });
    const n = 240,
      lengths = [0];
    const a = new V(),
      b = curve.getPoint(0);
    for (let i = 1; i <= n; i++) {
      curve.getPoint(i / n, a);
      lengths.push(lengths[i - 1] + a.distanceTo(b));
      b.copy(a);
    }
    const total = lengths[n];
    const times = [0];
    for (let i = 1; i <= n; i++) {
      const s = (lengths[i] + lengths[i - 1]) / 2;
      const speed = Math.min(2.2 + 2.1 * s, 2.2 + 1.9 * (total - s), 46);
      times.push(times[i - 1] + (lengths[i] - lengths[i - 1]) / speed);
    }
    return {
      curve,
      angles,
      marks: points.map((_, i) => i / (points.length - 1)),
      times,
      elapsed: 0,
      room,
      fov: [this.fov(this.room), this.fov(room)],
      haste: 1,
    };
  }
  private land() {
    if (!this.flight) return;
    this.flight = undefined;
    this.settle();
  }
  private settle() {
    Object.assign(this.orbit, this.goal);
    Object.assign(this.spot, this.step);
  }
  private glide(to: Partial<Orbit>) {
    const { goal, orbit } = this;
    Object.assign(goal, to);
    goal.yaw =
      orbit.yaw +
      Math.atan2(
        Math.sin(goal.yaw - orbit.yaw),
        Math.cos(goal.yaw - orbit.yaw),
      );
    this.pace = 3.2;
    if (this.reduced) this.settle();
  }
  // Move closer to a chosen point on the ground.
  approach(point: T.Vector3) {
    if (this.room !== "courtyard" || this.flight) return;
    const { bounds } = this.site;
    this.glide({
      x: clamp(point.x, bounds.west, bounds.east),
      z: clamp(point.z, -bounds.side, bounds.side),
      distance: clamp(this.goal.distance * 0.5, 17, 60),
      pitch: clamp(this.goal.pitch, 0.22, 0.6),
    });
  }

  // ---- Mouse, touchpad and touch
  private take() {
    // Touching the view shortens a flight and stops a glide where it is.
    if (this.flight) {
      this.flight.haste = 3;
      return false;
    }
    if (this.pace < 14) {
      Object.assign(this.goal, this.orbit);
      Object.assign(this.step, this.spot);
      this.pace = 14;
    }
    return true;
  }
  look(dx: number, dy: number) {
    if (!this.take()) return;
    if (this.room === "courtyard") {
      this.goal.yaw -= dx * 0.0052;
      this.goal.pitch = clamp(this.goal.pitch + dy * 0.0042, 0.1, 1.45);
    } else {
      this.step.yaw += dx * 0.0034;
      this.step.pitch = clamp(this.step.pitch + dy * 0.003, -1.15, 1);
    }
  }
  // Keep the same spot of ground under the pointer.
  pan(x: number, y: number, dx: number, dy: number, w: number, h: number) {
    if (!this.take()) return;
    if (this.room !== "courtyard") return this.look(dx, dy);
    const a = this.under(x - dx, y - dy, w, h),
      b = this.under(x, y, w, h);
    this.goal.x += a.x - b.x;
    this.goal.z += a.z - b.z;
    this.hold();
  }
  zoom(delta: number, x?: number, y?: number, w = 1, h = 1) {
    if (!this.take()) return;
    delta = clamp(delta, -240, 240);
    if (this.room !== "courtyard") {
      // Step toward whatever lies under the pointer, but never through it.
      const { step } = this;
      const half = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
      const aside =
        x === undefined
          ? 0
          : Math.atan(((2 * x) / w - 1) * half * this.camera.aspect);
      const heading = step.yaw - aside * (delta < 0 ? 1 : 0);
      const d = -delta * 0.012;
      step.x -= Math.sin(heading) * d;
      step.z -= Math.cos(heading) * d;
      this.hold();
      return;
    }
    const old = this.goal.distance;
    this.goal.distance = clamp(old * Math.exp(delta * 0.0017), 8.5, this.site.far);
    if (x !== undefined && y !== undefined && delta < 0) {
      const p = this.under(x, y, w, h);
      const k = 1 - this.goal.distance / old;
      this.goal.x += p.x * k;
      this.goal.z += p.z * k;
    }
    // Widening the view drifts back toward the court.
    if (delta > 0) {
      const k =
        0.35 *
        (1 - old / this.goal.distance) *
        smoothstep(this.goal.distance, 50, 150);
      this.goal.x = lerp(this.goal.x, this.site.overview.x, k);
      this.goal.z = lerp(this.goal.z, this.site.overview.z, k);
    }
    this.hold();
  }
  private under(x: number, y: number, w: number, h: number) {
    const { pitch, yaw, distance } = this.goal;
    const half = Math.tan(T.MathUtils.degToRad(this.camera.fov / 2));
    const up = (1 - (2 * y) / h) * half;
    // Limit the reach near the horizon to keep a low view steady.
    const scale =
      (distance * Math.sin(pitch)) /
      Math.max(0.2, Math.sin(pitch) - up * Math.cos(pitch));
    return new V(
      ((2 * x) / w - 1) * half * this.camera.aspect * scale,
      0,
      (-up * scale) / Math.max(0.2, Math.sin(pitch)),
    ).applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
  }
  private hold() {
    const { goal, step } = this;
    const { bounds } = this.site;
    goal.x = clamp(goal.x, bounds.west, bounds.east);
    goal.z = clamp(goal.z, -bounds.side, bounds.side);
    if (this.room === "courtyard") return;
    this.clear(step, this.room);
  }
  // Walk around the furnishings instead of through them.
  private clear(step: Look, room: Exclude<Room, "courtyard">) {
    const { west: far, east: near, side } = this.site.floors[room];
    step.x = clamp(step.x, far, near);
    step.z = clamp(step.z, -side, side);
    for (const [x, z, r] of this.site.obstacles) {
      const dx = step.x - x,
        dz = step.z - z,
        d = Math.hypot(dx, dz);
      if (d < r) {
        step.x = x + (dx / (d || 1)) * r;
        step.z = z + (dz / (d || 1)) * r;
      }
    }
    step.x = clamp(step.x, far, near);
    step.z = clamp(step.z, -side, side);
  }

  // ---- Every frame
  private fov(room: Room) {
    const { aspect } = this.camera;
    if (room === "courtyard")
      return clamp(44 / Math.min(1, aspect * 0.8), 44, 80);
    const { fov = 58 } = this.site.views[room];
    return clamp(fov / Math.min(1, aspect * 0.82), fov, 88);
  }
  private lens({ x, z, yaw, pitch, distance }: Orbit) {
    // Look at the roof rather than the ground beneath the tent.
    let lift = 0,
      reach = distance;
    for (const { core, lift: rise, reach: room, soft } of this.site.masses) {
      const dx = Math.max(core.west - x, x - core.east, 0),
        dz = Math.max(Math.abs(z - (core.z ?? 0)) - core.side, 0);
      const near = 1 - smoothstep(Math.hypot(dx, dz), 0, soft);
      lift = Math.max(lift, rise * near);
      reach = Math.max(reach, 9 + room * near);
    }
    this.target.set(x, 1.7 + lift, z);
    const at = new V().setFromSphericalCoords(reach, Math.PI / 2 - pitch, yaw);
    const { ray, hit } = this;
    ray.origin.copy(this.target);
    ray.direction.copy(at).normalize();
    // Stop short of a building that would come between the lens and its aim.
    for (const { box } of this.site.masses)
      if (!box.containsPoint(this.target) && ray.intersectBox(box, hit)) {
        const d = hit.distanceTo(this.target);
        if (
          d < at.length() &&
          box.containsPoint(at.clone().add(this.target))
        )
          at.setLength(Math.max(3, d - 0.4));
      }
    at.add(this.target);
    at.y = Math.max(at.y, 1.15);
    return at;
  }
  update(dt: number) {
    const { camera, flight } = this;
    let fov: number;
    if (flight) {
      flight.elapsed += dt * flight.haste;
      const { times, marks, angles, curve } = flight;
      const total = times[times.length - 1];
      const e = Math.min(flight.elapsed, total);
      let i = 1;
      while (i < times.length - 1 && times[i] < e) i++;
      const u =
        (i -
          1 +
          clamp((e - times[i - 1]) / (times[i] - times[i - 1] || 1), 0, 1)) /
        (times.length - 1);
      curve.getPoint(u, camera.position);
      // Ease the heading between the same marks as the path.
      let k = 1;
      while (k < marks.length - 1 && marks[k] < u) k++;
      const f = smoothstep(u, marks[k - 1], marks[k]);
      camera.rotation.set(
        lerp(angles[k - 1].pitch, angles[k].pitch, f),
        lerp(angles[k - 1].yaw, angles[k].yaw, f),
        0,
        "YXZ",
      );
      fov = lerp(
        flight.fov[0],
        flight.fov[1],
        smoothstep(e / total, 0.1, 0.95),
      );
      if (flight.elapsed >= total) this.flight = undefined;
    } else {
      const k = this.reduced ? 1 : 1 - Math.exp(-this.pace * dt);
      const outside = this.room === "courtyard";
      const [now, goal] = outside
        ? [this.orbit, this.goal]
        : [this.spot, this.step];
      for (const key of Object.keys(now) as (keyof Look)[])
        now[key] =
          (key as string) === "distance"
            ? now[key] * Math.pow(goal[key] / now[key], k)
            : lerp(now[key], goal[key], k);
      if (!this.moving) {
        Object.assign(now, goal);
        this.pace = 14;
      }
      if (this.room !== "courtyard") this.clear(this.spot, this.room);
      if (outside) {
        camera.position.copy(this.lens(this.orbit));
        camera.up.set(0, 1, 0);
        camera.lookAt(this.target);
      } else {
        camera.position.set(this.spot.x, this.site.eye, this.spot.z);
        camera.rotation.set(this.spot.pitch, this.spot.yaw, 0, "YXZ");
      }
      fov = this.fov(this.room);
    }
    if (Math.abs(camera.fov - fov) > 0.001) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
  // Compass heading in degrees, clockwise from north.
  get bearing() {
    const d = new V();
    this.camera.getWorldDirection(d);
    return (
      ((Math.round((Math.atan2(d.x, -d.z) * 180) / Math.PI) % 360) + 360) % 360
    );
  }
}
