import * as T from "three/webgpu";

type Point = [number, number, number];
// The horn on one corner of the bronze altar, from its root to its tip.
export const bronzeHorn = (a: number, b: number) => ({
  points: [
    [a * 2.25, 2.86, b * 2.25],
    [a * 2.285, 3.2, b * 2.285],
    [a * 2.36, 3.5, b * 2.36],
    [a * 2.45, 3.68, b * 2.45],
  ] as Point[],
  root: 0.27,
  tip: 0.05,
});
const paths = new WeakMap<Point[], T.CatmullRomCurve3>();
const up = new T.Vector3(0, 1, 0);
// A point on the skin of a horn. Beyond one, the height rounds over the tip.
export function hornCurve(
  points: Point[],
  root: number,
  tip: number,
  height: number,
  angle: number,
  target: T.Vector3,
  { lift = 0 } = {},
) {
  let path = paths.get(points);
  if (!path)
    paths.set(
      points,
      (path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))),
    );
  const u = T.MathUtils.clamp(height, 0, 1);
  const a = (Math.max(0, height - 1) / 0.1) * (Math.PI / 2);
  const radius =
    (height > 1 ? tip * Math.cos(a) : tip + (root - tip) * (1 - u) ** 0.86) +
    lift * Math.cos(a);
  const along = path.getTangent(u);
  const q = new T.Quaternion().setFromUnitVectors(up, along);
  return target
    .set(radius * Math.cos(angle), 0, radius * Math.sin(angle))
    .applyQuaternion(q)
    .add(path.getPoint(u))
    .addScaledVector(along, (tip + lift) * Math.sin(a));
}

// One continuous horn along a curve, rounded at its tip. A single skin has no
// seam where the curve bends.
export function horn(points: Point[], root: number, tip: number, sides = 24) {
  const rows = 22,
    cap = 6;
  const place: number[] = [],
    index: number[] = [];
  const at = new T.Vector3(),
    end = new T.Vector3();
  for (let r = 0; r <= rows + cap; r++)
    for (let k = 0; k <= sides; k++) {
      const height = r > rows ? 1 + (0.1 * (r - rows)) / cap : r / rows;
      hornCurve(points, root, tip, height, (k / sides) * Math.PI * 2, at);
      place.push(at.x, at.y, at.z);
      if (r < rows + cap && k < sides) {
        const i = r * (sides + 1) + k,
          j = i + sides + 1;
        index.push(i, j, i + 1, i + 1, j, j + 1);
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
