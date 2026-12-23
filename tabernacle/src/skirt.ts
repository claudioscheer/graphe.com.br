import * as T from "three/webgpu";
import { linenWeave } from "./cloth.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
const V = T.Vector3;
export type Limbs = {
  waist: T.Vector3;
  // Hip, knee and ankle of each leg, in the space of the figure.
  legs: [T.Vector3, T.Vector3, T.Vector3][];
};

// The skirt drapes over the moving legs. Each ring is a smooth hull around
// both shins and the hanging cloth, so a step pushes the fabric forward and
// the far side trails behind. The same shape settles on the ground to kneel.
export class Skirt {
  readonly mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  private readonly place: T.BufferAttribute;
  private readonly normal: T.BufferAttribute;
  private readonly shade: T.BufferAttribute;
  private readonly paths = [0, 1].map(() => new V());
  private readonly trail: T.Vector3[];
  private fresh = true;
  private readonly tint = new T.Color(1, 1, 1);
  private readonly band = new T.Color(1, 1, 1);
  constructor(
    private readonly length = 1,
    private readonly ease = 0,
    private readonly cols = 80,
    private readonly rows = 24,
    private readonly seed = 0,
  ) {
    const n = (cols + 1) * (rows + 1);
    const g = new T.BufferGeometry();
    this.place = new T.BufferAttribute(new Float32Array(n * 3), 3);
    this.normal = new T.BufferAttribute(new Float32Array(n * 3), 3);
    this.shade = new T.BufferAttribute(new Float32Array(n * 3), 3);
    for (const a of [this.place, this.normal, this.shade])
      a.setUsage(T.DynamicDrawUsage);
    const uv = new Float32Array(n * 2);
    const index: number[] = [];
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= cols; c++) {
        const i = r * (cols + 1) + c;
        uv[2 * i] = (c / cols) * 12;
        uv[2 * i + 1] = (r / rows) * 8;
        if (r < rows && c < cols)
          index.push(i, i + cols + 1, i + 1, i + 1, i + cols + 1, i + cols + 2);
      }
    g.setAttribute("position", this.place);
    g.setAttribute("normal", this.normal);
    g.setAttribute("color", this.shade);
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    g.setIndex(index);
    g.boundingSphere = new T.Sphere(new V(0, 1, 0), 3);
    this.mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.92,
        map: linenWeave,
        side: T.DoubleSide,
      }),
    );
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.trail = Array.from({ length: rows + 1 }, () => new V());
  }
  dye(color: number, band = color) {
    this.tint.setHex(color);
    this.band.setHex(band);
  }
  // A cut or a seek starts the cloth at rest instead of swinging into place.
  settle() {
    this.fresh = true;
  }
  update({ waist, legs }: Limbs, dt: number, time: number) {
    const { rows, cols, length, ease } = this;
    const [left, right] = this.paths;
    const middle = new V(),
      along = new V(),
      front = new V(),
      side = new V(),
      point = new V(),
      out = new V();
    const wide = new V().subVectors(legs[1][0], legs[0][0]).normalize();
    const pos = this.place.array as Float32Array,
      shade = this.shade.array as Float32Array;
    const spot = (leg: T.Vector3[], f: number, target: T.Vector3) => {
      const d = f * 1.86;
      if (d < 0.22) return target.lerpVectors(waist, leg[0], d / 0.22);
      if (d < 1.1) return target.lerpVectors(leg[0], leg[1], (d - 0.22) / 0.88);
      return target.lerpVectors(leg[1], leg[2], (d - 1.1) / 0.87);
    };
    // Cloth bridges the angle of the knee.
    const rounded = (leg: T.Vector3[], f: number, target: T.Vector3) => {
      const e = Math.min(0.17, f, Math.max(0, 1 - f));
      spot(leg, clamp(f, 0, 1), target).multiplyScalar(2);
      target.add(spot(leg, clamp(f - e, 0, 1), out));
      return target
        .add(spot(leg, clamp(f + e, 0, 1), out))
        .multiplyScalar(0.25);
    };
    const feet = new V().addVectors(legs[0][2], legs[1][2]).multiplyScalar(0.5);
    const hang = 0.85 * smoothstep(waist.y - feet.y, 1.25, 1.65);
    const above = new V(),
      below = new V();
    const mid = (f: number, target: T.Vector3) => {
      const g = clamp(f, 0, 1);
      spot(legs[0], g, target);
      spot(legs[1], g, out);
      target.add(out).multiplyScalar(0.5);
      // Upright, the cloth hangs from the waist and the knees push into it.
      target.x = lerp(target.x, lerp(waist.x, feet.x, g), hang);
      target.z = lerp(target.z, lerp(waist.z, feet.z, g), hang);
      return target;
    };
    for (let r = 0; r <= rows; r++) {
      const f = (r / rows) * length;
      rounded(legs[0], f, left);
      rounded(legs[1], f, right);
      mid(f, middle);
      // Round the bend at the knee and the hip.
      mid(f - 0.16, above);
      mid(f + 0.16, below);
      along.subVectors(below, above).normalize();
      if (f > 0.02 && f < 0.98)
        middle.addScaledVector(
          point.addVectors(above, below).multiplyScalar(0.5).sub(middle),
          0.35 * smoothstep(f, 0, 0.2),
        );
      side.copy(wide).addScaledVector(along, -wide.dot(along)).normalize();
      front.crossVectors(along, side).normalize();
      const swing = this.trail[r];
      const follow = this.fresh ? 1 : 1 - Math.exp(-dt * lerp(30, 9, f));
      left.sub(middle);
      right.sub(middle);
      swing.lerp(
        point.set(left.dot(front), right.dot(front), middle.z),
        follow,
      );
      const x1 = left.dot(side),
        x2 = right.dot(side);
      // Below a raised knee the cloth falls straight instead of folding back.
      const fall = hang * smoothstep(f, 0.5, 0.62) * (1 - 0.45 * f);
      const drape = (leg: T.Vector3[], z: number) =>
        Math.min(z, lerp(z, 0.9 * (leg[1].z - middle.z), fall));
      const z1 = drape(legs[0], lerp(left.dot(front), swing.x, 0.55)),
        z2 = drape(legs[1], lerp(right.dot(front), swing.y, 0.55));
      const stride = (z1 - z2) / 2;
      const lag = clamp((swing.z - middle.z) * 0.8, -0.16, 0.16) * f;
      const drop = smoothstep(f, 0, 1);
      // An outer robe starts close to the waist, beneath the band.
      const loose = ease * lerp(0.25, 1, smoothstep(f, 0, 0.16));
      const rx = lerp(0.36, 0.475, drop) + loose,
        rz = lerp(0.282, 0.4, drop) + loose;
      const leg = lerp(0.17, 0.155, drop) + loose;
      const amp = (0.009 + 0.05 * drop) * smoothstep(f, 0, 0.12);
      const breeze = 0.012 * drop * Math.sin(time * 1.3 + this.seed);
      for (let c = 0; c <= cols; c++) {
        const a = (c / cols) * Math.PI * 2;
        const nx = Math.sin(a),
          nz = Math.cos(a);
        // Support distances of the two shins and of the hanging ellipse.
        const e = Math.hypot(rx * nx, rz * nz);
        const s0 = e;
        const s1 = x1 * nx + z1 * nz + leg;
        const s2 = x2 * nx + z2 * nz + leg;
        const k = 16,
          top = Math.max(s0, s1, s2);
        const w0 = Math.exp((s0 - top) * k),
          w1 = Math.exp((s1 - top) * k),
          w2 = Math.exp((s2 - top) * k);
        const w = w0 + w1 + w2;
        let x =
          (w0 * ((rx * rx * nx) / e) +
            w1 * (x1 + leg * nx) +
            w2 * (x2 + leg * nx)) /
          w;
        let z =
          (w0 * ((rz * rz * nz) / e) +
            w1 * (z1 + leg * nz) +
            w2 * (z2 + leg * nz)) /
          w;
        const taut =
          1 - 0.75 * ((w1 + w2) / w) * smoothstep(Math.abs(stride), 0.05, 0.4);
        const wander = 0.5 * Math.sin(a * 2 + this.seed) + 0.7 * f;
        const fold =
          0.62 * Math.cos(11 * a + wander + this.seed) +
          0.38 * Math.cos(18 * a - 1.4 * wander + 2 * this.seed) +
          0.2 * Math.cos(29 * a + 3 * f);
        const bulge = amp * taut * fold;
        x += nx * bulge;
        z += nz * bulge + lag + breeze;
        point.copy(middle).addScaledVector(side, x).addScaledVector(front, z);
        const i = 3 * (r * (cols + 1) + c);
        pos[i] = point.x;
        pos[i + 1] = Math.max(
          point.y + 0.008 * Math.cos(5 * a),
          0.022 + 0.018 * (1 + fold),
        );
        pos[i + 2] = point.z;
        const light =
          lerp(
            1,
            0.6 + 0.4 * smoothstep(fold, -0.95, 0.55),
            0.35 + 0.65 * drop,
          ) *
          (1 - 0.13 * smoothstep(f, 0.88, 1)) *
          lerp(0.72, 1, smoothstep(f, 0, 0.09));
        const hue = f > length - 0.05 ? this.band : this.tint;
        shade[i] = hue.r * light;
        shade[i + 1] = hue.g * light;
        shade[i + 2] = hue.b * light;
      }
    }
    this.fresh = false;
    this.normals();
    this.place.needsUpdate =
      this.normal.needsUpdate =
      this.shade.needsUpdate =
        true;
  }
  private normals() {
    const { rows, cols } = this;
    const p = this.place.array,
      n = this.normal.array as Float32Array;
    const stride = 3 * (cols + 1);
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= cols; c++) {
        const i = r * stride + 3 * c;
        const l = r * stride + 3 * (c === 0 ? cols - 1 : c - 1),
          m = r * stride + 3 * (c === cols ? 1 : c + 1);
        const u = r ? i - stride : i,
          d = r < rows ? i + stride : i;
        const ax = p[m] - p[l],
          ay = p[m + 1] - p[l + 1],
          az = p[m + 2] - p[l + 2];
        const bx = p[d] - p[u],
          by = p[d + 1] - p[u + 1],
          bz = p[d + 2] - p[u + 2];
        const x = by * az - bz * ay,
          y = bz * ax - bx * az,
          z = bx * ay - by * ax;
        const s = 1 / (Math.hypot(x, y, z) || 1);
        n[i] = x * s;
        n[i + 1] = y * s;
        n[i + 2] = z * s;
      }
  }
  // A point on the cloth. Zero turns is the back and one half the front.
  // The hem is at height zero and the waist at one.
  sample(turn: number, up: number, target: T.Vector3) {
    const row = clamp((1 - up) * this.rows, 0, this.rows - 0.0001);
    const c = (((turn % 1) + 1) % 1) * this.cols;
    const a = Math.floor(c),
      r = Math.floor(row);
    const i = 3 * (r * (this.cols + 1) + a);
    const j = i + 3 * (this.cols + 1);
    const p = this.place.array;
    const mix = (k: number) =>
      lerp(
        lerp(p[i + k], p[i + 3 + k], c - a),
        lerp(p[j + k], p[j + 3 + k], c - a),
        row - r,
      );
    return target.set(mix(0), mix(1), mix(2));
  }
}
