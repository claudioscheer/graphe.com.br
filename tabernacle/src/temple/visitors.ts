import * as T from "three/webgpu";
import { Crowd, robes, scarves, type Member, type Models } from "./crowd.js";
import { altar, ground } from "./plan.js";

// Paths of the priests at work around the court, and people at the gate.
type Path = {
  from: [number, number];
  to: [number, number];
  pace: number;
  shift: number;
};
const paths: Path[] = [
  { from: [30, -8], to: [46, -30], pace: 1.5, shift: 0 },
  { from: [6, 30], to: [28, 26], pace: 1.4, shift: 9 },
  { from: [-52, 39.5], to: [2, 39.5], pace: 1.6, shift: 4 },
  { from: [80, 14], to: [74, 46], pace: 1.5, shift: 21 },
  { from: [91, -14], to: [84, -42], pace: 1.4, shift: 13 },
  { from: [-40, -40], to: [6, -40], pace: 1.5, shift: 30 },
];
export function populate(models: Models) {
  const dress = (i: number) => ({
    robe: robes[(i * 5) % robes.length],
    head: scarves[(i * 3) % scarves.length],
    size: 0.95 + 0.09 * ((i * 7) % 5) * 0.25,
  });
  const at = (x: number, z: number, heading: number, more = {}): Member => ({
    x,
    z,
    heading,
    y: ground(x, z),
    ...more,
  });
  const priests: Member[] = [
    ...paths.map(p => at(p.from[0], p.from[1], 0)),
    at(24.6, -3, -1.3),
    at(25.4, 4, -1.7),
    at(13, 6.4, -1.5),
    at(altar.x - 7.2, 3, -1.6),
    at(altar.x + 3, 7.2, 0.2),
    at(29, 23.4, 3.6),
    at(31.6, 21.6, 0.7),
  ];
  const people: Member[] = [];
  const groups = [
    [112, 7],
    [120, -12],
    [116, 26],
    [128, 4],
    [132, 40],
    [118, -44],
    [95, 40],
    [92, -42],
    [134, -20],
  ];
  groups.forEach(([x, z], g) => {
    const n = 3 + (g % 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + g;
      people.push(
        at(
          x + 1.6 * Math.cos(a),
          z + 1.6 * Math.sin(a),
          Math.PI / 2 - a,
          dress(g * 5 + i),
        ),
      );
    }
  });
  return [
    new Crowd(models.priest, priests),
    new Crowd(
      models.man,
      people.filter((_, i) => i % 3),
    ),
    new Crowd(
      models.youth,
      people.filter((_, i) => i % 3 === 0),
    ),
  ];
}
export function stroll(crowd: Crowd, time: number) {
  const walkers = crowd.members.length === paths.length + 7 ? paths : [];
  walkers.forEach((p, i) => {
    const dx = p.to[0] - p.from[0],
      dz = p.to[1] - p.from[1];
    const length = Math.hypot(dx, dz);
    // Walk over, wait, turn round and come back.
    const leg = length / p.pace,
      rest = 5;
    const t = (time + p.shift) % (2 * (leg + rest));
    const back = t > leg + rest;
    const u = Math.min(1, (back ? t - leg - rest : t) / leg);
    const k = back ? 1 - u : u;
    const heading = Math.atan2(-dx, -dz) + (back ? Math.PI : 0);
    const turned =
      u < 1
        ? heading
        : heading +
          Math.PI *
            T.MathUtils.smoothstep(
              (back ? t - leg - rest : t) - leg,
              rest - 1.4,
              rest,
            );
    const x = p.from[0] + dx * k,
      z = p.from[1] + dz * k;
    crowd.put(i, x, z, turned, ground(x, z));
  });
  crowd.every(i => {
    const p = walkers[i];
    if (!p) return ["calm", 0];
    const leg = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]) / p.pace;
    const t = (time + p.shift) % (leg + 5);
    return t < leg ? ["walk", (t * p.pace) / 2.1] : ["calm", 0];
  });
}
