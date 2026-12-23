import * as T from "three/webgpu";
import { altarX } from "../altar.js";
import { hornCurve, bronzeHorn } from "../horn.js";
import type { Lesson } from "./lessons.js";

const V = T.Vector3;
const { smoothstep, lerp } = T.MathUtils;
const { PI, sin, cos } = Math;
const v = (x: number, y: number, z: number) => new V(x, y, z);
export const blood = 0x6b0d09;
// A fixed scatter, so a replay leaves the same marks.
const chance = (n: number) => {
  const s = sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
const settled = 60;

// The outer side of the altar and the panel between its rails.
const wall = altarX + 2.452;
export const throws = [
  [2.2, -0.45],
  [2.32, 0.45],
  [2.16, 1.3],
].map(([y, z]) => v(wall, y, z));
export const sprinkles = Array.from({ length: 7 }, (_, i) =>
  v(wall, 1.95 + 0.46 * chance(i + 3), 0.72 + 1.25 * chance(i + 41)),
);
// East of the ark: the edge of the cover, then seven places before it.
const edge = -33.75;
export const coverEdge = v(edge, 1.58, 0.08);
export const before = Array.from({ length: 7 }, (_, i) =>
  v(edge + 0.36 + 0.34 * chance(i + 8), 0.012, -0.62 + 0.2 * i),
);

// The second application falls beside the first, not over it.
export const beside = (p: T.Vector3) =>
  p.y > 1 ? v(p.x, p.y, p.z - 0.42) : v(p.x + 0.13, p.y, p.z + 0.09);

// A low, wet dome with an uneven rim and a few separate droplets.
function splash() {
  const place: number[] = [],
    index: number[] = [];
  const dome = (
    cx: number,
    cz: number,
    radius: (a: number) => number,
    height: number,
    turns: number,
  ) => {
    const start = place.length / 3,
      rows = 5;
    place.push(cx, height, cz);
    for (let r = 1; r <= rows; r++)
      for (let k = 0; k < turns; k++) {
        const a = (k / turns) * 2 * PI,
          q = r / rows;
        place.push(
          cx + radius(a) * q * cos(a),
          height * Math.sqrt(Math.max(0, 1 - q ** 4)),
          cz + radius(a) * q * sin(a),
        );
      }
    const at = (r: number, k: number) =>
      start + 1 + (r - 1) * turns + (k % turns);
    for (let k = 0; k < turns; k++) {
      index.push(start, at(1, k + 1), at(1, k));
      for (let r = 1; r < rows; r++)
        index.push(
          at(r, k),
          at(r, k + 1),
          at(r + 1, k),
          at(r, k + 1),
          at(r + 1, k + 1),
          at(r + 1, k),
        );
    }
  };
  dome(
    0,
    0,
    a =>
      0.6 +
      0.1 * sin(2 * a + 0.4) +
      0.07 * sin(5 * a + 1) +
      0.17 * Math.max(0, sin(7 * a + 2 * sin(a))) ** 3,
    0.06,
    56,
  );
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      d = 0.88 + 0.5 * chance(i),
      r = 0.05 + 0.08 * chance(i + 20);
    dome(d * cos(a), d * sin(a), () => r, 0.045, 12);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// A run that thins as it falls and ends in a full drop. One unit long.
function run() {
  const rows = 22,
    cols = 6;
  const g = new T.PlaneGeometry(1, 1, cols, rows);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      f = 0.5 - p.getY(i);
    const wide =
      f < 0.84
        ? lerp(0.5, 0.24, smoothstep(f, 0, 0.5))
        : 0.42 * Math.sqrt(Math.max(0, 1 - ((f - 0.86) / 0.14) ** 2));
    p.setXYZ(
      i,
      u * Math.max(wide, f < 0.84 ? 0.24 : 0) + 0.12 * sin(f * 7),
      -f,
      0.3 * Math.sqrt(Math.max(0, 1 - u * u)) * (0.5 + f),
    );
  }
  g.computeVertexNormals();
  return g;
}

// Blood that stays where it lands. Every mark follows from the lesson clock.
export class Stains {
  readonly group = new T.Group();
  private readonly wet = new T.MeshStandardMaterial({
    color: blood,
    roughness: 0.2,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  private readonly spots = new T.InstancedMesh(splash(), this.wet, 120);
  private readonly runs = new T.InstancedMesh(run(), this.wet, 120);
  private readonly coat: T.Mesh<T.PlaneGeometry>;
  private readonly item = new T.Object3D();
  private readonly turn = new T.Quaternion();
  constructor() {
    this.coat = new T.Mesh(new T.PlaneGeometry(1, 1, 48, 18), this.wet);
    for (const mesh of [this.spots, this.runs, this.coat]) {
      mesh.name = "blood";
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }
  clear() {
    this.spots.count = this.runs.count = 0;
    this.coat.visible = false;
  }
  finish() {
    for (const mesh of [this.spots, this.runs]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  spot(p: T.Vector3, normal: T.Vector3, size: number, seed: number) {
    if (size <= 0.001 || this.spots.count >= 120) return;
    const { item } = this;
    item.position.copy(p);
    item.quaternion
      .setFromUnitVectors(T.Object3D.DEFAULT_UP, normal)
      .multiply(
        this.turn.setFromAxisAngle(
          T.Object3D.DEFAULT_UP,
          chance(seed) * 2 * PI,
        ),
      );
    item.scale.set(size, size * 0.7, size * (0.7 + 0.45 * chance(seed + 5)));
    item.updateMatrix();
    this.spots.setMatrixAt(this.spots.count++, item.matrix);
  }
  // A drip down a wall that faces east.
  drip(p: T.Vector3, width: number, length: number) {
    if (length <= 0.004 || this.runs.count >= 120) return;
    const { item } = this;
    item.position.copy(p);
    item.rotation.set(0, PI / 2, 0);
    item.scale.set(width, length, width * 0.6);
    item.updateMatrix();
    this.runs.setMatrixAt(this.runs.count++, item.matrix);
  }
  // A splash against the altar, with runs that creep down from it.
  splashed(p: T.Vector3, size: number, age: number, seed: number) {
    if (age <= 0) return;
    const land = smoothstep(age, 0, 0.16);
    const east = v(1, 0, 0);
    this.spot(p, east, size * land, seed);
    const small = size > 0.15 ? 5 : 1;
    for (let i = 0; i < small; i++)
      this.spot(
        v(
          p.x,
          p.y + size * 1.5 * (chance(seed + i * 3) - 0.45),
          p.z + size * 3 * (chance(seed + i * 7 + 1) - 0.5),
        ),
        east,
        size * (0.2 + 0.28 * chance(seed + i)) * land,
        seed + i,
      );
    const count = size > 0.15 ? 5 : 1;
    for (let i = 0; i < count; i++) {
      const across = count > 1 ? (i / (count - 1) - 0.5) * size * 1.05 : 0;
      const reach = Math.min(
        p.y - 1.64,
        size * (0.9 + 1.5 * chance(seed + i * 11)),
      );
      const crawl = 1 - Math.exp(-Math.max(0, age - 0.12 * i) * 0.85);
      this.drip(
        v(p.x + 0.002, p.y - size * 0.2, p.z + across),
        size * 0.12 + 0.008,
        size * 0.3 + reach * crawl - size * 0.3 * (1 - crawl),
      );
    }
  }
  // A coat over the tip of the horn. Its lower edge breaks into runs.
  horn(amount: number, x: number, z: number) {
    if (amount <= 0.01) return;
    const p = this.coat.geometry.attributes.position;
    const { points, root, tip } = bronzeHorn(1, 1);
    const at = new V();
    const cols = 48;
    for (let i = 0; i < p.count; i++) {
      const c = i % (cols + 1),
        q = Math.floor(i / (cols + 1)) / 18;
      const a = (c / cols) * 2 * PI;
      const ragged =
        0.3 +
        0.1 * sin(2 * a + 0.6) +
        0.36 * Math.max(0, sin(5 * a + 1.3 * sin(a))) ** 4 +
        0.2 * Math.max(0, sin(3 * a + 2)) ** 6;
      // From the crown of the tip, down past its rim and along the sides.
      hornCurve(points, root, tip, 1.1 - q * (0.1 + ragged * amount), a, at, {
        lift: 0.0065 * Math.sqrt(Math.max(0, 1 - q ** 6)) - 0.0015,
      });
      p.setXYZ(i, at.x + x, at.y, at.z + z);
    }
    p.needsUpdate = true;
    this.coat.geometry.computeVertexNormals();
    this.coat.visible = true;
  }

  // ---- The marks of each act. Ages count from the moment of contact.
  onSides(age: (i: number) => number) {
    throws.forEach((p, i) => this.splashed(p, 0.24, age(i), i * 17 + 2));
  }
  onSide(age: (i: number) => number) {
    sprinkles.forEach((p, i) => this.splashed(p, 0.062, age(i), i * 13 + 5));
  }
  onHorn(touches: number) {
    this.horn(smoothstep(touches, 0, 3), altarX, 0);
  }
  atBase(p: T.Vector3, poured: number) {
    const up = v(0, 1, 0);
    const size = 0.52 * Math.sqrt(poured);
    this.spot(p, up, size, 4);
    for (let i = 0; i < 4; i++)
      this.spot(
        v(
          p.x + size * 0.6 * cos(i * 1.7),
          p.y - 0.002,
          p.z + size * 0.75 * sin(i * 1.7),
        ),
        up,
        size * (0.4 + 0.2 * chance(i)),
        i + 9,
      );
  }
  onCover(age: number, middle = coverEdge) {
    if (age <= 0) return;
    const land = smoothstep(age, 0, 0.16);
    const up = v(0, 1, 0),
      east = v(1, 0, 0);
    for (let i = 0; i < 5; i++) {
      const z = middle.z + 0.13 * (i - 2) + 0.05 * (chance(i) - 0.5);
      this.spot(
        v(edge - 0.035 - 0.05 * chance(i + 2), 1.5775, z),
        up,
        (0.05 + 0.035 * chance(i + 9)) * land,
        i,
      );
      this.spot(v(edge + 0.002, 1.542, z), east, 0.043 * land, i + 30);
      // Runs cross the rim of the cover and reach the panel of the chest.
      const crawl = 1 - Math.exp(-Math.max(0, age - 0.25 * i) * 0.7);
      this.drip(
        v(edge + 0.024, 1.55, z + 0.012),
        0.021,
        0.02 + (i % 2 ? 0.09 + 0.12 * chance(i + 4) : 0.31) * crawl,
      );
      if (i % 2 === 0)
        this.drip(
          v(edge + 0.004, 1.25, z + 0.012),
          0.019,
          (0.16 + 0.3 * chance(i + 14)) * smoothstep(age, 1.4, 6),
        );
    }
  }
  onGround(age: (i: number) => number, places = before) {
    places.forEach((p, i) => {
      const land = smoothstep(age(i), 0, 0.18);
      this.spot(p, v(0, 1, 0), 0.085 * land, i + 50);
      this.spot(
        v(
          p.x + 0.12 * (chance(i) - 0.3),
          p.y,
          p.z + 0.1 * (chance(i + 1) - 0.5),
        ),
        v(0, 1, 0),
        0.04 * land,
        i + 60,
      );
    });
  }
  // What earlier steps left at the place that is now in view.
  earlier({ steps }: Lesson, index: number, site: string) {
    const old = () => settled;
    const done = new Set<string>();
    for (const step of steps.slice(0, index)) {
      const key =
        step.visual === "blood" && step.id === "horns" ? "horns" : step.visual;
      if (done.has(key)) continue;
      done.add(key);
      const near = site === "ark" ? step.site === "ark" : step.site !== "ark";
      if (!near) continue;
      if (key === "blood") this.onSides(old);
      if (key === "horns" || key === "cleanse") this.onHorn(3);
      if (key === "horns") this.atBase(base, 1);
      if (key === "cleanse") this.onSide(old);
      if (key === "household") {
        this.onCover(settled);
        this.onGround(old);
      }
    }
  }
}
// Where the rest of the bowl is poured, beside the corner of the altar.
export const base = v(altarX + 2.62, 0.02, 2.05);
