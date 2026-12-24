import * as T from "three/webgpu";
import type { Person } from "../person.js";

// Build-time tools. A dressed and posed figure becomes a plain mesh, light
// enough to stand in a crowd or to be cast as a statue.
export type Cast = {
  position: Float32Array;
  color: Float32Array;
  // Skin, robe, headdress or metal, for dyes that vary within a crowd.
  part: Uint8Array;
  index: number[];
};
export const parts = {
  skin: 0,
  robe: 1,
  head: 2,
  metal: 3,
  sash: 4,
  eye: 5,
} as const;

const skip = /^face-(eye|lid)$/;
const kind = (mesh: T.Mesh) =>
  mesh.name === "face-eye"
    ? parts.eye
    : /^(turban|cap|headcloth)$/.test(mesh.name)
      ? parts.head
      : /^(face|hands|legs)/.test(mesh.name)
        ? parts.skin
        : mesh.name === "sash"
          ? parts.sash
          : mesh.name === "metal"
            ? parts.metal
            : parts.robe;

export function meshes(root: T.Object3D, eyes = false) {
  const list: T.Mesh[] = [];
  root.traverseVisible(o => {
    if (
      (o as T.Mesh).isMesh &&
      (!skip.test(o.name) || (eyes && o.name === "face-eye"))
    )
      list.push(o as T.Mesh);
  });
  return list;
}
// Every vertex at its present place, in the space of the figure.
export function places(list: T.Mesh[], root: T.Object3D) {
  root.updateMatrixWorld(true);
  const back = new T.Matrix4().copy(root.matrixWorld).invert();
  const total = list.reduce(
    (s, m) => s + m.geometry.attributes.position.count,
    0,
  );
  const out = new Float32Array(total * 3);
  const p = new T.Vector3();
  let k = 0;
  for (const mesh of list) {
    const skinned = mesh as T.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton.update();
    const at = mesh.geometry.attributes.position;
    for (let i = 0; i < at.count; i++, k += 3) {
      p.fromBufferAttribute(at, i);
      if (skinned.isSkinnedMesh) skinned.applyBoneTransform(i, p);
      p.applyMatrix4(mesh.matrixWorld).applyMatrix4(back).toArray(out, k);
    }
  }
  return out;
}
export function cast(list: T.Mesh[], root: T.Object3D): Cast {
  const position = places(list, root);
  const n = position.length / 3;
  const color = new Float32Array(n * 3),
    part = new Uint8Array(n);
  const index: number[] = [];
  let k = 0;
  for (const mesh of list) {
    const g = mesh.geometry;
    const count = g.attributes.position.count;
    const tint = g.attributes.color;
    const mat = mesh.material as T.MeshStandardMaterial;
    for (let i = 0; i < count; i++) {
      const c = mat.color;
      color[3 * (k + i)] = c.r * (tint && mat.vertexColors ? tint.getX(i) : 1);
      color[3 * (k + i) + 1] =
        c.g * (tint && mat.vertexColors ? tint.getY(i) : 1);
      color[3 * (k + i) + 2] =
        c.b * (tint && mat.vertexColors ? tint.getZ(i) : 1);
      part[k + i] = kind(mesh);
    }
    const order = g.index;
    for (let i = 0; i < (order ? order.count : count); i++)
      index.push(k + (order ? order.getX(i) : i));
    k += count;
  }
  return { position, color, part, index };
}

// Merge neighbouring vertices of one part. The grouping of the first pose
// serves every other pose of the same figure.
export function thin(
  source: Cast,
  cell: (x: number, y: number, z: number, part: number) => number,
  keep: (x: number, y: number, z: number, part: number) => boolean = () => true,
  // The same figure in other poses. A sleeve that rests on the robe here may
  // leave it there, so vertices only merge when they stay together.
  others: Float32Array[] = [],
) {
  const { position: p, part } = source;
  const groups = new Map<string, number>();
  const group = new Int32Array(part.length).fill(-1);
  for (let i = 0; i < part.length; i++) {
    const x = p[3 * i],
      y = p[3 * i + 1],
      z = p[3 * i + 2];
    if (!keep(x, y, z, part[i])) continue;
    const s = cell(x, y, z, part[i]);
    const key = [
      part[i],
      s,
      Math.floor(x / s + 0.5),
      Math.floor(y / s),
      Math.floor(z / s + 0.5),
      ...others.map(o =>
        [0, 1, 2].map(j => Math.floor(o[3 * i + j] / (5 * s))).join(),
      ),
    ].join();
    let g = groups.get(key);
    if (g === undefined) groups.set(key, (g = groups.size));
    group[i] = g;
  }
  const n = groups.size;
  const average = (values: Float32Array) => {
    const out = new Float32Array(n * 3),
      count = new Uint32Array(n);
    for (let i = 0; i < group.length; i++) {
      const g = group[i];
      if (g < 0) continue;
      count[g]++;
      for (let j = 0; j < 3; j++) out[3 * g + j] += values[3 * i + j];
    }
    for (let g = 0; g < n; g++)
      for (let j = 0; j < 3; j++) out[3 * g + j] /= count[g];
    return out;
  };
  const kinds = new Uint8Array(n);
  group.forEach((g, i) => {
    if (g >= 0) kinds[g] = part[i];
  });
  const seen = new Set<string>();
  const index: number[] = [];
  for (let i = 0; i < source.index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => group[source.index[i + j]]);
    if (a < 0 || b < 0 || c < 0 || a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((q, r) => q - r).join();
    if (seen.has(key)) continue;
    seen.add(key);
    index.push(a, b, c);
  }
  return {
    average,
    cast: {
      position: average(p),
      color: average(source.color),
      part: kinds,
      index,
    } as Cast,
  };
}
// With a tone, the darker parts of the figure also darken the metal, so that
// the features of a face can still be read.
export function solid({ position, index, color, part }: Cast, tone = false) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  if (tone) {
    const shade = new Float32Array(position.length);
    part.forEach((kind, i) => {
      const light = color[3 * i] + color[3 * i + 1] + color[3 * i + 2];
      const k = Math.min(1, light / (kind === parts.skin ? 0.62 : 2));
      shade.fill(0.3 + 0.7 * k ** 0.8, 3 * i, 3 * i + 3);
    });
    g.setAttribute("color", new T.BufferAttribute(shade, 3));
  }
  return g;
}
export type Figure = Person;
