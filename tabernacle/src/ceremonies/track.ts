import * as T from "three/webgpu";

const { smoothstep, clamp, lerp } = T.MathUtils;
export type Spot = [x: number, z: number];
// Facing directions as rotations around Y, for figures that look along -Z.
export const west = Math.PI / 2,
  east = -Math.PI / 2,
  north = 0,
  south = Math.PI;
export const toward = (from: Spot, to: Spot) =>
  Math.atan2(from[0] - to[0], from[1] - to[1]);
export type Step = {
  x: number;
  z: number;
  heading: number;
  travelled: number;
  speed: number;
};

export const turnTo = (a: number, b: number, k: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// A walk along rounded corners, with a gentle start and stop. Position and
// stride depend only on the time given, never on the previous frame.
export class Track {
  private readonly length: number;
  private readonly curve?: T.CurvePath<T.Vector3>;
  readonly end: number;
  constructor(
    points: Spot[],
    readonly start = 0,
    private readonly pace = 2,
    private readonly face?: number,
    private readonly from?: number,
  ) {
    if (points.length === 1) points = [points[0], points[0]];
    const v = points.map(([x, z]) => new T.Vector3(x, 0, z));
    const path = new T.CurvePath<T.Vector3>();
    let at = v[0];
    for (let i = 1; i < v.length; i++) {
      if (i === v.length - 1) {
        path.add(new T.LineCurve3(at, v[i]));
        break;
      }
      const a = v[i].clone().sub(at),
        b = v[i + 1].clone().sub(v[i]);
      const r = Math.min(1.3, a.length() / 2, b.length() / 2);
      const p = v[i].clone().addScaledVector(a.normalize(), -r),
        q = v[i].clone().addScaledVector(b.normalize(), r);
      path.add(new T.LineCurve3(at, p));
      path.add(new T.QuadraticBezierCurve3(p, v[i], q));
      at = q;
    }
    this.curve = path;
    this.length = path.getLength();
    this.end = start + (this.length < 0.01 ? 0 : this.length / pace + 0.7);
  }
  // Distance under a speed that ramps up and down over 0.7 seconds.
  private covered(t: number) {
    const total = this.end - this.start;
    if (total <= 0) return 0;
    const u = clamp(t - this.start, 0, total),
      r = Math.min(0.7, total / 2);
    const v = this.length / (total - r);
    if (u < r) return (v * u * u) / (2 * r);
    if (u > total - r) return this.length - (v * (total - u) ** 2) / (2 * r);
    return v * (u - r / 2);
  }
  at(t: number, behind = 0): Step {
    const s = this.covered(t) - behind;
    const speed =
      Math.abs(this.covered(t + 0.03) - this.covered(t - 0.03)) / 0.06;
    const point = (d: number) => {
      if (this.length < 0.01) return this.curve!.curves[0].getPoint(0);
      const u = clamp(d / this.length, 0, 1);
      const p = this.curve!.getPointAt(u);
      if (d < 0) {
        const q = this.curve!.getPointAt(0.001);
        p.add(p.clone().sub(q).normalize().multiplyScalar(-d));
      }
      return p;
    };
    const p = point(s);
    let heading = this.from ?? this.face ?? 0;
    if (this.length >= 0.01) {
      const a = point(s - 0.4),
        b = point(Math.min(s + 0.4, this.length));
      heading = Math.atan2(a.x - b.x, a.z - b.z);
    }
    if (this.face !== undefined && !behind)
      heading = turnTo(
        heading,
        this.face,
        smoothstep(t, this.end - 0.55, this.end + 0.75),
      );
    return { x: p.x, z: p.z, heading, travelled: s, speed };
  }
}
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smoothstep(t, a, b) * (1 - smoothstep(t, c, d));
export { smoothstep, clamp, lerp };
