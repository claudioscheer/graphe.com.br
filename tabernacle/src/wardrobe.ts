import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Role } from "./access.js";

// Clothing colors and tailoring are illustrative. The ornaments and the
// change to plain linen follow Exodus 28 and Leviticus 16:4.
export function wardrobe(torso: T.Group, tunic: T.Mesh, robe: T.Mesh) {
  const gold = 0xffce68,
    blue = 0x244887,
    red = 0xb03b3f;
  const pieces: T.BufferGeometry[] = [];
  function part(
    g: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    const shape = g.index ? g.toNonIndexed() : g;
    shape.translate(x, y, z);
    const shade = new T.Color(color);
    const colors = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) shade.toArray(colors, i);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(shape);
  }
  function gem(color: number, x: number, y: number, z: number, r: number) {
    part(new T.SphereGeometry(r, 10, 7), color, x, y, z);
  }
  function band(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    part(new T.BoxGeometry(w, h, d), color, x, y, z);
  }
  function finish(metalness: number) {
    const item = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness,
        roughness: 0.48,
      }),
    );
    pieces.length = 0;
    item.castShadow = true;
    item.visible = false;
    torso.add(item);
    return item;
  }
  // The two panels leave the arms free to swing.
  for (const side of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const x = i * 0.049;
      const g = new T.BoxGeometry(0.051, 0.8, 0.03);
      g.rotateZ(-x * 0.33);
      part(
        g,
        [blue, 0x7b365a, red, 0xefd8ad][(i + 6) % 4],
        x,
        2.56,
        side * (0.353 - x * x * 0.46),
      );
    }
    band(gold, 0, 2.21, side * 0.37, 0.58, 0.055, 0.024);
    band(gold, side * 0.238, 2.72, -0.365, 0.024, 0.46, 0.032);
    band(blue, side * 0.25, 2.99, 0, 0.17, 0.09, 0.54);
    gem(gold, side * 0.25, 3.05, 0, 0.085);
    gem(0x25232e, side * 0.25, 3.087, 0, 0.061);
  }
  band(gold, 0, 2.61, -0.395, 0.51, 0.51, 0.042);
  band(0x4e294b, 0, 2.61, -0.421, 0.455, 0.455, 0.02);
  const jewels = [
    0xd83928, 0xffb627, 0x329c71, 0x3a99a6, 0x234994, 0xe4dbc2, 0xbd5b2d,
    0x975d59, 0x8a4a9d, 0xd9a858, 0x292639, 0x6f8c59,
  ];
  jewels.forEach((color, i) => {
    const x = ((i % 3) - 1) * 0.142,
      y = 2.78 - Math.floor(i / 3) * 0.114;
    gem(gold, x, y, -0.434, 0.054);
    gem(color, x, y, -0.46, 0.044);
  });
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    gem(
      i % 2 ? gold : red,
      0.555 * Math.sin(a),
      0.37,
      0.47 * Math.cos(a),
      0.044,
    );
  }
  band(gold, 0, 3.61, -0.285, 0.34, 0.087, 0.03);
  const ephod = finish(0.47);
  // Keep a copy of the baked colors so changing clothes never changes skin,
  // hair or the walking animation's morph target.
  function fabric(mesh: T.Mesh) {
    const colors = mesh.geometry.getAttribute("color");
    const positions = mesh.geometry.getAttribute("position");
    const original = colors.array.slice();
    return (color: number | undefined) => {
      colors.array.set(original);
      if (color !== undefined) {
        const dye = new T.Color(color);
        for (let i = 0; i < colors.count; i++) {
          if (
            mesh === robe ||
            (positions.getY(i) < 3.1 && colors.getX(i) > 0.82)
          ) {
            colors.setXYZ(i, dye.r, dye.g, dye.b);
          }
        }
      }
      colors.needsUpdate = true;
    };
  }
  const upper = fabric(tunic),
    lower = fabric(robe);
  const dyes = {
    observer: undefined,
    israelite: 0xab774d,
    levite: 0xb0aa89,
    priest: 0xfff5df,
    "high-priest": blue,
    moses: 0x894a37,
    linen: 0xfff5df,
  };
  return (outfit: Role | "linen") => {
    upper(dyes[outfit]);
    lower(dyes[outfit]);
    ephod.visible = outfit === "high-priest";
  };
}
