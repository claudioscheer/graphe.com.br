import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const { PI } = Math;
const silver = new T.MeshStandardMaterial({
  color: 0xe9e2d2,
  metalness: 0.85,
  roughness: 0.25,
});
const brass = new T.MeshStandardMaterial({
  color: 0xe0a24c,
  metalness: 0.85,
  roughness: 0.28,
});
const wood = new T.MeshStandardMaterial({ color: 0x7a4322, roughness: 0.5 });
function piece(list: T.BufferGeometry[], material: T.Material) {
  const mesh = new T.Mesh(
    mergeGeometries(list.map(g => (g.index ? g.toNonIndexed() : g))),
    material,
  );
  mesh.name = "metal";
  mesh.castShadow = true;
  return mesh;
}
// Straight silver trumpets (Numbers 10:2), with the mouth at the origin and
// the bell along -Z.
export function trumpet() {
  const tube = new T.LatheGeometry(
    [
      [0.036, 0],
      [0.02, 0.05],
      [0.024, 0.2],
      [0.03, 1.15],
      [0.06, 1.42],
      [0.15, 1.62],
      [0.16, 1.63],
      [0.14, 1.6],
      [0.03, 1.4],
    ].map(([r, y]) => new T.Vector2(r, y)),
    18,
  ).rotateX(-PI / 2);
  const rings = [0.45, 1.1].map(z =>
    new T.TorusGeometry(0.036, 0.012, 6, 14).translate(0, 0, -z),
  );
  const group = new T.Group();
  group.add(piece([tube, ...rings], silver));
  return group;
}
// A lyre with two bent arms, as on seals and ivories of the period.
export function lyre() {
  const line = (r: number, ...points: number[][]) =>
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))),
      14,
      r,
      7,
    );
  const box = new T.BoxGeometry(0.52, 0.34, 0.11, 6, 4, 1);
  const frame = [
    box,
    line(0.028, [-0.22, 0.14, 0], [-0.3, 0.46, 0], [-0.24, 0.8, 0]),
    line(0.028, [0.22, 0.14, 0], [0.31, 0.42, 0], [0.27, 0.7, 0]),
    line(0.03, [-0.33, 0.83, 0], [0, 0.76, 0], [0.36, 0.68, 0]),
  ];
  const strings = Array.from({ length: 8 }, (_, i) => {
    const x = -0.17 + i * 0.048;
    return line(
      0.004,
      [x * 0.8, -0.1, -0.065],
      [x * 1.12, 0.77 - (x + 0.17) * 0.24, -0.03],
    );
  });
  const group = new T.Group();
  group.add(piece(frame, wood), piece(strings, brass));
  return group;
}
export function cymbal() {
  const group = new T.Group();
  for (let i = 0; i < 2; i++)
    group.add(
      piece(
        [
          new T.LatheGeometry(
            [
              [0, 0.07],
              [0.07, 0.06],
              [0.1, 0.015],
              [0.24, 0],
              [0.24, -0.01],
              [0.09, 0],
              [0, 0.05],
            ].map(([r, y]) => new T.Vector2(r, y)),
            28,
          ),
        ],
        brass,
      ),
    );
  return group;
}
