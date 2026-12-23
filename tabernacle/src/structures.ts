import { altarX, ramp, rampHeight } from "./altar.js";
import { sanctuaryFinishes } from "./textiles.js";
import * as T from "three/webgpu";
import { horn } from "./horn.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
type Finish = T.MeshStandardMaterial;
const { PI, sin, cos } = Math;
const vector = (p: Point) => new T.Vector3(...p);

// Bake static parts into one draw per finish per independently inspectable object.
export class Model {
  private batches = new Map<Finish, T.BufferGeometry[]>();

  add(m: Finish, g: T.BufferGeometry, center: Point, rotation?: T.Quaternion) {
    if (rotation) g.applyQuaternion(rotation);
    g.translate(...center);
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    if (!this.batches.has(m)) this.batches.set(m, []);
    this.batches.get(m)!.push(g);
  }

  box(m: Finish, c: Point, sizes: Point) {
    this.add(m, new T.BoxGeometry(...sizes), c);
  }

  rod(m: Finish, a: Point, b: Point, r: number, rTop = r, sides = 10) {
    const axis = vector(b).sub(vector(a));
    const q = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      axis.clone().normalize(),
    );
    this.add(
      m,
      new T.CylinderGeometry(rTop, r, axis.length(), sides),
      vector(a).lerp(vector(b), 0.5).toArray(),
      q,
    );
  }

  sheet(
    m: Finish,
    cols: number,
    rows: number,
    repeats: [number, number],
    position: (u: number, v: number) => Point,
  ) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      p.setXYZ(i, ...position(u, v));
      uv.setXY(i, u * repeats[0], v * repeats[1]);
    }
    g.computeVertexNormals();
    this.add(m, g, [0, 0, 0]);
  }

  finish(x: number) {
    const group = new T.Group();
    group.position.x = x;
    for (const [material, parts] of this.batches) {
      const geometry = mergeGeometries(parts);
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

function texture(kind: "linen" | "screen" | "hide" | "bronze" | "earth") {
  const canvas = document.createElement("canvas");
  const n = (canvas.width = canvas.height = 512);
  const c = canvas.getContext("2d")!;
  const cloth = kind === "linen" || kind === "screen";
  function rect(color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  rect(
    {
      linen: "#f1e4c9",
      screen: "#224379",
      hide: "#977151",
      bronze: "#e4a269",
      earth: "#b68b59",
    }[kind],
    0,
    0,
    n,
    n,
  );

  // Reversible woven design. The motif is illustrative, only the yarn colors
  // and technique are specified for the entrance screens.
  if (kind === "screen") {
    const linen = "#ffe5b1",
      red = "#bb3630",
      purple = "#642451",
      blue = "#223c78";
    function diamond(x: number, y: number, r: number, color: string) {
      c.save();
      c.translate(x, y);
      c.rotate(PI / 4);
      rect(
        color,
        -r / Math.SQRT2,
        -r / Math.SQRT2,
        r * Math.SQRT2,
        r * Math.SQRT2,
      );
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      rect(i % 2 ? purple : blue, x, 0, 128, 512);
      for (const dx of [0, 120]) rect(red, x + dx, 0, 8, 512);
      for (const dx of [10, 116]) rect(linen, x + dx, 0, 2, 512);
      for (let y = 96; y < 446; y += 64) {
        for (const dx of [22, 106]) diamond(x + dx, y, 6, linen);
        diamond(x + 64, y, 29, linen);
        diamond(x + 64, y, 25, i % 2 ? blue : red);
        diamond(x + 64, y, 12, linen);
        diamond(x + 64, y, 8, purple);
      }
    }
    for (const y of [0, 448]) {
      rect(red, 0, y, n, 64);
      for (const t of [4, 8, 54, 58]) rect(linen, 0, y + t, n, 2);
      for (let x = 16; x < n; x += 32) {
        diamond(x, y + 32, 17, linen);
        diamond(x, y + 32, 13, blue);
        diamond(x, y + 32, 6, linen);
      }
    }
  }
  if (kind === "linen") {
    for (const y of [3, 9, 499, 505]) rect("#c1a97b", 0, y, n, 2);
    for (let y = 0; y < n; y += 6) rect("#cab996", 1, y, 2, 4);
  }
  if (kind === "hide") {
    // Overlapping pieces with dark seams, folded edges and staggered stitches.
    for (let row = 0; row < 2; row++) {
      const y = 256 * row;
      for (let col = -1; col < 2; col++) {
        const x = 256 * col + 128 * row;
        const grad = c.createLinearGradient(x, y, x + 48, y + 256);
        grad.addColorStop(0, "#50372a");
        grad.addColorStop(0.1, "#956d4e");
        grad.addColorStop(0.7, col % 2 ? "#ab8361" : "#936e51");
        grad.addColorStop(1, "#755239");
        c.fillStyle = grad;
        c.fillRect(x, y, 256, 256);
        rect("#503828", x, y, 3, 256);
        rect("#523622", x, y, 256, 3);
        for (let j = 0; j < 256; j += 8) {
          rect("#deb98c", x + j, y + 4, 5, 1);
          rect("#deb98c", x + 5, y + j, 1, 5);
        }
      }
    }
  }
  if (cloth) {
    const dust = c.createLinearGradient(0, n * 0.77, 0, n);
    dust.addColorStop(0, "rgba(152, 96, 57, 0)");
    dust.addColorStop(1, "rgba(152, 96, 57, .23)");
    c.fillStyle = dust;
    c.fillRect(0, 0, n, n);
  }
  // Deterministic mottling and thread-scale variation for close inspection.
  let seed = 42;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (!cloth) {
    // Blend several sizes of speckles so hammered metal reads differently
    // from a repeating fabric weave at walking distance.
    const tile = document.createElement("canvas");
    const brush = tile.getContext("2d")!;
    c.globalCompositeOperation = "overlay";
    c.globalAlpha = 0.14;
    for (const size of [8, 24, 64, 120]) {
      tile.width = tile.height = size;
      const grain = brush.createImageData(size, size);
      for (let j = 0; j < grain.data.length; j += 4) {
        grain.data[j] = grain.data[j + 1] = grain.data[j + 2] = rand() * 255;
        grain.data[j + 3] = 255;
      }
      brush.putImageData(grain, 0, 0);
      c.drawImage(tile, 0, 0, n, n);
    }
  }
  const data = c.getImageData(0, 0, n, n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = 4 * (y * n + x);
      const wave =
        sin(((x + 20 * sin((y * PI) / 64)) * PI) / 32) +
        cos(((x + y) * PI) / 16) +
        sin(((x - y) * PI) / 8);
      const detail = cloth
        ? ((x + y) % 2 ? -14 : 11) + 2 * wave
        : 1.3 * wave + 3 * sin((y * PI) / 128);
      const variation = (rand() - 0.5) * 24 + detail;
      for (let i = 0; i < 3; i++) data.data[k + i] += variation;
    }
  c.putImageData(data, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function finishes() {
  const standard = (color: number, metalness = 0, roughness = 0.82) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const surface = (kind: Parameters<typeof texture>[0]) => {
    const metal = kind === "bronze";
    const map = texture(kind);
    return new T.MeshStandardMaterial({
      transparent: kind === "linen",
      opacity: kind === "linen" ? 0.96 : 1,
      map,
      bumpMap: map,
      bumpScale: metal ? 0.003 : 0.007,
      side: T.DoubleSide,
      roughness: metal ? 0.34 : 0.92,
      metalness: metal ? 0.69 : 0,
    });
  };
  return {
    linen: surface("linen"),
    screen: surface("screen"),
    hide: surface("hide"),
    earth: surface("earth"),
    bronze: surface("bronze"),
    darkBronze: standard(0x7b4327, 0.6, 0.51),
    copper: standard(0xf7b274, 0.66, 0.31),
    silver: standard(0xf5e9dc, 0.6, 0.32),
    gold: standard(0xf9be48, 0.58, 0.29),
    post: standard(0x815137),
    cord: standard(0xac8859),
    hair: standard(0x412d28),
  };
}
type Palette = ReturnType<typeof finishes>;

function upright(
  m: Model,
  p: Palette,
  x: number,
  z: number,
  h: number,
  sacred = false,
) {
  const r = sacred ? 0.205 : 0.114;
  const metal = sacred ? p.gold : p.silver;
  m.box(p.darkBronze, [x, 0.19, z], [r * 3.5, 0.38, r * 3.5]);
  m.box(p.bronze, [x, 0.35, z], [r * 3.8, 0.095, r * 3.8]);
  m.rod(sacred ? p.gold : p.post, [x, 0.35, z], [x, h + 0.07, z], r, r * 0.92);
  for (const y of [0.43, h - 0.22, h + 0.045]) {
    m.rod(metal, [x, y, z], [x, y + 0.083, z], r * 1.19);
  }
  // Silver hooks support the court cords, gold hooks the tent entrance.
  const turnX = sacred || Math.abs(x) >= 49 || x === 0;
  m.add(
    metal,
    new T.TorusGeometry(0.084, 0.019, 5, 12, 1.62 * PI),
    [x - (turnX ? r : 0), h - 0.059, z - (turnX ? 0 : r)],
    turnX
      ? undefined
      : new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2),
  );
  m.rod(metal, [x, h + 0.12, z], [x, h + 0.227, z], r * 1.38, r * 1.27);
  m.rod(metal, [x, h + 0.227, z], [x, h + 0.31, z], r * 1.27, 0.045);
}

function tie(m: Model, p: Palette, a: Point, b: Point) {
  const [x, , z] = b;
  m.rod(p.cord, a, b, 0.022, 0.022, 5);
  m.rod(p.bronze, [x, -0.05, z], [x, 0.31, z], 0.05, 0.06);
  m.rod(p.darkBronze, [x, 0.29, z], [x, 0.35, z], 0.092);
}

function enclosure(p: Palette) {
  const court = new Model(),
    gate = new Model();
  function panel(x: number, z: number, dx: number, dz: number) {
    court.sheet(p.linen, 40, 9, [1, 1], (u, v) => {
      const sag = sin(PI * u);
      const wave =
        0.05 * sin(36 * u + 1.3 * v) +
        0.04 * cos(65 * u + v) +
        0.1 * sin(PI * v);
      const fold = sag * (0.15 * (1 - v) + wave);
      return [
        x + dx * u + (fold * dz) / 5,
        0.06 + 4.94 * v - sag * (0.035 + 0.086 * v),
        z + dz * u - (fold * dx) / 5,
      ];
    });
    court.rod(p.cord, [x, 5, z], [x + dx, 5, z + dz], 0.026, 0.026, 6);
  }
  for (const s of [-1, 1]) {
    for (let x = -50; x < 50; x += 5) {
      panel(x, 25 * s, 5, 0);
      if (x > -50) upright(court, p, x, 25 * s, 5);
      tie(court, p, [x, 4.89, 25 * s], [x, 0.22, 28.4 * s]);
    }
    tie(court, p, [50, 4.89, 25 * s], [50, 0.22, 28.4 * s]);
  }
  for (let z = -25; z <= 25; z += 5) {
    if (z < 25) panel(-50, z, 0, 5);
    upright(court, p, -50, z, 5);
    tie(court, p, [-50, 4.89, z], [-53.4, 0.22, z]);
    if (z < -10 || (z >= 10 && z < 25)) panel(50, z, 0, 5);
    if (Math.abs(z) > 10) {
      upright(court, p, 50, z, 5);
      tie(court, p, [50, 4.89, z], [53.4, 0.22, z]);
    }
  }

  // Four gate posts frame the passage. The adjacent southern linen panel
  // ends on its own support just behind the screen.
  upright(court, p, 49.55, 10, 5);
  for (const z of [-10, -2, 2, 10]) upright(gate, p, 0, z, 5);
  gate.rod(p.cord, [0, 5, -10], [0, 5, 10], 0.045);
  const gateFold = (u: number, v: number) =>
    sin(64 * u + 2 * v) * 0.096 + 0.058 * cos(113 * u - v) + 0.18 * sin(PI * v);
  for (const side of [-1, 1]) {
    tie(gate, p, [0, 4.9, 10 * side], [3.8, 0.22, 10 * side]);
    gate.sheet(p.screen, 100, 32, [2, 1], (u, v) => {
      const fold = gateFold(u, v);
      const edge = 2 + 0.52 * sin(v * PI) * Math.pow(1 - u, 5);
      return [
        fold,
        0.06 + 4.94 * v - 0.045 * sin(PI * u),
        side * (edge + 8 * u),
      ];
    });
    for (let i = 0; i < 9; i++) {
      const z = side * (2 + i);
      gate.add(
        p.silver,
        new T.TorusGeometry(0.09, 0.019, 6, 10),
        [0, 5, z],
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2),
      );
    }
    for (let i = 0; i < 32; i++) {
      const z = side * (2.08 + i * 0.25);
      const x = gateFold((Math.abs(z) - 2) / 8, 0);
      gate.rod(p.cord, [x, 0.06, z], [x, 0, z + 0.035], 0.018, 0.009, 5);
    }
  }
  return { court: court.finish(0), "east-gate": gate.finish(50) };
}

type Fabrics = ReturnType<typeof sanctuaryFinishes>;
type Wall = "north" | "south" | "west";
function wall(section: Wall, p: Palette, plating: Finish) {
  const m = new Model();
  const back = section === "west",
    length = back ? 10 : 30;
  const side = section === "south" ? 1 : -1;
  // Run along a wall with positive depth toward the room.
  const at = (u: number, y: number, d: number): Point =>
    back ? [-15 + d, y, u] : [u, y, side * (5 - d)];
  const box = (
    mat: Finish,
    u: number,
    y: number,
    d: number,
    w: number,
    h: number,
    t: number,
  ) => {
    m.box(mat, at(u, y, d), back ? [t, h, w] : [w, h, t]);
  };
  // The visible corner returns are half a cubit, with the rest of their
  // width turned into the adjacent wall. Corner joinery is reconstructed.
  const widths = back
    ? [0.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 0.5]
    : Array(20).fill(1.5);
  // A slightly rounded face catches the lamplight along each board.
  const board = (u: number, w: number) => {
    const g = new T.BoxGeometry(
      back ? 0.25 : w,
      10,
      back ? w : 0.25,
      back ? 1 : 10,
      1,
      back ? 10 : 1,
    );
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      const across = (back ? p.getZ(i) : p.getX(i)) / (w / 2);
      const bow =
        0.03 * (1 - across * across) +
        0.03 * T.MathUtils.smoothstep(1 - Math.abs(across), 0, 0.12);
      if (back) p.setX(i, p.getX(i) + (p.getX(i) > 0 ? bow - 0.03 : 0));
      else if (Math.sign(p.getZ(i)) === -side)
        p.setZ(i, p.getZ(i) - side * (bow - 0.03));
      uv.setXY(
        i,
        uv.getX(i) * w * 0.55 + u * 0.37,
        uv.getY(i) * 5.5 + u * 0.21,
      );
    }
    g.computeVertexNormals();
    m.add(plating, g, at(u, 5, 0));
  };
  let cursor = -length / 2;
  for (const width of widths) {
    const u = cursor + width / 2;
    cursor += width;
    // The lower ends go into two silver mortises beneath each upright.
    board(u, width - 0.012);
    if (back && width === 0.5) {
      // The extra cubit laps the end panel of the long wall.
      box(plating, Math.sign(u) * 4.84, 5, 0.5, 0.045, 10, 1);
      m.add(
        p.gold,
        new T.TorusGeometry(0.161, 0.027, 8, 16),
        at(Math.sign(u) * 4.77, 9.8, 0.21),
        new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2),
      );
    }
    for (const s of [-1, 1]) {
      const tenon = u + (s * width) / 4;
      box(p.silver, tenon, 0.174, 0, width * 0.49, 0.348, 0.38);
      box(p.silver, tenon, 0.33, 0, width * 0.497, 0.059, 0.42);
      box(
        p.gold,
        u + s * (width * 0.5 - 0.026),
        5.16,
        0.132,
        0.034,
        9.64,
        0.032,
      );
    }
  }
  const ringAxis = back
    ? undefined
    : new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2);
  for (const y of [1.75, 5, 8.25]) {
    // One continuous center bar and two pairs of shorter bars.
    const spans =
      y === 5
        ? [[-length / 2 + 0.33, length / 2 - 0.33]]
        : [
            [-length / 2 + 0.33, -0.025],
            [0.025, length / 2 - 0.33],
          ];
    for (const [a, b] of spans) {
      m.rod(p.gold, at(a, y, 0.248), at(b, y, 0.248), 0.081, 0.081, 12);
      for (const [end, s] of [
        [a, 1],
        [b, -1],
      ]) {
        m.rod(
          p.gold,
          at(end, y, 0.248),
          at(end + s * 0.09, y, 0.248),
          0.102,
          0.102,
          12,
        );
      }
    }
    const count = back ? 4 : 10;
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) / count - 0.5) * length;
      m.add(
        p.gold,
        new T.TorusGeometry(0.112, 0.024, 6, 16),
        at(u, y, 0.248),
        ringAxis,
      );
      box(p.gold, u, y, 0.153, 0.112, 0.286, 0.072);
    }
  }
  const group = m.finish(0);
  group.userData.section = section;
  return group;
}

function hanging(p: Palette, fabric: Finish, veil: boolean) {
  const frame = new Model();
  const posts = veil ? [-4.7, -1.65, 1.65, 4.7] : [-5, -2.5, 0, 2.5, 5];
  const metal = veil ? p.silver : p.bronze;
  for (const z of posts) {
    upright(
      frame,
      { ...p, bronze: metal, darkBronze: metal },
      0,
      z,
      9.72,
      true,
    );
    for (const y of [0.54, 0.68, 9.35, 9.5]) {
      frame.rod(p.gold, [0, y, z], [0, y + 0.065, z], 0.228, 0.228, 16);
    }
  }
  frame.rod(p.gold, [-0.28, 9.78, -5], [-0.28, 9.78, 5], 0.036);
  frame.sheet(fabric, 96, 2, [2, 0.075], (u, v) => [
    -0.32 + 0.02 * sin(u * 88),
    9.64 + v * 0.38,
    10 * u - 5,
  ]);
  const group = frame.finish(veil ? -30 : -10);
  // Each half pivots at the outside jamb so it can gather for the visitor.
  const center = veil ? 0 : 1.25;
  group.userData.openingZ = center;
  // Lap the cloth across the seam. Flatten the two hems into separate
  // layers so the folds cannot leave a line of sight through a closed screen.
  const overlap = 0.2;
  for (const side of [-1, 1]) {
    const cloth = new Model();
    const width = 5 - side * center + overlap;
    const fold = (u: number, v: number) => {
      const d = width * (1 - u);
      const ripple =
        0.077 * sin(14 * width * u + 1.4 * v) +
        0.044 * cos(9 * width * u - 2.6 * v) +
        0.036 * sin(36 * u + v);
      return T.MathUtils.lerp(
        side * 0.018,
        ripple,
        T.MathUtils.smoothstep(d, 2 * overlap, 2 * overlap + 0.45),
      );
    };
    cloth.sheet(fabric, 128, 24, veil ? [1, 2] : [width / 5, 2], (u, v) => [
      fold(u, v),
      0.045 + 9.65 * v - 0.032 * sin(PI * u),
      -side * u * width,
    ]);
    const count = Math.round(width * 3);
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5) / count;
      cloth.add(p.gold, new T.TorusGeometry(0.081, 0.016, 6, 12), [
        0,
        9.74,
        -side * width * u,
      ]);
    }
    for (let j = 0; j < 60; j++) {
      const u = (j + 0.5) / 60;
      cloth.rod(
        p.cord,
        [fold(u, 0), 0.05, -side * width * u],
        [fold(u, 0), 0, -side * width * u],
        0.012,
        0.007,
        5,
      );
    }
    const half = cloth.finish(-0.35);
    half.position.z = side * 5;
    half.userData.curtainSide = side;
    half.userData.gather = ((veil ? 1.35 : 1) + overlap) / width;
    group.add(half);
  }
  return group;
}

function coverings(p: Palette, fabrics: Fabrics) {
  const group = new T.Group();
  group.position.x = -25;
  const red = p.hide.clone();
  red.color.setHex(0xe83a3a);
  const layers = [fabrics.cherubim, fabrics.hair, red, p.hide];
  for (const [layer, mat] of layers.entries()) {
    const roof = new Model(),
      north = new Model(),
      south = new Model();
    const h = 10.05 + layer * 0.14;
    const w = 5.15 + layer * 0.1;
    const l = 15.14 + layer * 0.1;
    const drop = 0.04 + layer * 0.067;
    const hemAt = (u: number) =>
      [1.05, 0.06, 0.82, 1.39][layer] +
      (layer > 1 ? 0.15 * cos(46 * u) + 0.085 * sin(130 * u) : 0);
    const sag = (u: number, v: number) =>
      sin(PI * v) *
      (-0.094 + 0.015 * cos(12 * PI * u) + 0.023 * sin(114 * u + 3 * v));
    roof.sheet(mat, 132, 40, layer === 0 ? [6, 2] : [5, 2], (u, v) => [
      l * (2 * u - 1),
      h + sag(u, v),
      w * (2 * v - 1),
    ]);
    if (layer === 0 || layer === 1) {
      // The veil lies beneath the linen join. The folded front of the
      // goat-hair covering displaces its own join two cubits to the west.
      const joint = layer === 0 ? -5 : -7;
      const metal = layer === 0 ? p.gold : p.bronze;
      for (let j = 0; j < 50; j++) {
        // There are 50 clasps across the whole cloth, including its sides.
        const half = layer === 0 ? 14 : 15;
        const offset = half * ((j + 0.5) / 25 - 1);
        const z = T.MathUtils.clamp(offset, -w, w);
        const y =
          h -
          Math.max(0, Math.abs(offset) - w) +
          sag((joint / l + 1) / 2, (z / w + 1) / 2);
        const axis =
          Math.abs(offset) > w
            ? undefined
            : new T.Quaternion().setFromAxisAngle(
                new T.Vector3(1, 0, 0),
                PI / 2,
              );
        const loops = Math.abs(offset) > w ? (z > 0 ? south : north) : roof;
        loops.add(
          metal,
          new T.TorusGeometry(0.087, 0.017, 5, 10),
          [joint, y, z],
          axis,
        );
        for (const s of [-1, 1])
          loops.add(
            layer === 0 ? p.screen : p.hair,
            new T.TorusGeometry(0.05, 0.014, 5, 10),
            [joint + s * 0.113, y, z],
            axis,
          );
      }
      for (const start of [-13, -9, -5, -1, 3, 7, 11]) {
        const x = start - (layer === 0 ? 0 : 2);
        roof.sheet(mat, 1, 32, [1, 2], (u, v) => [
          x + 0.034 * u,
          h - 0.012 + sag((x / l + 1) / 2, v),
          w * (2 * v - 1),
        ]);
      }
    }
    if (layer === 3) {
      for (let x = -15; x <= 15; x += 5)
        roof.rod(p.cord, [x, h + 0.04, -w], [x, h + 0.04, w], 0.034);
    }
    const lid = roof.finish(0);
    lid.userData = { section: "roof", layer };
    group.add(lid);
    for (const side of [-1, 1]) {
      const flank = side > 0 ? south : north;
      const section = side > 0 ? "south" : "north";
      flank.sheet(mat, 144, 18, [6, 2], (u, v) => {
        const hem = hemAt(u);
        const folds =
          0.017 * sin(69 * u + 4 * v) +
          0.017 * cos(125 * u - v) +
          0.015 * sin(237 * u);
        return [
          l * (2 * u - 1) - (1 - v) * drop * Math.pow(1 - u, 8),
          hem + (h - hem) * v,
          side * (w + (1 - v) * drop + folds * sin(PI * v) * sin(PI * u)),
        ];
      });
      if (layer === 3)
        for (let x = -15; x <= 15; x += 5)
          tie(flank, p, [x, h + 0.04, side * w], [x, 0.24, side * 8]);
      const cloth = flank.finish(0);
      cloth.userData = { section, layer };
      group.add(cloth);
    }
    const back = new Model();
    back.sheet(mat, 52, 24, [2, 2], (u, v) => [
      -l - (1 - v) * (drop + 0.032 * sin(83 * u - v) * sin(PI * u)),
      h * v +
        (1 - v) *
          T.MathUtils.lerp(
            hemAt(0),
            [0.05, 0.025, 0.74, 1.29][layer],
            sin(PI * u),
          ),
      (w + (1 - v) * drop) * (2 * u - 1),
    ]);
    const rear = back.finish(0);
    rear.userData = { section: "west", layer };
    group.add(rear);
  }
  return group;
}

function sanctuary(p: Palette) {
  const fabrics = sanctuaryFinishes();
  const framework = new T.Group();
  framework.position.x = -25;
  for (const section of ["north", "south", "west"] as const)
    framework.add(wall(section, p, fabrics.plating));
  return {
    "tent-screen": hanging(p, p.screen, false),
    "inner-veil": hanging(p, fabrics.cherubim, true),
    framework,
    coverings: coverings(p, fabrics),
  };
}

function altar(p: Palette) {
  const m = new Model();
  const black = new T.MeshStandardMaterial({
    color: 0x37241e,
    roughness: 0.95,
  });
  const char = new T.MeshStandardMaterial({
    color: 0x201413,
    roughness: 0.9,
    emissive: 0x782203,
    emissiveIntensity: 0.44,
  });
  const ember = new T.MeshStandardMaterial({
    color: 0x942504,
    emissive: 0xff4309,
    emissiveIntensity: 2,
  });
  // Hollow body. Repeat the fittings on each side of a five-cubit square.
  for (let face = 0; face < 4; face++) {
    const x = face % 2 === 0,
      s = face < 2 ? 1 : -1;
    const point = (a: number, h: number, b: number): Point =>
      x ? [s * b, h, a] : [a, h, s * b];
    const rail = (
      mat: Finish,
      h: number,
      d: number,
      w: number,
      thick: number,
      depth: number,
    ) => {
      m.box(mat, point(0, h, d), x ? [depth, thick, w] : [w, thick, depth]);
    };
    rail(p.bronze, 1.5, 2.34, x ? 4.9 : 4.34, 3, 0.22);
    rail(black, 2.02, 2.215, 4.4, 1.7, 0.04);
    rail(p.darkBronze, 0.19, 2.35, 4.95, 0.35, 0.26);
    rail(p.darkBronze, 1.45, 2.35, 4.98, 0.21, 0.29);
    rail(p.darkBronze, 2.85, 2.35, 4.96, 0.28, 0.26);
    for (const y of [0.11, 0.35, 1.32, 1.56, 2.72, 2.97])
      rail(p.copper, y, 2.36, 5, 0.052, 0.28);
    for (const y of [0.23, 1.45, 2.84]) {
      for (let i = -4; i <= 4; i++) {
        m.rod(
          p.bronze,
          point(0.47 * i, y, 2.476),
          point(0.47 * i, y, 2.525),
          0.052,
          0.035,
          8,
        );
      }
    }
    for (const a of [-2.28, 2.28])
      m.box(p.bronze, point(a, 1.5, 2.34), x ? [0.3, 3, 0.4] : [0.4, 3, 0.3]);
    for (let i = -8; i <= 8; i++) {
      // The grating crosses in both directions halfway up the altar.
      if (s > 0)
        m.rod(
          p.darkBronze,
          point(i * 0.26, 1.5, -2.24),
          point(i * 0.26, 1.5, 2.24),
          0.044,
        );
    }
  }
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      // Taper each horn out of the upper corner.
      m.add(
        p.bronze,
        horn(
          [
            [a * 2.25, 2.86, b * 2.25],
            [a * 2.285, 3.2, b * 2.285],
            [a * 2.36, 3.5, b * 2.36],
            [a * 2.45, 3.68, b * 2.45],
          ],
          0.27,
          0.05,
        ),
        [0, 0, 0],
      );
      m.box(p.darkBronze, [a * 1.93, 1.47, b * 2.54], [0.22, 0.24, 0.22]);
      m.add(
        p.bronze,
        new T.TorusGeometry(0.213, 0.052, 8, 28),
        [a * 1.93, 1.45, b * 2.7],
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI / 2),
      );
    }
  const poles = new Model();
  for (const s of [-1, 1]) {
    poles.rod(
      p.bronze,
      [-3.87, 1.42, s * 2.7],
      [3.87, 1.42, s * 2.7],
      0.109,
      0.109,
      14,
    );
    for (const a of [-1, 1])
      poles.rod(
        p.copper,
        [a * 3.7, 1.42, s * 2.7],
        [a * 3.86, 1.42, s * 2.7],
        0.125,
      );
  }
  // Leave the edges of the grate visible outside the fuel pile.
  m.box(black, [0, 1.85, 0], [3.77, 0.69, 3.77]);
  m.box(char, [0, 2.2, 0], [3.52, 0.12, 3.52]);
  for (let i = 0; i < 100; i++) {
    const ang = i * 2.4,
      r = Math.sqrt(i / 100) * 1.83;
    m.add(
      i % 5 === 0 ? ember : char,
      new T.DodecahedronGeometry(0.16 + 0.084 * sin(i)),
      [r * sin(ang), 2.285 + 0.095 * cos(2 * i), r * cos(ang)],
    );
  }
  // Split logs with uneven bark, laid crosswise in three open tiers.
  const bark = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
  });
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 2 ? 4 : 5;
    for (let j = 0; j < count; j++) {
      const id = layer * 7 + j * 3.1;
      const a =
        (j - (count - 1) / 2) * (layer === 2 ? 0.78 : 0.68) +
        0.06 * sin(id * 3);
      const y = 2.36 + 0.24 * layer + 0.02 * sin(id);
      const angle = 0.11 * cos(id * 2.1);
      const half = 1.55 + 0.17 * sin(id * 5);
      const r = 0.142 + 0.026 * cos(id * 1.7);
      m.add(
        bark,
        firewood(half * 2, r, id),
        layer % 2 ? [0, y, a] : [a, y, 0],
        new T.Quaternion()
          .setFromAxisAngle(
            new T.Vector3(0, 1, 0),
            angle + (layer % 2 ? 0 : PI / 2),
          )
          .multiply(
            new T.Quaternion().setFromAxisAngle(
              new T.Vector3(0, 0, 1),
              PI / 2 + 0.03 * sin(id * 9),
            ),
          ),
      );
    }
  }
  const altar = m.finish(altarX);
  const transport = poles.finish(0);
  transport.userData.carryingPoles = true;
  altar.add(transport, southRamp(p));
  return altar;
}

function firewood(length: number, radius: number, seed: number) {
  const g = new T.CylinderGeometry(radius * 0.86, radius, length, 26, 34);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const tone = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r = Math.hypot(x, z) / radius,
      a = Math.atan2(z, x);
    const end = Math.abs(y) > length / 2 - 0.001;
    // Deep furrows wander along the trunk and a knot swells its side.
    const furrow =
      sin(a * 9 + 1.6 * sin(y * 3 + seed) + seed) * 0.55 +
      sin(a * 17 - 1.1 * sin(y * 5 + seed * 2)) * 0.3 +
      sin(y * 23 + a * 4 + seed) * 0.22;
    const knot =
      Math.exp(-((y - sin(seed) * 0.8) ** 2) * 16) *
      Math.max(0, cos(a - seed)) ** 3;
    const k = 1 + (end ? 0.35 : 1) * (0.085 * furrow + 0.24 * knot) * r;
    p.setXYZ(
      i,
      x * k + 0.03 * sin(y * 1.7 + seed),
      y,
      z * k + 0.03 * cos(y * 1.4 + seed),
    );
    if (end) {
      const ring = 0.5 + 0.5 * sin(r * 34);
      tone.setRGB(0.36 + 0.1 * ring, 0.2 + 0.07 * ring, 0.1 + 0.04 * ring);
    } else {
      // Ash settles on the ridges near the fire, over charred bark.
      const ridge = T.MathUtils.smoothstep(furrow, -0.5, 0.8);
      const char = T.MathUtils.smoothstep(Math.abs(y), 0.9, 1.5);
      tone.setRGB(
        0.05 + 0.13 * ridge,
        0.03 + 0.075 * ridge,
        0.024 + 0.05 * ridge,
      );
      tone.multiplyScalar(0.55 + 1.15 * char);
      tone.lerp(new T.Color(0.33, 0.3, 0.28), 0.35 * ridge ** 3 * (1 - char));
    }
    tone.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function southRamp(p: Palette) {
  const m = new Model();
  const { top, halfWidth, run } = ramp;
  // Shallow, irregular shoulders along the edge of the packed earth.
  const edge = (v: number) =>
    halfWidth + 0.022 * sin(41 * v) + 0.016 * cos(72 * v);
  const z = (v: number) => top + v * run;
  m.sheet(p.earth, 12, 64, [1, 3.5], (u, v) => [
    (1 - 2 * u) * edge(v),
    rampHeight(z(v)) - 0.05 * (2 * u - 1) ** 8,
    z(v),
  ]);
  for (const side of [-1, 1])
    m.sheet(p.earth, 64, 8, [3.5, 1], (v, u) => [
      side * (edge(v) + (1 - u) * 0.28),
      u * (rampHeight(z(v)) - 0.05) - (1 - u) * 0.05,
      z(v),
    ]);
  m.sheet(p.earth, 12, 8, [1, 1], (u, v) => [
    (1 - 2 * u) * (edge(0) + (1 - v) * 0.28),
    v * (ramp.height - 0.05),
    top,
  ]);
  const path = m.finish(0);
  path.userData.ramp = true;
  return path;
}

function basin(p: Palette) {
  const m = new Model();
  const turn = (mat: Finish, points: [number, number][]) => {
    m.add(
      mat,
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        64,
      ),
      [0, 0, 0],
    );
  };
  turn(p.bronze, [
    [0, 0],
    [0.65, 0],
    [0.67, 0.045],
    [0.67, 0.11],
    [0.6, 0.15],
    [0.57, 0.22],
    [0.39, 0.29],
    [0.32, 0.39],
    [0.275, 0.52],
    [0.27, 0.8],
    [0.31, 0.94],
    [0.42, 1.05],
    [0.51, 1.11],
    [0.49, 1.22],
    [0, 1.22],
  ]);
  turn(p.bronze, [
    [0, 1.065],
    [0.38, 1.074],
    [0.53, 1.145],
    [0.67, 1.23],
    [0.79, 1.36],
    [0.88, 1.49],
    [0.933, 1.65],
    [0.96, 1.81],
    [0.96, 1.93],
    [1, 1.97],
    [1, 2.01],
    [0.98, 2.04],
    [0.94, 2.04],
    [0.91, 2],
    [0.904, 1.86],
    [0.86, 1.65],
    [0.75, 1.42],
    [0.58, 1.3],
    [0.38, 1.23],
    [0, 1.22],
  ]);
  for (const [r, y, thick] of [
    [0.646, 0.11, 0.027],
    [0.33, 0.385, 0.035],
    [0.28, 0.51, 0.023],
    [0.28, 0.79, 0.023],
    [0.49, 1.11, 0.041],
    [0.96, 1.85, 0.022],
    [0.96, 1.925, 0.024],
    [0.97, 2.013, 0.031],
  ]) {
    m.add(
      p.copper,
      new T.TorusGeometry(r, thick, 8, 64),
      [0, y, 0],
      new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2),
    );
  }
  const water = new T.MeshStandardMaterial({
    color: 0x629498,
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.24,
  });
  // Ripples tilt the water normals to catch the sky near the rim.
  const disk = new T.RingGeometry(0, 0.91, 80, 48).rotateX(-PI / 2);
  const pts = disk.attributes.position;
  const shades = new Float32Array(pts.count * 3);
  const glint = new T.Color();
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      z = pts.getZ(i);
    const d = Math.hypot(x - 0.15, z + 0.1);
    const drop = sin(41 * d) * Math.exp(-2.1 * d);
    const ripple =
      0.004 * sin(19 * x + 4 * cos(z * 5)) +
      0.006 * cos(16 * z + 0.6 * sin(12 * x));
    pts.setY(i, 0.014 * drop + ripple);
    const shade =
      1.02 - 0.4 * Math.hypot(x, z) ** 5 + 0.18 * drop + 10 * ripple;
    glint.setScalar(shade).toArray(shades, i * 3);
  }
  disk.setAttribute("color", new T.BufferAttribute(shades, 3));
  disk.computeVertexNormals();
  m.add(water, disk, [0, 1.95, 0]);
  return m.finish(5);
}

export function structures(): Record<
  | "east-gate"
  | "court"
  | "bronze-altar"
  | "bronze-basin"
  | "tent-screen"
  | "inner-veil"
  | "framework"
  | "coverings",
  T.Group
> {
  const p = finishes();
  return {
    ...enclosure(p),
    "bronze-altar": altar(p),
    "bronze-basin": basin(p),
    ...sanctuary(p),
  };
}
