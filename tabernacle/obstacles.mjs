import { openPack } from "./.emit/pack.js";
import { BufferAttribute, Matrix4, Quaternion, Vector3 } from "three";

// A map of everything solid in the courts, from the triangles of the baked
// models. Each small square of the plan keeps the heights that it fills.
export async function obstacles(url, skip = []) {
  const { header, attribute } = await openPack(url, BufferAttribute);
  const cell = 0.2;
  const top = 14;
  const filled = new Map();
  const v = [new Vector3(), new Vector3(), new Vector3()];
  const mark = (x, z, low, high, what) => {
    const key = Math.floor(x / cell) + "," + Math.floor(z / cell);
    const list = filled.get(key);
    if (list) list.push([low, high, what]);
    else filled.set(key, [[low, high, what]]);
  };
  const walk = (node, parent, what) => {
    const own = new Matrix4()
      .compose(
        new Vector3(...node.position),
        new Quaternion(...node.rotation),
        new Vector3(...node.scale),
      )
      .premultiply(parent);
    for (const child of node.children ?? []) walk(child, own, what);
    if (!node.attributes) return;
    const p = attribute(node.attributes.position);
    const index = node.index && attribute(node.index).array;
    const total = index ? index.length : p.count;
    for (let i = 0; i < total; i += 3) {
      v.forEach((q, k) =>
        q
          .fromBufferAttribute(p, index ? index[i + k] : i + k)
          .applyMatrix4(own),
      );
      // Sample the triangle finely enough to touch every square it covers.
      const n = Math.ceil(
        Math.max(
          v[0].distanceTo(v[1]),
          v[1].distanceTo(v[2]),
          v[2].distanceTo(v[0]),
        ) /
          (cell * 0.7),
      );
      // Skip what is overhead or underfoot.
      if (v.every(q => q.y > top) || v.every(q => q.y < 0.7)) continue;
      const seen = new Map();
      for (let a = 0; a <= n; a++)
        for (let b = 0; b <= n - a; b++) {
          const c = n - a - b;
          const at = j =>
            (v[0].getComponent(j) * a +
              v[1].getComponent(j) * b +
              v[2].getComponent(j) * c) /
            n;
          const x = at(0),
            z = at(2),
            y = at(1);
          const key = Math.floor(x / cell) * 1e5 + Math.floor(z / cell);
          const s = seen.get(key);
          if (s) {
            s[2] = Math.min(s[2], y);
            s[3] = Math.max(s[3], y);
          } else seen.set(key, [x, z, y, y]);
        }
      for (const [x, z, low, high] of seen.values())
        mark(x, z, low, high, what);
    }
  };
  for (const [name, node] of Object.entries(header.roots))
    if (!skip.includes(name)) walk(node, new Matrix4(), name);
  // What a person of this girth would touch, from the shins to the head.
  return (x, z, floor, radius = 0.36) => {
    const reach = Math.ceil(radius / cell);
    for (let i = -reach; i <= reach; i++)
      for (let j = -reach; j <= reach; j++) {
        if (Math.hypot(i, j) * cell > radius) continue;
        const list = filled.get(
          Math.floor(x / cell + i) + "," + Math.floor(z / cell + j),
        );
        const hit = list?.find(
          ([low, high]) => high > floor + 0.75 && low < floor + 3.6,
        );
        if (hit) return hit[2];
      }
  };
}
