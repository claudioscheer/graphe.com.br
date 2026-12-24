import * as T from "three/webgpu";
import { Build } from "./build.js";
import { ark, floor } from "./plan.js";
import type { Surfaces } from "./surfaces.js";

const { PI, sin, cos } = Math;
const V = T.Vector3;
// Each wing measured five cubits. The outer wings touched the walls and the
// inner wings met over the ark (1 Kings 6:24–27).
const scale = 10 / 3.94;
function feather(
  root: T.Vector3,
  tip: T.Vector3,
  bend: number,
  width: number,
  lift: number,
) {
  const g = new T.PlaneGeometry(1, 1, 6, 12);
  const p = g.attributes.position;
  const middle = root.clone().lerp(tip, 0.5);
  middle.y += bend;
  const curve = new T.QuadraticBezierCurve3(root, middle, tip);
  const along = new V(),
    at = new V(),
    side = new V();
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i) + 0.5,
      a = p.getX(i) * 2;
    curve.getPoint(u, at);
    curve.getTangent(u, along);
    side.set(1, 0, 0).cross(along).normalize();
    const w =
      width *
      Math.min(1, 0.45 + 1.6 * u) *
      Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.8) / 0.2) ** 2));
    at.addScaledVector(side, (a * w) / 2);
    at.x += lift + 0.09 * (1 - a * a) + (Math.abs(a) < 0.1 ? 0.03 : 0);
    p.setXYZ(i, at.x, at.y, at.z);
  }
  g.computeVertexNormals();
  return g;
}
export function cherubim(
  p: Surfaces,
  { body, eyes }: { body: T.BufferGeometry; eyes: T.BufferGeometry[] },
) {
  const m = new Build();
  const gold = p.gold.clone();
  gold.userData = p.gold.userData;
  gold.side = T.DoubleSide;
  const chased = gold.clone();
  chased.userData = p.gold.userData;
  chased.vertexColors = true;
  for (const s of [-1, 1]) {
    const z = s * 5;
    const x = ark.x - 1.2;
    const stand = (g: T.BufferGeometry) => {
      const copy = g.clone();
      for (const name of Object.keys(copy.attributes))
        if (!["position", "normal", "color"].includes(name))
          copy.deleteAttribute(name);
      // The figures look along -Z. Turn them toward the hall in the east.
      copy.rotateY(-PI / 2).scale(scale, scale, scale);
      m.shape(chased, copy, [x, floor + 0.35, z]);
    };
    stand(body);
    eyes.forEach(stand);
    m.turned(
      gold,
      [
        [0, 0],
        [1.75, 0],
        [1.75, 0.16],
        [1.6, 0.22],
        [1.6, 0.35],
        [0, 0.36],
      ],
      [x, floor, z],
      48,
    );
    for (const w of [-1, 1]) {
      const shoulder = new V(x - 0.62, floor + 7.35, z + w * 0.55);
      const outer = s * w > 0;
      const reach = 4.66;
      // Long flight feathers fan down from an arm that reaches five cubits.
      const arm = new T.CatmullRomCurve3([
        shoulder,
        new V(x - 0.66, floor + 8.7, z + w * 1.5),
        new V(x - 0.62, floor + 9.35, z + w * 2.9),
        new V(x - 0.6, floor + 9.3, z + w * reach),
      ]);
      const bone = new T.TubeGeometry(arm, 30, 0.2, 12);
      m.shape(gold, bone);
      for (const [row, count, drop, width] of [
        [0, 19, 1, 0.36],
        [1, 17, 0.62, 0.34],
        [2, 15, 0.34, 0.3],
      ]) {
        for (let i = 0; i < count; i++) {
          const u = 0.05 + (0.95 * i) / (count - 1);
          const root = arm.getPoint(Math.min(1, u));
          const length = drop * (5.6 - 4.1 * u ** 2.6);
          // Feathers shorten toward the end, which rounds the wing. Each one
          // stays whole beside the wall or the wing of the other cherub.
          const room =
            (outer ? 9.9 - Math.abs(root.z) : Math.abs(root.z) - 0.04) -
            width / 2;
          const tilt = Math.min(
            0.1 + 0.34 * u ** 2,
            Math.asin(T.MathUtils.clamp(room / length, -0.2, 1)),
          );
          const tip = root
            .clone()
            .add(new V(0, -length * cos(tilt), w * length * sin(tilt)));
          m.shape(
            gold,
            feather(root, tip, 0.1, width, 0.06 * row - 0.02 * (i % 2)),
          );
        }
      }
      for (let i = 0; i < 14; i++) {
        const at = arm.getPoint(0.04 + (0.94 * i) / 13);
        const scaleShape = new T.SphereGeometry(1, 12, 8).scale(
          0.13,
          0.26,
          0.2,
        );
        m.shape(gold, scaleShape, [at.x + 0.17, at.y - 0.05, at.z]);
      }
    }
  }
  return m.done();
}
