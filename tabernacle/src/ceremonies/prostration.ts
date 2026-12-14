import * as T from "three/webgpu";
import type { traveler } from "../movement.js";

const { lerp, smoothstep } = T.MathUtils;
const waist = 2.08;

// Local forward is -Z. Keep the feet in place as the knees lower, then
// bring the chest forward and transfer weight to the open palms.
export function prostration({ joints }: ReturnType<typeof traveler>) {
  const { torso, robe, limbs, ties } = joints;
  const cloth = robe.geometry;
  const pos = cloth.getAttribute("position");
  const standing = pos.clone();
  const rotation = new T.Quaternion();
  const angles = new T.Euler();
  let last = 0;

  function drape(
    kneel: number,
    bow: number,
    y: number,
    z: number,
    pitch: number,
  ) {
    const c = Math.cos(pitch),
      s = Math.sin(pitch);
    for (let i = 0; i < pos.count; i++) {
      const x = standing.getX(i),
        h = standing.getY(i),
        d = standing.getZ(i);
      // Spread the hem around the shins, with a raised fold across the
      // knees. The top seam follows the waistband through the whole bow.
      const top = smoothstep(h, 1.3, 2.15);
      const fold = smoothstep(h, 0.34, 1.3);
      const floor = 0.035 + (h - 0.34) * 0.18;
      const height = lerp(
        h,
        floor + fold * (0.47 - 0.16 * bow) + d * 0.09 * fold,
        kneel,
      );
      const depth = lerp(
        d,
        -0.49 + 0.02 * bow + d * (1.68 - 0.1 * fold),
        kneel,
      );
      const dy = lerp(height - y, (h - waist) * c + d * s, top);
      const dz = lerp(depth - z, -(h - waist) * s + d * c, top);
      // Store the grounded folds in the moving torso's coordinate system.
      pos.setXYZ(
        i,
        x * (1 + 0.09 * kneel * (1 - top)),
        waist + dy * c - dz * s,
        dy * s + dz * c,
      );
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  }

  return (seconds: number) => {
    const time = T.MathUtils.clamp(seconds, 0, 2.65);
    const kneel = smoothstep(time, 0, 1.28);
    const bow = smoothstep(time, 0.89, 2.65);
    const pitch = 0.32 * kneel + 1.54 * bow;
    const y = waist - 0.79 * kneel - 0.52 * bow;
    const z = -0.66 * kneel + 0.33 * bow;
    // Let the sash ends hang toward the knees and gather in the lap.
    ties.rotation.x = pitch;
    ties.scale.y = 1 - 0.6 * bow;
    torso.rotation.x = -pitch;
    torso.position.set(
      0,
      y - waist * Math.cos(pitch),
      z + waist * Math.sin(pitch),
    );
    if (last !== time) {
      drape(kneel, bow, y, z, pitch);
      last = time;
    }
    const shoulderY = y + (2.89 - waist) * Math.cos(pitch);
    for (const { side, arm, elbow, palm, foot } of limbs) {
      const ankle = 1.5 * kneel;
      foot.rotation.x = -ankle;
      // Roll onto the toe of the sandal without driving it into the sand.
      const sin = Math.sin(ankle),
        cos = Math.cos(ankle);
      foot.position.y =
        0.09 * sin + Math.hypot(0.05 * cos, 0.294 * sin) - 0.05 * cos;

      const brace = smoothstep(time, 0.9, 2.17);
      const spread = 0.122 + 0.21 * brace;
      const upper = 0.43 * kneel + 0.6 * brace;
      arm.rotation.set(pitch + upper, 0, side * spread);
      const elbowY = shoulderY - 0.62 * Math.cos(upper) * Math.cos(spread);
      const lower = Math.max(
        0.22 + 0.59 * kneel,
        Math.acos(T.MathUtils.clamp((elbowY - 0.068) / 0.57, 0, 1)),
      );
      // Angle the forearms independently of the falling torso. Flatten
      // the hands before contact and keep them beside the bowed head.
      rotation.setFromEuler(angles.set(upper, 0, side * spread)).invert();
      elbow.rotation.set(lower, 0, -side * 0.2 * brace);
      elbow.quaternion.premultiply(rotation);
      palm.rotation.set(
        lerp(lower, Math.PI / 2, brace) - lower,
        (-side * brace * Math.PI) / 2,
        0,
      );
    }
  };
}
