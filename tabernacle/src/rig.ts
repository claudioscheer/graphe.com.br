// Bone layouts shared by the build-time sculptor and the running scene.
// Positions are in cubits relative to the parent. Forward is -Z.
export type Joint = [
  name: string,
  parent: string,
  x: number,
  y: number,
  z: number,
];

export const splay = 0.7;
export const upperArm = 0.64;
export const foreArm = 0.58;
export const thigh = 0.88;
export const shin = 0.87;
export const hipHeight = 1.98;
export const shoulder = [0.448, 2.925, 0.015] as const;
// The ball of the foot, seen from the ankle.
export const ball = [-0.115, -0.265] as const;
export const person: Joint[] = [
  ["hips", "", 0, hipHeight, 0],
  ["chest", "hips", 0, 0.32, 0],
  ["head", "chest", 0, 0.84, 0.02],
];
for (const side of [-1, 1]) {
  const s = side < 0 ? "L" : "R";
  person.push(
    ["arm" + s, "chest", side * shoulder[0], shoulder[1] - 2.3, shoulder[2]],
    ["elbow" + s, "arm" + s, 0, -upperArm, 0],
    ["palm" + s, "elbow" + s, 0, -foreArm, 0],
    ["grip" + s, "palm" + s, 0, -0.17, 0],
    ["curl" + s, "grip" + s, 0, -0.1, 0],
    ["thumb" + s, "palm" + s, -side * 0.02, -0.035, -0.05],
    ["leg" + s, "hips", side * 0.165, -0.07, 0],
    ["knee" + s, "leg" + s, 0, -thigh, 0],
    ["ankle" + s, "knee" + s, 0, -shin, 0],
    ["toe" + s, "ankle" + s, 0, ball[0], ball[1]],
  );
}
export const faces = ["aaron", "moses", "priest", "young", "elder"] as const;
export type Face = (typeof faces)[number];
