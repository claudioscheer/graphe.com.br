import * as T from "three/webgpu";
import { altarX, woodTop } from "../altar.js";
import type { traveler } from "../movement.js";
import { portion } from "./models.js";
import type { Run } from "./run.js";

const { smoothstep, lerp } = T.MathUtils;
export function ascending({ step }: Run) {
  return (
    step.site === "altar" &&
    step.id !== "glory" &&
    (step.visual === "fire" || step.visual === "grain")
  );
}

// A single last portion is carried up to the wood. At the blessing and
// revelation the offerings are already arranged there (Lev 9:22–24).
export class Offerings {
  readonly group = new T.Group();
  private pieces = {
    meat: portion("meat"),
    fat: portion("fat"),
    grain: portion("grain"),
  };
  private pile = new T.Group();
  private hand = new T.Vector3();

  constructor() {
    for (const [i, [x, z]] of [
      [-0.7, -0.58],
      [0.04, -0.58],
      [0.72, -0.57],
      [-0.77, 0],
      [0, 0],
      [0.73, 0.52],
      [-0.68, 0.6],
      [0, 0.58],
    ].entries()) {
      const item = (
        i === 2 || i === 6 ? this.pieces.fat : this.pieces.meat
      ).clone();
      item.position.set(x, 0, z);
      item.rotation.y = i * 1.72;
      item.scale.set(
        1 + 0.15 * Math.sin(i),
        0.86 + 0.24 * Math.cos(i * 4),
        1 + 0.15 * Math.sin(i * 3),
      );
      this.pile.add(item);
    }
    this.group.add(this.pile, ...Object.values(this.pieces));
  }

  place(root: T.Group) {
    root.worldToLocal(this.group.position.set(altarX, woodTop, 0));
    this.group.rotation.y = -root.rotation.y;
  }

  frame(run: Run, actor: ReturnType<typeof traveler>, reduced: boolean) {
    const glory = run.step.id === "glory";
    const blessing = run.lesson.id === "eighth" && run.step.id === "bless";
    const placing = ascending(run);
    this.group.visible = placing || glory || blessing;
    if (!this.group.visible) return 1;
    const grain = run.step.visual === "grain";
    const fat = run.lesson.id === "sin";
    const piece = grain
      ? this.pieces.grain
      : fat
        ? this.pieces.fat
        : this.pieces.meat;
    this.pile.visible = !fat && (!grain || run.lesson.id !== "grain");
    for (const item of Object.values(this.pieces))
      item.visible = placing && piece === item;
    const t = run.waiting ? 0 : reduced ? (glory ? 1.5 : 3.5) : run.elapsed;
    if (placing) {
      const extend = smoothstep(t, 1.48, 2.4);
      const relax = smoothstep(t, 2.55, 3.68);
      const reach = extend * (1 - relax);
      const y = 2.24 - 0.22 * reach - 0.48 * relax;
      const z = -0.76 - 1.06 * reach + 0.48 * relax;
      for (const side of [-1, 1]) {
        this.hand.set(side * ((grain ? 0.1 : 0.26) + 0.18 * relax), y, z);
        actor.reach(side, this.hand, side * 1.25, reach * 0.42);
      }
      // Release from both hands, then fall onto the near log.
      const fall = T.MathUtils.clamp((t - 2.4) / 0.44, 0, 1);
      piece.position.set(
        0,
        lerp(
          actor.body.position.y + 2.31 - 0.22 * extend - woodTop,
          0,
          fall * fall,
        ),
        lerp(
          actor.body.position.z - 0.76 - 1.06 * extend - this.group.position.z,
          1.15,
          fall,
        ),
      );
    }
    const ignition = glory ? 1 : 3.35;
    const burn = blessing ? 0 : smoothstep(t, ignition + 0.52, ignition + 3.15);
    this.group.visible = burn < 1;
    this.group.scale.y = 1 - burn;
    for (const item of Object.values(this.pieces))
      item.material.color.setScalar(1 - 0.94 * burn);
    const rise = blessing ? 0 : smoothstep(t, ignition, ignition + 0.64);
    return 0.32 + rise * (0.68 + (glory ? 0.65 : 0.18) * (1 - burn));
  }
}
