import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Animal } from "./lessons.js";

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
const dark = 0x30221b,
  ivory = 0xf4dfb8;
export function animal(kind: Animal) {
  const cow = kind === "bull" || kind === "calf",
    ram = kind === "ram",
    goat = kind === "goat",
    wool = !cow && !goat;
  const coat = cow ? 0x935033 : goat ? 0x997258 : 0xe6d5b8;
  const leg = cow ? 0x71371f : goat ? 0x43322a : 0xaf9980;
  const root = new T.Group(),
    torso = new Parts();
  // Cross-sections from neck to rump. The chest hangs lower than the
  // flank, while the shoulder rises above the line of the back.
  const profile = [
    // depth, width, underside, back
    [-2.13, 0.02, 2.57, 2.61],
    [-1.92, 0.32, 2.24, 3.02],
    [-1.64, 0.45, 1.89, 2.99],
    [-1.4, 0.53, 1.45, 2.91],
    [-1.16, 0.64, 1.25, cow ? 2.95 : 2.76],
    [-0.88, 0.685, 1.19, cow ? 2.92 : 2.77],
    [-0.46, 0.69, 1.14, 2.76],
    [0, 0.72, 1.09, 2.73],
    [0.42, 0.71, 1.14, 2.74],
    [0.78, 0.655, 1.29, 2.78],
    [1.12, 0.67, 1.34, 2.81],
    [1.42, 0.51, 1.44, 2.65],
    [1.59, 0.26, 1.65, 2.41],
    [1.65, 0.01, 1.96, 2.03],
  ];
  const hide = new T.LatheGeometry(
    profile.map(([z, w]) => new T.Vector2(w, z)),
    32,
  ).rotateX(Math.PI / 2);
  const points = hide.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const [, width, low, high] = profile[i % profile.length];
    const h = points.getY(i) / width;
    points.setY(i, (low + high + (high - low) * h) * 0.5);
    if (goat) points.setX(i, points.getX(i) * 0.85);
  }
  hide.computeVertexNormals();
  torso.add(hide, coat);
  const colors = torso.pieces[0].attributes.color;
  const positions = torso.pieces[0].attributes.position;
  for (let i = 0; i < colors.count; i++) {
    const y = positions.getY(i),
      z = positions.getZ(i);
    const shade =
      0.68 +
      0.4 * T.MathUtils.smoothstep(y, 1.15, 2.8) +
      0.036 * Math.sin(8 * z + 3 * y);
    colors.setXYZ(
      i,
      colors.getX(i) * shade,
      colors.getY(i) * shade,
      colors.getZ(i) * shade,
    );
  }
  if (cow) torso.oval(leg, 0, 1.95, -1.5, 0.14, 0.68, 0.275, -0.52);
  if (wool) {
    // Follow the changing girth so the fleece extends across the haunches.
    for (let row = 0; row < 19; row++) {
      const z = -1.36 + row * 0.163;
      const next = profile.findIndex(section => section[0] > z);
      const a = profile[next - 1],
        b = profile[next];
      const at = (i: number) =>
        T.MathUtils.lerp(a[i], b[i], (z - a[0]) / (b[0] - a[0]));
      const w = at(1),
        h = (at(3) - at(2)) / 2;
      const n = Math.ceil(31 * w);
      for (let i = 0; i < n; i++) {
        const angle =
          ((i + row * 0.47 + 0.16 * Math.sin(row * 7 + i * 31)) * Math.PI * 2) /
          n;
        const r = 0.132 + 0.014 * Math.cos(row * 13 + i * 27);
        torso.add(
          new T.SphereGeometry(r, 8, 6),
          i % 5 ? coat : 0xdbc9ab,
          w * Math.sin(angle),
          at(2) + h * (1 + Math.cos(angle)),
          z + 0.032 * Math.cos(i * 13 + row),
        );
      }
    }
  }
  torso.line(
    coat,
    0.064,
    [0, 2.37, 1.5],
    [0.09, 1.98, 1.73],
    [0.12, cow ? 1.06 : 1.76, 1.7],
  );
  torso.oval(
    cow ? dark : coat,
    0.12,
    cow ? 0.94 : 1.74,
    1.69,
    0.093,
    0.23,
    0.103,
  );
  const trunk = torso.mesh();
  root.add(trunk);
  const face = new Parts();
  face.oval(coat, 0, 0, 0, 0.4, 0.49, 0.46);
  face.oval(cow ? 0xb06c48 : coat, 0, 0.025, -0.36, 0.24, 0.34, 0.18, -0.46);
  face.oval(goat ? leg : coat, 0, -0.21, -0.32, 0.306, 0.32, 0.484, -0.43);
  face.oval(
    cow ? 0xc68d67 : 0xd9bb99,
    0,
    -0.365,
    -0.612,
    0.294,
    0.209,
    0.179,
    -0.32,
  );
  face.oval(cow ? 0x50332b : dark, 0, -0.39, -0.67, 0.277, 0.17, 0.155, -0.23);
  face.oval(leg, 0, -0.51, -0.568, 0.207, 0.105, 0.165);
  if (goat) face.oval(dark, 0, -0.61, -0.42, 0.1, 0.24, 0.108);
  for (const side of [-1, 1]) {
    face.oval(
      leg,
      side * 0.316,
      0.105,
      -0.238,
      0.085,
      0.052,
      0.136,
      -0.15,
      side * 0.18,
    );
    face.oval(0x211714, side * 0.365, 0.024, -0.269, 0.042, 0.054, 0.065);
    face.oval(dark, side * 0.126, -0.36, -0.795, 0.062, 0.04, 0.033);
    face.oval(dark, side * 0.321, 0.023, -0.245, 0.067, 0.076, 0.081);
    face.oval(ivory, side * 0.361, 0.055, -0.296, 0.016, 0.016, 0.016);
    face.oval(
      coat,
      side * 0.515,
      0.147,
      0.052,
      0.29,
      0.104,
      0.14,
      0,
      side * (goat ? -0.58 : 0.22),
    );
    face.oval(
      0x9d6556,
      side * 0.53,
      0.15,
      -0.027,
      0.211,
      0.062,
      0.068,
      0,
      side * (goat ? -0.58 : 0.22),
    );
    if (kind === "lamb" || kind === "calf") continue;
    const path = new T.CatmullRomCurve3(
      (ram
        ? [
            [0.26, 0.34, 0],
            [0.53, 0.39, 0.25],
            [0.57, -0.08, 0.34],
            [0.55, -0.25, 0],
            [0.55, 0.04, -0.14],
          ]
        : goat
          ? [
              [0.17, 0.31, 0],
              [0.21, 0.67, 0.19],
              [0.27, 0.79, 0.52],
            ]
          : [
              [0.26, 0.27, 0.03],
              [0.59, 0.31, 0.074],
              [0.76, 0.56, 0.036],
            ]
      ).map(([x, y, z]) => new T.Vector3(x * side, y, z)),
    );
    const horn = new T.TubeGeometry(path, 24, ram ? 0.16 : 0.098, 10, false);
    const pos = horn.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const t = Math.floor(j / 11) / 24;
      const v = new T.Vector3()
        .fromBufferAttribute(pos, j)
        .lerp(path.getPointAt(t), t * 0.98);
      pos.setXYZ(j, v.x, v.y, v.z);
    }
    horn.computeVertexNormals();
    face.add(horn, ram ? 0x866341 : ivory);
  }
  const head = face.mesh();
  head.position.set(0, 2.73, -1.94);
  root.add(head);
  const legs: T.Group[] = [];
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const thigh = new Parts(),
        shin = new Parts();
      thigh.oval(
        coat,
        0,
        0.04,
        0,
        0.279,
        0.69,
        end > 0 ? 0.44 : 0.364,
        end > 0 ? 0.24 : -0.06,
      );
      thigh.oval(leg, 0, -0.51, 0, 0.166, 0.53, 0.177, 0.12 * end);
      shin.oval(leg, 0, -0.04, 0, 0.154, 0.18, 0.156);
      shin.oval(leg, 0, -0.407, 0.021, 0.101, 0.41, 0.108, -0.06);
      shin.oval(leg, 0, -0.681, 0.008, 0.12, 0.13, 0.127);
      for (const toe of [-1, 1])
        shin.oval(
          dark,
          toe * 0.067,
          -0.823,
          -0.049,
          0.071,
          0.1,
          0.201,
          -0.12,
          toe * 0.04,
        );
      const limb = new T.Group(),
        ankle = shin.mesh();
      ankle.position.y = -0.859;
      limb.add(thigh.mesh(), ankle);
      limb.position.set(side * 0.413, 1.78, end * 1.057);
      root.add(limb);
      legs.push(limb);
    }
  root.scale.setScalar(
    kind === "bull" ? 1 : kind === "calf" ? 0.73 : ram ? 0.711 : 0.61,
  );
  return {
    root,
    head,
    animate(t: number, walking: boolean) {
      head.rotation.x = 0.05 + 0.044 * Math.sin(t * 1.7);
      head.rotation.y = 0.084 * Math.sin(t * 0.93);
      trunk.scale.x = 1 + 0.009 * Math.sin(t * 2);
      legs.forEach((leg, i) => {
        const phase = t * 6 + (i === 0 || i === 3 ? 0 : Math.PI);
        leg.rotation.x = walking ? 0.24 * Math.sin(phase) : 0;
        leg.children[1].rotation.x = walking
          ? 0.35 * Math.max(0, Math.cos(phase))
          : 0;
      });
    },
  };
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

export function plume() {
  const group = new T.Group();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!,
    fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fill.addColorStop(0, "#fff4df");
  fill.addColorStop(0.5, "#fff4df79");
  fill.addColorStop(1, "#fff4df00");
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  const map = new T.CanvasTexture(canvas);
  const particles = Array.from(
    { length: 24 },
    () =>
      new T.Sprite(
        new T.SpriteMaterial({ map, transparent: true, depthWrite: false }),
      ),
  );
  group.add(...particles);
  return {
    group,
    update(time: number, cloud: boolean) {
      particles.forEach((p, i) => {
        const u = (i / particles.length + time * (cloud ? 0.025 : 0.16)) % 1;
        const size = cloud ? 15 + u * 11 : 0.39 + u * 2.6;
        p.position.set(
          cloud ? Math.sin(i * 4) * 12 : u * 0.52 * Math.sin(7 * u - time),
          u * (cloud ? 6 : 4),
          cloud ? Math.cos(i * 4) * 5 : u * 0.35 * Math.cos(12 * u - time),
        );
        p.material.opacity = cloud ? 0.54 : 0.16 * (1 - u);
        p.scale.setScalar(size);
      });
    },
  };
}

// Representative portions. The local origin is the contact with the wood.
export function portion(kind: "meat" | "fat" | "grain") {
  const parts = new Parts();
  if (kind === "grain") {
    parts.oval(0xe2b664, 0, 0.065, 0, 0.2, 0.08, 0.15);
    for (let i = 0; i < 12; i++)
      parts.oval(
        0xf8dfab,
        0.12 * Math.cos(i * 2.4),
        0.12,
        0.08 * Math.sin(i * 2.4),
        0.03,
        0.024,
        0.03,
      );
  } else {
    const fat = kind === "fat";
    parts.add(
      new T.DodecahedronGeometry(1, 1).scale(0.39, 0.19, 0.27).rotateY(0.22),
      fat ? 0xe3bf86 : 0x91422a,
      0,
      0.17,
      0,
    );
    parts.oval(
      fat ? 0xf3d7a6 : 0xab5533,
      -0.11,
      0.23,
      0,
      0.24,
      0.17,
      0.22,
      0.19,
    );
    parts.oval(0xf0c893, 0.08, 0.31, 0.075, 0.23, 0.058, 0.105, -0.24, -0.21);
  }
  return parts.mesh();
}
