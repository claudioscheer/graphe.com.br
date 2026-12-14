import type { Outfit } from "./vestments.js";
import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Role } from "./access.js";

const gold = 0xffce68,
  blue = 0x254982,
  purple = 0x632e56,
  red = 0xae3340,
  ivory = 0xfff4dc;
const { PI, sin, cos } = Math;
type Point = [number, number, number];

// A repeating woven diamond is an illustrative embroidery pattern. Use the
// same warp for the sash, the shoulder pieces and the body of the ephod.
function embroidery(high: boolean) {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = Math.abs(x / size - 0.5),
        v = Math.abs(y / size - 0.5);
      const d = u + v;
      const trim = high ? gold : ivory;
      const c =
        v > 0.46
          ? trim
          : v > 0.395
            ? red
            : v > 0.365
              ? trim
              : d < 0.07
                ? trim
                : d < 0.17
                  ? red
                  : d < 0.21
                    ? trim
                    : d < 0.31
                      ? blue
                      : d < 0.335
                        ? trim
                        : d < 0.56
                          ? purple
                          : d < 0.59
                            ? trim
                            : blue;
      const thread =
        0.92 + 0.07 * sin((x * PI) / 2) + 0.055 * cos((y * PI) / 2 + x * PI);
      const i = (y * size + x) * 4;
      for (let k = 0; k < 3; k++)
        data[i + k] = Math.min(255, ((c >> (16 - k * 8)) & 255) * thread);
      data[i + 3] = 255;
    }
  return clothMap(data, size);
}
function clothMap(data: Uint8Array, size: number) {
  const map = new T.DataTexture(data, size, size);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Fine crossed threads and occasional darker slubs. Keep one mipmapped
// texture across the animated clothing and the close-up view.
function linen() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const thread =
        sin((x * PI) / 2 + 0.13 * cos((y * PI) / 32)) +
        cos((y * PI) / 2 + 0.16 * sin((x * PI) / 16));
      const slub =
        sin((y * PI) / 8) * cos((x * PI) / 64) +
        sin((x * PI) / 4) * sin((y * PI) / 128);
      const light = Math.min(255, 237 + 13 * thread + 5 * slub);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = light;
      data[i + 3] = 255;
    }
  return clothMap(data, size);
}
export const linenWeave = linen();

// Batch by finish so each moving figure shares the same geometry and materials.
class Pieces {
  parts: T.BufferGeometry[] = [];
  add(geo: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const shape = geo.index ? geo.toNonIndexed() : geo;
    shape.translate(x, y, z);
    const rgb = new T.Color(color);
    const colors = new Float32Array(shape.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    shape.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts.push(shape);
  }
  oval(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    this.add(new T.SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z);
  }
  patch(
    cols: number,
    rows: number,
    uRepeat: number,
    vRepeat: number,
    point: (u: number, v: number) => Point,
    color = 0xffffff,
  ) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const { position, uv } = g.attributes;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      position.setXYZ(i, ...point(u, v));
      uv.setXY(i, u * uRepeat, v * vRepeat);
    }
    g.computeVertexNormals();
    this.add(g, color);
  }
  cord(color: number, r: number, points: Point[]) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    this.add(
      new T.TubeGeometry(path, Math.max(10, points.length * 2), r, 6, false),
      color,
    );
  }
  mesh(name: string, metalness = 0, map?: T.Texture) {
    const item = new T.Mesh(
      mergeGeometries(this.parts),
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        metalness,
        roughness: metalness > 0.4 ? 0.27 : 0.82,
        map: map ?? null,
      }),
    );
    item.name = name;
    item.castShadow = item.receiveShadow = true;
    return item;
  }
}

function sash(outfit: Outfit, map?: T.Texture) {
  const parts = new Pieces();
  const plain = outfit === "linen";
  const dye = plain ? 0xf4ead4 : 0xffffff;
  parts.patch(
    96,
    6,
    15,
    1,
    (u, v) => {
      const a = 2 * PI * u,
        fold = 0.008 * cos(a * 12) + 0.01 * sin(v * PI);
      return [
        (0.469 + fold) * sin(a),
        1.985 + 0.209 * v + 0.018 * sin(2 * a),
        (0.372 + fold) * cos(a),
      ];
    },
    dye,
  );
  if (outfit !== "high-priest") {
    for (const side of [-1, 1]) {
      parts.patch(
        6,
        20,
        1,
        4,
        (u, v) => [
          0.237 + side * (0.055 + 0.075 * (1 - v)) + (u - 0.5) * 0.135,
          2.09 - (1 - v) * (0.69 + side * 0.075) + 0.028 * sin(PI * u),
          -0.36 -
            0.05 * (1 - v) -
            0.016 * sin(2 * PI * u) +
            0.04 * side +
            0.02 * sin(9 * v),
        ],
        dye,
      );
    }
    parts.oval(dye, 0.24, 2.09, -0.35, 0.125, 0.107, 0.102);
  }
  return parts.mesh("sash", 0, map ?? linenWeave);
}

function cap() {
  const parts = new Pieces();
  parts.oval(ivory, 0, 3.64, -0.008, 0.266, 0.206, 0.302);
  for (let i = 0; i < 3; i++)
    parts.add(
      new T.TorusGeometry(0.238 + i * 0.004, 0.03, 9, 36)
        .scale(1, 1.14, 1)
        .rotateX(PI / 2),
      i === 1 ? 0xe9dcbe : ivory,
      0,
      3.554 + i * 0.036,
      0,
    );
  return parts.mesh("cap", 0, linenWeave);
}

function ephod(map: T.Texture) {
  const cloth = new Pieces();
  for (const side of [-1, 1]) {
    cloth.patch(24, 18, 5, 6, (u, v) => {
      const x = (u - 0.5) * (0.76 - 0.023 * v);
      return [
        x,
        2.16 + 0.71 * v - 0.034 * Math.pow(v, 4) * cos(PI * (u - 0.5)),
        side * (0.36 - 0.66 * x * x + 0.008 * sin(10 * PI * u)),
      ];
    });
    // Flatten the arch across the shoulders so the inner edges clear
    // the pleats at the neck, then tuck the ends under the panels.
    cloth.patch(9, 32, 1, 6, (u, v) => {
      const a = (v - 0.5) * PI;
      return [
        side * (0.28 + 0.177 * (u - 0.5)),
        2.835 + 0.271 * Math.pow(cos(a), 0.65) - 0.023 * (u - 0.5),
        (0.345 - 0.066 * u) * Math.sign(a) * Math.pow(Math.abs(sin(a)), 0.75),
      ];
    });
  }
  return cloth.mesh("ephod", 0.12, map);
}

// Square folded breastpiece, one span (half a cubit) across. The color
// assignments and cut of the stones are illustrative, as are the settings.
function breastpiece() {
  const metal = new Pieces();
  const band = (color: number, w: number, h: number, d: number, z: number) =>
    metal.add(new T.BoxGeometry(w, h, d), color, 0, 2.56, z);
  band(gold, 0.5, 0.5, 0.05, -0.397);
  band(0x48223b, 0.465, 0.465, 0.018, -0.428);
  const jewels = [
    0xeb3b24, 0xffb627, 0x219968, 0xaa2643, 0x204dbb, 0x7ed9d6, 0xd57925,
    0xe3a69a, 0x974ac1, 0xbed447, 0x262541, 0x66a68d,
  ];
  jewels.forEach((color, i) => {
    const x = ((i % 3) - 1) * 0.147,
      y = 2.727 - Math.floor(i / 3) * 0.111;
    metal.oval(gold, x, y, -0.438, 0.065, 0.052, 0.024);
    metal.add(
      new T.DodecahedronGeometry(1, 0).scale(0.056, 0.044, 0.035),
      color,
      x,
      y,
      -0.452,
    );
    for (const sign of [-1, 1])
      metal.oval(gold, x + sign * 0.051, y, -0.464, 0.007, 0.009, 0.009);
  });
  for (const side of [-1, 1]) {
    metal.oval(gold, side * 0.285, 3.11, 0, 0.096, 0.046, 0.134);
    metal.oval(0x222237, side * 0.285, 3.141, 0, 0.074, 0.037, 0.109);
    for (const y of [2.81, 2.31, 2.21]) {
      metal.add(
        new T.TorusGeometry(0.029, 0.009, 6, 16),
        gold,
        side * (y === 2.21 ? 0.294 : 0.247),
        y,
        y === 2.21 ? -0.316 : -0.416,
      );
    }
    metal.cord(blue, 0.014, [
      [side * 0.247, 2.31, -0.425],
      [side * 0.285, 2.26, -0.39],
      [side * 0.294, 2.21, -0.316],
    ]);
    for (const strand of [-1, 1]) {
      const points: Point[] = Array.from({ length: 32 }, (_, i) => {
        const t = i / 31;
        return [
          side * (0.247 + 0.04 * t) + strand * 0.009 * sin(t * PI * 14),
          2.82 + 0.286 * t,
          -0.421 + 0.343 * t ** 3 + strand * 0.009 * cos(t * PI * 14),
        ];
      });
      metal.cord(gold, 0.008, points);
    }
  }
  return metal.mesh("breastpiece", 0.54);
}

function frontlet() {
  const plate = new Pieces();
  plate.patch(
    40,
    1,
    1,
    1,
    (u, v) => {
      const a = (0.5 - u) * 1.72;
      return [0.306 * sin(a), 3.554 + v * 0.113, -0.337 * cos(a)];
    },
    gold,
  );
  let map: T.CanvasTexture | undefined;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (ctx?.fillText) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 768, 160);
      ctx.fillStyle = "#593216";
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.font = "bold 118px serif";
      ctx.fillText("קדש ליהוה", 384, 112);
      ctx.strokeStyle = "#af772e";
      ctx.lineWidth = 6;
      ctx.strokeRect(9, 9, 750, 142);
      map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
    }
  }
  return plate.mesh("plate", 0.61, map);
}
function edging() {
  const edge = new Pieces();
  edge.add(
    new T.TorusGeometry(0.283, 0.019, 8, 56, 2 * PI - 1.65)
      .rotateZ(-PI / 2 + 0.825)
      .scale(1, 1.12, 1)
      .rotateX(PI / 2),
    blue,
    0,
    3.61,
    0,
  );
  edge.add(
    new T.TorusGeometry(0.185, 0.018, 8, 40).scale(1, 0.73, 1).rotateX(PI / 2),
    0x172e63,
    0,
    3.105,
    0,
  );
  return edge.mesh("ribbon");
}

function hem() {
  const trim = new Pieces();
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      x = 0.553 * sin(a),
      z = 0.462 * cos(a);
    if (i % 2 === 0) {
      trim.oval(gold, x, 0.297, z, 0.037, 0.041, 0.037);
      trim.add(
        new T.CylinderGeometry(0.036, 0.052, 0.049, 12),
        gold,
        x,
        0.268,
        z,
      );
      trim.oval(0xe9a433, x, 0.239, z, 0.018, 0.019, 0.018);
    } else {
      const color = [red, purple, blue][(i >> 1) % 3];
      trim.oval(color, x, 0.282, z, 0.053, 0.062, 0.053);
      trim.add(
        new T.CylinderGeometry(0.016, 0.029, 0.036, 6),
        color,
        x,
        0.224,
        z,
      );
    }
    trim.oval(blue, x, 0.349, z, 0.019, 0.044, 0.019);
  }
  const mesh = trim.mesh("hem", 0.36);
  // Match the skirt's stride without stretching the bells themselves.
  const position = mesh.geometry.attributes.position;
  const stride = position.clone();
  for (let i = 0; i < position.count; i++) {
    const angle = Math.atan2(
      position.getX(i) / 0.553,
      position.getZ(i) / 0.462,
    );
    stride.setZ(
      i,
      position.getZ(i) +
        0.75 * 0.462 * cos((Math.round((angle * 16) / PI) * PI) / 16),
    );
  }
  mesh.geometry.morphAttributes.position = [stride];
  mesh.updateMorphTargets();
  return mesh;
}

const templates = new Map<Outfit, T.Group>();
function garments(outfit: Outfit) {
  let model = templates.get(outfit);
  if (!model) {
    model = new T.Group();
    model.name = outfit;
    const map =
      outfit === "linen" ? undefined : embroidery(outfit === "high-priest");
    model.add(sash(outfit, map));
    if (outfit === "priest") model.add(cap());
    if (outfit === "high-priest")
      model.add(ephod(map!), breastpiece(), frontlet(), edging(), hem());
    templates.set(outfit, model);
  }
  return model.clone();
}

export function wardrobe(
  torso: T.Group,
  tunic: T.Mesh,
  robe: T.Mesh,
  belt: T.Group,
  ties: T.Group,
  wrap: T.Group,
) {
  // Keep a copy of the baked colors so changing clothes never changes skin,
  // hair or the walking animation's morph target.
  function fabric(mesh: T.Mesh) {
    const colors = mesh.geometry.getAttribute("color");

    const original = colors.array.slice();
    return (color: number | undefined) => {
      colors.array.set(original);
      if (color !== undefined) {
        const dye = new T.Color(color);
        for (let i = 0; i < colors.count; i++) {
          if (mesh === robe || colors.getX(i) > 0.82) {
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
    tunic: 0xfff5df,
  };
  const outfits = new Map<Outfit, T.Group>();
  let current: Role | "linen" | "tunic" = "observer";
  return (outfit: Role | "linen" | "tunic") => {
    if (outfit === current) return;
    current = outfit;
    upper(dyes[outfit]);
    lower(dyes[outfit]);
    const sacred =
      outfit === "high-priest" || outfit === "priest" || outfit === "linen";
    belt.visible = ties.visible = !sacred && outfit !== "tunic";
    wrap.visible = outfit !== "priest" && outfit !== "tunic";
    for (const group of outfits.values()) group.visible = false;
    if (!sacred) return;
    let model = outfits.get(outfit);
    if (!model) {
      model = garments(outfit);
      const trim = model.getObjectByName("hem") as T.Mesh | undefined;
      if (trim) trim.morphTargetInfluences = robe.morphTargetInfluences;
      outfits.set(outfit, model);
      torso.add(model);
    }
    model.visible = true;
  };
}
