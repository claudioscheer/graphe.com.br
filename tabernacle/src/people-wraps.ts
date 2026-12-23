import * as T from "three/webgpu";
import { Sculpture, lines, noise } from "./sculpt.js";
import { person } from "./rig.js";

const { smoothstep } = T.MathUtils;
const bones = person.map(([name]) => name);
const linen = 0xffffff;

// Head coverings. Scripture names them without describing their shape.
export function turban(high: boolean) {
  const s = new Sculpture(bones);
  const top = high ? 3.68 : 3.67;
  s.oval(
    "head",
    linen,
    [0, top, 0.03],
    [0.222, high ? 0.185 : 0.14, 0.262],
    0.06,
  );
  s.oval(
    "head",
    linen,
    [0, 3.63, 0.025],
    [0.236, 0.075, 0.278],
    0.05,
    [0.1, 0, 0],
  );
  s.oval(
    "head",
    linen,
    [0, 3.5, 0.03],
    [0.176, 0.13, 0.215],
    0.01,
    [0, 0, 0],
    true,
  );
  s.ripple((x, y, z) => {
    const a = Math.atan2(x, -z);
    // Successive turns of a long cloth rise toward alternate sides.
    const turn = y + 0.045 * Math.sin(a * (high ? 1 : 2) + (high ? 0.6 : 0));
    const crown = 1 - smoothstep(y, 3.8, 3.9);
    const fold = Math.abs(Math.sin(turn * (high ? 40 : 48)));
    return (
      crown * (0.017 * fold ** 0.7 - 0.008) +
      0.004 * noise(x * 20, y * 40, z * 20)
    );
  });
  return s.mesh(
    [
      lines([-0.31, 0.017], [0.31, 1]),
      lines([3.4, 0.011], [3.96, 1]),
      lines([-0.32, 0.017], [0.36, 1]),
    ],
    undefined,
    0.03,
  );
}
// A cloth over the head and shoulders, held by a cord.
export function headcloth() {
  const s = new Sculpture(bones);
  s.oval("head", linen, [0, 3.6, 0.03], [0.215, 0.19, 0.255], 0.06);
  s.oval("head", linen, [0, 3.42, 0.09], [0.21, 0.24, 0.2], 0.08);
  s.cone("head", linen, [-0.12, 3.3, 0.12], [0.12, 3.3, 0.12], 0.13, 0.13, 0.1);
  s.oval("chest", linen, [0, 3.03, 0.16], [0.3, 0.16, 0.12], 0.16);
  s.oval(
    "head",
    linen,
    [0, 3.45, -0.17],
    [0.148, 0.165, 0.2],
    0.035,
    [0, 0, 0],
    true,
  );
  s.oval(
    "head",
    linen,
    [0, 3.16, -0.2],
    [0.2, 0.26, 0.26],
    0.03,
    [0, 0, 0],
    true,
  );
  s.ripple((x, y, z) => {
    const a = Math.atan2(x, z);
    const low = 1 - smoothstep(y, 3.35, 3.68);
    return (
      low * 0.016 * Math.sin(a * 13 + 1.4 * noise(x * 4, y * 3, z * 4)) +
      0.004 * noise(x * 16, y * 16, z * 16)
    );
  });
  for (let i = 0; i < 20; i++) {
    const p = (k: number): [number, number, number] => {
      const a = (k * Math.PI) / 10;
      return [
        0.219 * Math.sin(a),
        3.645 - 0.02 * Math.cos(a),
        0.03 - 0.259 * Math.cos(a),
      ];
    };
    s.cone("head", 0x3a2417, p(i), p(i + 1), 0.018, 0.018, 0.004);
  }
  return s.mesh(
    [
      lines([-0.38, 0.018], [0.38, 1]),
      lines([2.82, 0.018], [3.85, 1]),
      lines([-0.3, 0.018], [0.36, 1]),
    ],
    undefined,
    0.03,
  );
}
