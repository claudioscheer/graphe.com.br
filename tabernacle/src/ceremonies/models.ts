import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Combine static details into a single draw for each articulated part.
class Parts {
  pieces: T.BufferGeometry[] = [];
  add(shape: T.BufferGeometry, color: number, x = 0, y = 0, z = 0) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    geo.translate(x, y, z);
    const rgb = new T.Color(color);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.pieces.push(geo);
  }
  oval(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
  ) {
    this.add(
      new T.SphereGeometry(1, 16, 12).scale(w, h, d).rotateX(rx).rotateZ(rz),
      c,
      x,
      y,
      z,
    );
  }
  line(c: number, r: number, ...coords: number[][]) {
    this.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          coords.map(([x, y, z]) => new T.Vector3(x, y, z)),
        ),
        16,
        r,
        8,
        false,
      ),
      c,
    );
  }
  mesh(metalness = 0) {
    const obj = new T.Mesh(
      mergeGeometries(this.pieces),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: metalness ? 0.36 : 0.86,
        metalness,
        side: T.DoubleSide,
      }),
    );
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
}
export function vessel(
  kind:
    "grain" | "blood" | "bread" | "coal" | "wine" | "water" | "silver" | "ash",
) {
  const p = new Parts();
  const bronze = 0xb96637;
  if (kind === "wine") {
    p.add(
      new T.LatheGeometry(
        [
          [0, 0],
          [0.14, 0],
          [0.23, 0.21],
          [0.19, 0.4],
          [0.09, 0.49],
          [0.08, 0.68],
          [0.117, 0.71],
          [0.07, 0.71],
        ].map(([x, y]) => new T.Vector2(x, y)),
        32,
      ),
      bronze,
    );
    p.line(
      bronze,
      0.028,
      [0, 0.59, 0],
      [0.258, 0.55, 0],
      [0.27, 0.34, 0],
      [0.2, 0.3, 0],
    );
    return p.mesh(0.45);
  }
  p.add(
    new T.LatheGeometry(
      [
        [0, -0.17],
        [0.16, -0.17],
        [0.33, -0.1],
        [0.408, 0.08],
        [0.394, 0.096],
        [0.361, 0.072],
        [0.32, -0.075],
        [0, -0.12],
      ].map(([x, y]) => new T.Vector2(x, y)),
      36,
    ),
    kind === "coal" ? 0xe5ab4e : bronze,
  );
  p.add(
    new T.TorusGeometry(0.402, 0.013, 8, 48).rotateX(Math.PI / 2),
    0xf5ba61,
    0,
    0.09,
  );
  const contents = {
    blood: 0x752725,
    grain: 0xf8dd9d,
    coal: 0x4d3027,
    silver: 0xbfbebb,
    ash: 0x685d55,
    bread: 0xd98e44,
  };
  if (kind !== "water")
    p.oval(
      contents[kind],
      0,
      0.039,
      0,
      0.36,
      kind === "grain" ? 0.122 : 0.027,
      0.36,
    );
  if (kind === "grain" || kind === "coal" || kind === "silver")
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        r = 0.29 * Math.sqrt(i / 22);
      p.oval(
        kind === "coal" && i % 3 === 1
          ? 0xea6427
          : kind === "grain"
            ? 0xd29d52
            : contents[kind],
        r * Math.cos(a),
        kind === "grain" ? 0.159 - r * 0.13 : 0.082,
        r * Math.sin(a),
        0.046,
        0.033,
        0.052,
      );
    }
  if (kind === "bread")
    for (let i = 0; i < 4; i++)
      p.oval(
        i % 2 ? 0xc87736 : 0xe9ae59,
        0.021 * Math.sin(i),
        0.113 + 0.091 * i,
        0,
        0.312,
        0.065,
        0.277,
      );
  return p.mesh(kind === "silver" ? 0.68 : 0.29);
}

// A narrow-necked jug for oil, wine and washing. The spout points along -Z.
export function ewer(color = 0xb96637) {
  const p = new Parts();
  p.add(
    new T.LatheGeometry(
      [
        [0, 0],
        [0.1, 0],
        [0.12, 0.02],
        [0.1, 0.045],
        [0.17, 0.16],
        [0.19, 0.25],
        [0.165, 0.34],
        [0.09, 0.43],
        [0.062, 0.5],
        [0.066, 0.56],
        [0.09, 0.6],
        [0.075, 0.6],
        [0.05, 0.55],
        [0.045, 0.5],
        [0, 0.44],
      ].map(([x, y]) => new T.Vector2(x, y)),
      36,
    ),
    color,
  );
  p.line(
    color,
    0.02,
    [0, 0.33, -0.15],
    [0, 0.42, -0.23],
    [0, 0.53, -0.26],
    [0, 0.57, -0.3],
  );
  p.line(
    color,
    0.017,
    [0, 0.56, 0.06],
    [0, 0.57, 0.19],
    [0, 0.42, 0.24],
    [0, 0.27, 0.175],
  );
  for (const [r, y] of [
    [0.168, 0.16],
    [0.066, 0.5],
  ])
    p.add(
      new T.TorusGeometry(r, 0.008, 8, 36).rotateX(Math.PI / 2),
      0xf0b060,
      0,
      y,
    );
  return p.mesh(0.5);
}
export const spout = new T.Vector3(0, 0.58, -0.32);

// A long-handled fire pan. Coals sit in the tray at the origin.
export function firepan(coals: boolean, metal = 0xa6663a) {
  const p = new Parts();
  p.add(
    new T.CylinderGeometry(0.24, 0.19, 0.1, 28, 1, true),
    metal,
    0,
    0.02,
    0,
  );
  p.add(new T.CylinderGeometry(0.195, 0.195, 0.015, 28), metal, 0, -0.03, 0);
  p.add(
    new T.TorusGeometry(0.24, 0.012, 8, 36).rotateX(Math.PI / 2),
    0xe9ad5c,
    0,
    0.07,
    0,
  );
  p.line(metal, 0.022, [0, 0.02, 0.2], [0, 0.03, 0.4], [0, 0.03, 0.95]);
  p.oval(0xe9ad5c, 0, 0.03, 0.97, 0.035, 0.035, 0.04);
  const group = new T.Group();
  group.add(p.mesh(0.55));
  const bed = new Parts();
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4,
      r = 0.19 * Math.sqrt(i / 38);
    bed.add(
      new T.DodecahedronGeometry(0.034 + 0.012 * Math.sin(i * 5)),
      coals
        ? i % 3
          ? 0x2c1a14
          : 0xff5a14
        : [0x6d655f, 0x8b837b, 0x4b4441][i % 3],
      r * Math.cos(a),
      0.012 + 0.05 * (1 - r / 0.19),
      r * Math.sin(a),
    );
  }
  const mesh = bed.mesh();
  mesh.name = "bed";
  if (coals) {
    const m = mesh.material as T.MeshStandardMaterial;
    m.emissive = new T.Color(0xff3a08);
    m.emissiveIntensity = 0.35;
  }
  group.add(mesh);
  return group;
}

// Round flat bread with a browned, blistered crust.
export function loaf(seed = 0, radius = 0.24) {
  const g = new T.SphereGeometry(1, 40, 18);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const a = Math.atan2(z, x);
    const edge =
      1 + 0.035 * Math.sin(3 * a + seed) + 0.02 * Math.sin(8 * a - seed);
    const blister =
      Math.sin(x * 9 + seed) * Math.sin(z * 11 - seed) +
      0.5 * Math.sin(x * 21 + z * 17);
    p.setXYZ(
      i,
      x * radius * edge,
      Math.sign(y) * Math.abs(y) ** 0.7 * (0.05 + 0.006 * blister),
      z * radius * edge,
    );
    c.setHSL(
      0.082 + 0.012 * blister,
      0.58,
      0.42 -
        0.075 * T.MathUtils.smoothstep(blister, 0.2, 1.1) +
        0.05 * (1 - Math.abs(y)),
    );
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// A woven mat with bread and dishes for a shared meal.
export function spread() {
  const group = new T.Group();
  const cloth = new T.PlaneGeometry(2.7, 1.9, 40, 28).rotateX(-Math.PI / 2);
  const p = cloth.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    p.setY(i, 0.028 + 0.012 * Math.sin(x * 3 + z) * Math.cos(z * 4));
    const band =
      Math.abs(Math.abs(x) - 1.12) < 0.09 || Math.abs(Math.abs(z) - 0.8) < 0.05;
    c.setHex(band ? 0x7c3a2c : 0xb99a68).multiplyScalar(
      0.92 + 0.1 * Math.sin(z * 48),
    );
    c.toArray(colors, i * 3);
  }
  cloth.setAttribute("color", new T.BufferAttribute(colors, 3));
  cloth.computeVertexNormals();
  const mat = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      side: T.DoubleSide,
    }),
  );
  mat.receiveShadow = true;
  group.add(mat);
  for (let i = 0; i < 6; i++) {
    const bread = loaf(i * 2, 0.21);
    bread.position.set(
      -0.32 + (i % 3) * 0.33,
      0.085 + 0.075 * (i > 2 ? 1 : 0),
      0.05 * Math.sin(i * 4),
    );
    group.add(bread);
  }
  const dish = vessel("bread"),
    bowl = vessel("grain"),
    jug = ewer(0x9b5b3b);
  dish.position.set(0.78, 0.21, 0.24);
  dish.scale.setScalar(0.85);
  bowl.position.set(-0.8, 0.19, 0.2);
  bowl.scale.setScalar(0.75);
  jug.position.set(0.7, 0.03, -0.45);
  group.add(dish, bowl, jug);
  return group;
}
