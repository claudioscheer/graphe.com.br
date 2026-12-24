import * as T from "three/webgpu";
import type { Hand, Pose } from "../person.js";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
// Hands that carry a round vessel at a point in the space of the figure.
export function carry(pose: Pose, p: T.Vector3, r: number, weight = 1) {
  const hand = (side: number): Hand => ({
    at: v(p.x + side * r * 0.96, p.y - 0.12, p.z + 0.16),
    face: v(-side * 0.8, 0.6, 0).normalize(),
    point: v(-side * 0.28, 0.12, -1).normalize(),
    curl: 0.42,
    weight,
  });
  pose.left = hand(-1);
  pose.right = hand(1);
}
// One raised palm steadies a jug, a pan or a rope.
export const fist = (side: number, at: T.Vector3, curl = 1.15): Hand => ({
  at,
  face: v(-side, 0, -0.15).normalize(),
  point: v(-side * 0.1, 0.1, -1).normalize(),
  curl,
});
export const over = (at: T.Vector3, weight: number): Hand => ({
  at: at.clone().add(v(0, 0.095, 0.17)),
  face: v(0, -1, -0.12).normalize(),
  point: v(0, -0.22, -1).normalize(),
  curl: 0.2,
  weight,
});
// Hands clasped loosely before the sash while someone waits.
export function foldedHands(open = 0): Pose {
  return {
    left: {
      at: v(-0.15 - 0.15 * open, 2.13, -0.4 - 0.1 * open),
      face: v(0.55, 0.3 + 0.6 * open, 0.6).normalize(),
      point: v(0.75, -0.2, -0.5).normalize(),
      curl: 0.4,
    },
    right: {
      at: v(0.16 + 0.15 * open, 2.17, -0.42 - 0.1 * open),
      face: v(-0.55, 0.3 + 0.6 * open, 0.6).normalize(),
      point: v(-0.75, -0.2, -0.5).normalize(),
      curl: 0.4,
    },
  };
}
