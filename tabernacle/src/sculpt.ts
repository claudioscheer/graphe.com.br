import * as T from "three/webgpu";

// Build-time modelling. Bodies are described as blended round cones and
// ellipsoids, each tied to a bone. Surface nets turn the field into a
// single smooth skin, so joints bend without the seams of separate parts.
export type Vec = [number, number, number];
type Part = {
  bone: number;
  blend: number;
  color: T.Color;
  carve: boolean;
  distance(x: number, y: number, z: number): number;
};
export type Paint = (
  p: T.Vector3,
  n: T.Vector3,
  color: T.Color,
  bone: number,
) => void;

export class Sculpture {
  private parts: Part[] = [];
  private ripples: ((x: number, y: number, z: number) => number)[] = [];
  constructor(readonly bones: string[]) {}
  private add(
    bone: string,
    color: number,
    blend: number,
    carve: boolean,
    distance: Part["distance"],
  ) {
    const index = this.bones.indexOf(bone);
    if (index < 0) throw Error("Unknown bone " + bone);
    this.parts.push({
      bone: index,
      blend,
      carve,
      distance,
      color: new T.Color(color),
    });
  }
  // A capsule whose radius changes from one end to the other.
  cone(
    bone: string,
    color: number,
    a: Vec,
    b: Vec,
    ra: number,
    rb = ra,
    blend = 0.05,
    squash = 1,
    carve = false,
  ) {
    const [ax, ay, az] = a;
    const dx = b[0] - ax,
      dy = b[1] - ay,
      dz = b[2] - az;
    const l2 = dx * dx + dy * dy + dz * dz || 1e-9;
    this.add(bone, color, blend, carve, (x, y, z) => {
      const px = (x - ax) / squash,
        py = y - ay,
        pz = z - az;
      const t = Math.min(
        1,
        Math.max(0, ((px * dx) / squash + py * dy + pz * dz) / l2),
      );
      const ex = px - (dx * t) / squash,
        ey = py - dy * t,
        ez = pz - dz * t;
      return (
        (Math.sqrt(ex * ex + ey * ey + ez * ez) - ra - (rb - ra) * t) *
        Math.min(1, squash)
      );
    });
  }
  // Rotations are applied around X, then Y, then Z.
  oval(
    bone: string,
    color: number,
    c: Vec,
    r: Vec,
    blend = 0.05,
    turn: Vec = [0, 0, 0],
    carve = false,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(...turn, "ZYX"))
      .transpose().elements;
    const [rx, ry, rz] = r;
    this.add(bone, color, blend, carve, (x, y, z) => {
      const dx = x - c[0],
        dy = y - c[1],
        dz = z - c[2];
      const u = m[0] * dx + m[4] * dy + m[8] * dz,
        v = m[1] * dx + m[5] * dy + m[9] * dz,
        w = m[2] * dx + m[6] * dy + m[10] * dz;
      const k = Math.sqrt((u / rx) ** 2 + (v / ry) ** 2 + (w / rz) ** 2);
      const g = Math.sqrt(
        (u / (rx * rx)) ** 2 + (v / (ry * ry)) ** 2 + (w / (rz * rz)) ** 2,
      );
      return g < 1e-9 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g;
    });
  }
  // Any other signed distance, for forms such as a foot or a clean cut.
  shape(
    bone: string,
    color: number,
    distance: Part["distance"],
    blend = 0.02,
    carve = false,
  ) {
    this.add(bone, color, blend, carve, distance);
  }
  // Small offsets of the finished surface, such as fleece or folds.
  ripple(offset: (x: number, y: number, z: number) => number) {
    this.ripples.push(offset);
  }
  private field(x: number, y: number, z: number) {
    let d = 1e3;
    for (const part of this.parts) {
      const e = part.distance(x, y, z);
      const k = part.blend;
      if (part.carve) {
        const h = Math.max(0, k - Math.abs(-e - d)) / k;
        d = Math.max(d, -e) + h * h * k * 0.25;
      } else if (e < d + k) {
        const h = Math.max(0, k - Math.abs(e - d)) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      }
    }
    if (d < 0.3) for (const f of this.ripples) d -= f(x, y, z);
    return d;
  }
  // The grid follows its own lines on each axis, so that a face or a hoof
  // can be finer than a flank within the same continuous mesh.
  mesh(
    axes: [number[], number[], number[]],
    paint?: Paint,
    softness = 0.07,
  ): T.BufferGeometry {
    const [xs, ys, zs] = axes;
    const nx = xs.length,
      ny = ys.length,
      nz = zs.length;
    const values = new Float32Array(nx * ny * nz);
    const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    // Skip blocks that lie wholly inside or outside the body.
    const block = 4;
    for (let k0 = 0; k0 < nz; k0 += block)
      for (let j0 = 0; j0 < ny; j0 += block)
        for (let i0 = 0; i0 < nx; i0 += block) {
          const i1 = Math.min(nx, i0 + block) - 1,
            j1 = Math.min(ny, j0 + block) - 1,
            k1 = Math.min(nz, k0 + block) - 1;
          const reach =
            Math.hypot(xs[i1] - xs[i0], ys[j1] - ys[j0], zs[k1] - zs[k0]) / 2;
          const middle = this.field(
            (xs[i0] + xs[i1]) / 2,
            (ys[j0] + ys[j1]) / 2,
            (zs[k0] + zs[k1]) / 2,
          );
          const far = Math.abs(middle) > reach * 1.7 + 0.12;
          for (let k = k0; k <= k1; k++)
            for (let j = j0; j <= j1; j++)
              for (let i = i0; i <= i1; i++)
                values[at(i, j, k)] = far
                  ? middle
                  : this.field(xs[i], ys[j], zs[k]);
        }
    const ids = new Int32Array(values.length).fill(-1);
    const positions: number[] = [],
      index: number[] = [];
    const edges = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const v = [0, 1, 2, 3, 4, 5, 6, 7].map(
            c => values[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))],
          );
          const inside = v.filter(d => d < 0).length;
          if (!inside || inside === 8) continue;
          let x = 0,
            y = 0,
            z = 0,
            n = 0;
          for (const [a, b] of edges) {
            if (v[a] < 0 === v[b] < 0) continue;
            const t = v[a] / (v[a] - v[b]);
            const mix = (s: number, e: number) => s + (e - s) * t;
            x += mix(xs[i + (a & 1)], xs[i + (b & 1)]);
            y += mix(ys[j + ((a >> 1) & 1)], ys[j + ((b >> 1) & 1)]);
            z += mix(zs[k + (a >> 2)], zs[k + (b >> 2)]);
            n++;
          }
          ids[at(i, j, k)] = positions.length / 3;
          positions.push(x / n, y / n, z / n);
        }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
      index.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const s = values[at(i, j, k)] < 0;
          const id = (x: number, y: number, z: number) => ids[at(x, y, z)];
          if (s !== values[at(i + 1, j, k)] < 0)
            quad(
              id(i, j - 1, k - 1),
              id(i, j, k - 1),
              id(i, j, k),
              id(i, j - 1, k),
              !s,
            );
          if (s !== values[at(i, j + 1, k)] < 0)
            quad(
              id(i - 1, j, k - 1),
              id(i - 1, j, k),
              id(i, j, k),
              id(i, j, k - 1),
              !s,
            );
          if (s !== values[at(i, j, k + 1)] < 0)
            quad(
              id(i - 1, j - 1, k),
              id(i, j - 1, k),
              id(i, j, k),
              id(i - 1, j, k),
              !s,
            );
        }
    return this.dress(positions, index, softness, paint);
  }
  private dress(
    positions: number[],
    index: number[],
    softness: number,
    paint?: Paint,
  ) {
    const n = positions.length / 3;
    const colors = new Uint8Array(n * 4),
      skinIndex = new Uint16Array(n * 4),
      skinWeight = new Uint8Array(n * 4);
    const p = new T.Vector3(),
      normal = new T.Vector3(),
      color = new T.Color(),
      weights = new Float64Array(this.bones.length);
    const e = 0.004;
    for (let i = 0; i < n; i++) {
      p.fromArray(positions, i * 3);
      // Settle on the true surface before reading its slope.
      for (let pass = 0; pass < 2; pass++) {
        const d = this.field(p.x, p.y, p.z);
        normal.set(
          this.field(p.x + e, p.y, p.z) - this.field(p.x - e, p.y, p.z),
          this.field(p.x, p.y + e, p.z) - this.field(p.x, p.y - e, p.z),
          this.field(p.x, p.y, p.z + e) - this.field(p.x, p.y, p.z - e),
        );
        const slope = normal.length() / (2 * e);
        normal.normalize();
        if (!pass)
          p.addScaledVector(
            normal,
            T.MathUtils.clamp(-d / Math.max(0.5, slope), -0.02, 0.02),
          );
      }
      p.toArray(positions, i * 3);
      weights.fill(0);
      let near = 1e3;
      const solid = this.parts.filter(part => !part.carve);
      const away = solid.map(part => part.distance(p.x, p.y, p.z));
      for (const d of away) near = Math.min(near, d);
      color.setRGB(0, 0, 0);
      let total = 0;
      solid.forEach((part, j) => {
        const w = Math.exp((near - away[j]) / softness);
        weights[part.bone] += w;
        const tint = Math.exp((near - away[j]) / (softness * 0.33));
        total += tint;
        color.r += part.color.r * tint;
        color.g += part.color.g * tint;
        color.b += part.color.b * tint;
      });
      color.multiplyScalar(1 / total);
      const order = [...weights.keys()]
        .sort((a, b) => weights[b] - weights[a])
        .slice(0, 4);
      const sum = order.reduce((s, b) => s + weights[b], 0);
      let left = 255;
      order.forEach((bone, j) => {
        const w =
          j === 3
            ? left
            : Math.min(left, Math.round((255 * weights[bone]) / sum));
        left -= w;
        skinIndex[i * 4 + j] = w ? bone : 0;
        skinWeight[i * 4 + j] = w;
      });
      if (left) skinWeight[i * 4] += left;
      // Darken creases and undersides, where little of the sky is visible.
      let open = 0;
      for (const reach of [0.03, 0.08, 0.17])
        open += T.MathUtils.clamp(
          this.field(
            p.x + normal.x * reach,
            p.y + normal.y * reach,
            p.z + normal.z * reach,
          ) / reach,
          0,
          1,
        );
      color.multiplyScalar(0.42 + 0.58 * (open / 3) ** 1.4);
      paint?.(p, normal, color, order[0]);
      // Store linear shades with a square-root curve. The loader undoes it.
      colors.set(
        [color.r, color.g, color.b, 1].map(v =>
          Math.round(255 * Math.sqrt(T.MathUtils.clamp(v, 0, 1))),
        ),
        i * 4,
      );
    }
    const g = new T.BufferGeometry();
    const place = new Uint16Array(n * 3);
    // Sixteen-bit positions keep the download small. The scale is stored.
    const box = new T.Box3().setFromArray(positions);
    const size = box.getSize(new T.Vector3());
    for (let i = 0; i < n * 3; i++) {
      const axis = "xyz"[i % 3] as "x" | "y" | "z";
      place[i] = Math.round(
        (65535 * (positions[i] - box.min[axis])) / size[axis],
      );
    }
    g.setAttribute("position", new T.BufferAttribute(place, 3));
    g.setAttribute("color", new T.BufferAttribute(colors, 4));
    g.setAttribute("skinIndex", new T.BufferAttribute(skinIndex, 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(skinWeight, 4));
    g.setIndex(new T.BufferAttribute(new Uint32Array(index), 1));
    g.userData = { min: box.min.toArray(), size: size.toArray() };
    return g;
  }
}

// Grid lines with a target spacing that changes along the axis.
export function lines(...stops: [number, number][]) {
  const out = [stops[0][0]];
  for (let i = 0; i < stops.length - 1; i++) {
    const [from, step] = stops[i],
      to = stops[i + 1][0];
    const n = Math.max(1, Math.round((to - from) / step));
    for (let j = 1; j <= n; j++) out.push(from + ((to - from) * j) / n);
  }
  return out;
}

// Smooth repeatable noise for coats, beards and weathered cloth.
export function noise(x: number, y: number, z: number) {
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - X),
    v = f(y - Y),
    w = f(z - Z);
  const h = (i: number, j: number, k: number) => {
    let n =
      Math.imul(X + i, 374761393) +
      Math.imul(Y + j, 668265263) +
      Math.imul(Z + k, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
  };
  const mix = T.MathUtils.lerp;
  return mix(
    mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v),
    mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v),
    w,
  );
}

// Rounded clumps, used for wool.
export function curls(x: number, y: number, z: number) {
  let near = 9;
  const X = Math.floor(x),
    Y = Math.floor(y),
    Z = Math.floor(z);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const a = X + i,
          b = Y + j,
          c = Z + k;
        const r = (s: number) =>
          0.5 + 0.42 * noise(a * 1.7 + s, b * 1.7 + s * 3, c * 1.7 - s);
        near = Math.min(
          near,
          Math.hypot(a + r(3.1) - x, b + r(9.7) - y, c + r(17.3) - z),
        );
      }
  return near;
}
