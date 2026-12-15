import type { Access } from "./access.js";
import * as T from "three/webgpu";
import { flicker } from "./furniture.js";
import type { Id } from "./text.js";

// Only gather the panels near the actual passage between the posts.
export function curtainOpening(dx: number, dz: number) {
  return 1 - T.MathUtils.smoothstep(Math.hypot(dx, dz), 1.25, 2.6);
}

// Contact shadows under the fittings soften the transition to the sand floor.
function shadows() {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 512;
  const g = c.getContext("2d")!;
  g.translate(15 * 51.2, 256);
  g.scale(51.2, 51.2);
  for (const [x, z, w, d] of [
    [-35, 0, 2.8, 1.55],
    [-27, 0, 1.12, 1.12],
    [-20, -3, 2.05, 1.15],
    [-20, 3, 0.94, 0.88],
  ]) {
    g.save();
    g.translate(x + 25, z);
    g.scale(w, d);
    const glow = g.createRadialGradient(0, 0, 0.14, 0, 0, 1);
    glow.addColorStop(0, "rgba(31,12,1,.87)");
    glow.addColorStop(0.5, "rgba(31,12,1,.68)");
    glow.addColorStop(1, "rgba(31,12,1,0)");
    g.fillStyle = glow;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  g.strokeStyle = "#29100466";
  g.lineWidth = 0.45;
  g.shadowColor = "#1e1007";
  g.shadowBlur = 38;
  g.strokeRect(-15, -5, 30, 10);
  const mat = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
  });
  const floor = new T.Mesh(
    new T.PlaneGeometry(30, 10).rotateX(-Math.PI / 2),
    mat,
  );
  floor.position.set(-25, 0.012, 0);
  return floor;
}
export function sanctuaryLighting(
  scene: T.Scene,
  objects: Record<Id, T.Group>,
) {
  const lamp = new T.PointLight(0xffb451, 42, 10);
  lamp.position.set(-19.9, 3.36, 2.78);
  const table = new T.PointLight(0xffd49c, 9, 5);
  table.position.set(-18.7, 3.5, -1.6);
  const reflection = new T.PointLight(0xffcb88, 14, 9);
  reflection.position.set(-25.6, 4.7, 1.35);
  const study = new T.PointLight(0xffe4b4, 30, 9);
  study.position.set(-33.45, 5.1, 1.65);
  scene.add(lamp, table, reflection, study, shadows());
  const drift = incense(scene);
  return (
    time: number,
    bright: boolean,
    observer: T.Vector3,
    access: Access,
    closed = false,
  ) => {
    drift(time);
    flicker(objects.lampstand, time);
    lamp.intensity = 35 + 1.65 * Math.sin(time * 4) + 0.6 * Math.cos(time * 11);
    reflection.intensity = bright ? 34 : 12;
    study.intensity = bright ? 66 : 36;
    for (const id of ["tent-screen", "inner-veil"] as const) {
      const fabric = objects[id];
      const open =
        !closed &&
        !access.denied(
          id === "tent-screen" ? "holy-place" : "most-holy-place",
        ) &&
        observer.y < 9
          ? curtainOpening(
              observer.x - fabric.position.x,
              observer.z - fabric.userData.openingZ,
            )
          : 0;
      for (const half of fabric.children) {
        if (half.userData.curtainSide)
          half.scale.z = 1 - half.userData.gather * open;
      }
    }
  };
}

// A thin plume follows the warm air above the incense. Each particle fades
// before wrapping back to the resin. The study copies remain unobstructed.
function incense(scene: T.Scene) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const radial = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  radial.addColorStop(0, "#fff3d8");
  radial.addColorStop(0.48, "#fff3d858");
  radial.addColorStop(1, "#fff3d800");
  g.fillStyle = radial;
  g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(c);
  const wisps = Array.from({ length: 18 }, () => {
    const wisp = new T.Sprite(
      new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
    );
    scene.add(wisp);
    return wisp;
  });
  return (time: number) => {
    wisps.forEach((wisp, i) => {
      const u = (i / wisps.length + time * 0.22) % 1;
      const drift = 0.035 + u * 0.33;
      wisp.position.set(
        -27 + drift * Math.sin(9 * u - 1.6 * time),
        2.09 + 3 * u,
        drift * Math.cos(11 * u - 1.35 * time),
      );
      wisp.scale.set(0.12 + 0.88 * u, 0.48 + u, 1);
      wisp.material.opacity = 0.22 * (1 - u) ** 2;
    });
  };
}
