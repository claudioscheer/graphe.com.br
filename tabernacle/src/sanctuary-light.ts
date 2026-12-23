import * as T from "three/webgpu";
import { flicker } from "./furniture.js";
import type { Id } from "./text.js";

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
  // The seven lamps share one light. It stands clear of the branches, so
  // that they throw their shadows across the floor and the gilded wall.
  const lamp = new T.PointLight(0xffc489, 0, 17, 1.2);
  lamp.position.set(-20.3, 4.35, 1.55);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(512, 512);
  lamp.shadow.camera.near = 0.25;
  lamp.shadow.camera.far = 17;
  lamp.shadow.bias = -0.004;
  lamp.shadow.normalBias = 0.03;
  lamp.shadow.radius = 3;
  lamp.shadow.autoUpdate = false;
  const coals = new T.PointLight(0xff6a22, 0, 6, 1.8);
  coals.position.set(-26.85, 2.75, 0);
  // Faint light above the cover, and a low fill for the visitor's side.
  const mercy = new T.PointLight(0xffe7c4, 0, 13, 1.35);
  mercy.position.set(-34.4, 5.7, 0.4);
  const fill = new T.PointLight(0xffd9ae, 0, 13, 1.3);
  fill.position.set(-13.2, 5.6, -0.8);
  scene.add(lamp, coals, mercy, fill, shadows());
  const drift = incense(scene);
  const gathered = { "tent-screen": 0, "inner-veil": 0 };
  let lit = false;
  return (
    time: number,
    dt: number,
    bright: boolean,
    inside: boolean,
    traveller: T.Vector3 | undefined,
    open: boolean,
    acting: boolean,
  ) => {
    const flutter =
      1 +
      0.035 * Math.sin(time * 7.3) +
      0.025 * Math.sin(time * 12.7 + 1) +
      0.02 * Math.sin(time * 3.1);
    const near = inside || !!traveller || open;
    drift.group.visible = near;
    for (const light of [lamp, coals, mercy, fill]) light.visible = near;
    if (near) {
      drift.update(time);
      flicker(objects.lampstand, time);
      lamp.intensity = (bright ? 36 : 19.5) * flutter;
      coals.intensity =
        3.2 + 0.7 * Math.sin(time * 2.3) + 0.4 * Math.sin(time * 5.9);
      mercy.intensity = bright ? 40 : 15;
      fill.intensity = bright ? 22 : 4;
      if (!lit || acting) lamp.shadow.needsUpdate = true;
    }
    lit = near;
    for (const id of ["tent-screen", "inner-veil"] as const) {
      const fabric = objects[id];
      // Part the curtain ahead of the lens and let it fall behind.
      let goal = open && id === "tent-screen" ? 1 : 0;
      if (traveller)
        goal =
          1 -
          T.MathUtils.smoothstep(
            Math.abs(traveller.x - fabric.position.x),
            2.2,
            7.5,
          );
      gathered[id] = T.MathUtils.damp(gathered[id], goal, 7, dt || 1);
      for (const half of fabric.children)
        if (half.userData.curtainSide)
          half.scale.z = 1 - half.userData.gather * gathered[id];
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
  const group = new T.Group();
  group.visible = false;
  scene.add(group);
  const wisps = Array.from({ length: 18 }, () => {
    const wisp = new T.Sprite(
      new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
    );
    group.add(wisp);
    return wisp;
  });
  const update = (time: number) => {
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
  return { group, update };
}
