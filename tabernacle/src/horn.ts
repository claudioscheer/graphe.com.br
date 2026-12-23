import * as T from "three/webgpu";

// One continuous horn along a curve, rounded at its tip. A single skin has no
// seam where the curve bends.
export function horn(
  points: [number, number, number][],
  root: number,
  tip: number,
  sides = 24,
) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const rows = 22,
    cap = 6;
  const place: number[] = [],
    index: number[] = [];
  const q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    at = new T.Vector3(),
    end = path.getTangent(1);
  for (let r = 0; r <= rows + cap; r++) {
    const u = Math.min(1, r / rows);
    const a = (Math.max(0, r - rows) / cap) * (Math.PI / 2);
    const radius =
      r > rows ? tip * Math.cos(a) : tip + (root - tip) * (1 - u) ** 0.86;
    q.setFromUnitVectors(up, path.getTangent(u));
    const c = path.getPoint(u).addScaledVector(end, tip * Math.sin(a));
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2;
      at.set(radius * Math.cos(t), 0, radius * Math.sin(t))
        .applyQuaternion(q)
        .add(c);
      place.push(at.x, at.y, at.z);
      if (r < rows + cap && k < sides) {
        const i = r * (sides + 1) + k,
          j = i + sides + 1;
        index.push(i, j, i + 1, i + 1, j, j + 1);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      Array.from({ length: (place.length / 3) * 2 }, (_, i) =>
        i % 2
          ? Math.floor((i >> 1) / (sides + 1)) / rows
          : ((i >> 1) % (sides + 1)) / sides,
      ),
      2,
    ),
  );
  g.setIndex(index);
  g.computeVertexNormals();
  // Join the normals across the seam of the ring.
  const n = g.attributes.normal;
  for (let r = 0; r <= rows + cap; r++) {
    const i = r * (sides + 1),
      j = i + sides;
    at.fromBufferAttribute(n, i);
    end.fromBufferAttribute(n, j).add(at).normalize();
    n.setXYZ(i, end.x, end.y, end.z);
    n.setXYZ(j, end.x, end.y, end.z);
  }
  return g;
}
