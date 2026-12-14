import * as T from "three/webgpu";
import { Model } from "./structures.js";

type Point = [number, number, number];
type Surface = T.MeshStandardMaterial;
const { sin, cos, PI } = Math;
const up = new T.Vector3(0, 1, 0);

// The same hand-worked finish spans the overlay and the solid fittings.
// Combine a mottled surface with fine flecks in a seamless, repeatable tile.
function grain() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  let seed = 47;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x * PI * 2) / size,
        v = (y * PI * 2) / size;
      const hammered =
        sin(u * 14 + sin(v * 7)) * cos(v * 13 + cos(u * 11)) +
        sin(u * 4 + cos(v * 2));
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const shade = Math.round(
        210 + 10 * hammered + 39 * (seed / 2 ** 32 - 0.5),
      );
      const k = (x + size * y) * 4;
      data[k] = data[k + 1] = data[k + 2] = shade;
      data[k + 3] = 255;
    }
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
function materials() {
  const map = grain();
  const metal = (color: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness: 0.78, roughness });
  const bright = metal(0xffdb81, 0.24);
  const gold = metal(0xeeb04d, 0.4);
  gold.map = map;
  gold.roughnessMap = map;
  gold.bumpMap = map;
  gold.bumpScale = 0.002;
  const shadow = metal(0xb77329, 0.46);
  const petal = metal(0xffcf5a, 0.31);
  petal.side = T.DoubleSide;
  return { bright, gold, shadow, petal };
}
type Metals = ReturnType<typeof materials>;

function turned(
  m: Model,
  surface: Surface,
  at: Point,
  profile: [number, number][],
  sides = 32,
  rotation?: T.Quaternion,
) {
  const geometry = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    sides,
  );
  m.add(surface, geometry, at, rotation);
}
function ring(
  m: Model,
  surface: Surface,
  at: Point,
  radius: number,
  tube: number,
  axis: "x" | "y" | "z" = "y",
) {
  const geo = new T.TorusGeometry(radius, tube, 6, 24);
  if (axis === "y") geo.rotateX(PI / 2);
  if (axis === "x") geo.rotateY(PI / 2);
  m.add(surface, geo, at);
}

function blossom(
  m: Model,
  p: Metals,
  point: T.Vector3,
  direction: T.Vector3,
  radius = 1,
) {
  const at = point.toArray();

  const tilt = new T.Quaternion().setFromUnitVectors(up, direction);
  // Almond cups, rounded knobs and five spreading petals.
  turned(
    m,
    p.gold,
    at,
    [
      [0.03, -0.114],
      [0.056, -0.081],
      [0.062, -0.059],
      [0.049, -0.035],
      [0.068, -0.01],
      [0.078, 0.034],
      [0.033, 0.055],
    ],
    16,
    tilt,
  );
  turned(
    m,
    p.bright,
    at,
    [
      [0.032, -0.119],
      [0.048, -0.113],
      [0.048, -0.099],
      [0.036, -0.09],
    ],
    16,
    tilt,
  );
  const flower = new T.LatheGeometry(
    [
      new T.Vector2(0.041, -0.032),
      new T.Vector2(0.066, -0.016),
      new T.Vector2(0.083, 0.016),
      new T.Vector2(0.092, 0.083),
    ],
    30,
  );
  const vertices = flower.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    const lobe = 0.5 + 0.5 * cos(5 * Math.atan2(x, z));
    if (vertices.getY(i) > 0.06)
      vertices.setXYZ(
        i,
        x * (0.83 + 0.3 * lobe),
        0.018 + 0.071 * lobe,
        z * (0.83 + 0.3 * lobe),
      );
  }
  flower.scale(radius, 1, radius);
  flower.computeVertexNormals();
  m.add(p.petal, flower, at, tilt);
}

function lampstand(p: Metals) {
  const m = new Model();
  const wick = new T.MeshStandardMaterial({ color: 0x47251c });
  turned(
    m,
    p.gold,
    [0, 0, 0],
    [
      [0, 0],
      [0.43, 0],
      [0.43, 0.068],
      [0.39, 0.09],
      [0.392, 0.157],
      [0.343, 0.18],
      [0.32, 0.22],
      [0.297, 0.24],
      [0.255, 0.252],
      [0.18, 0.294],
      [0.142, 0.35],
      [0.118, 0.428],
      [0.141, 0.481],
      [0.137, 0.51],
      [0.082, 0.56],
      [0.068, 1.52],
      [0.045, 2.736],
      [0, 2.736],
    ],
    48,
  );
  for (const [radius, y] of [
    [0.421, 0.053],
    [0.393, 0.14],
    [0.333, 0.194],
    [0.277, 0.245],
    [0.126, 0.39],
    [0.135, 0.479],
  ]) {
    ring(m, p.bright, [0, y, 0], radius, 0.013);
  }
  for (let j = 0; j < 26; j++) {
    const a = (2 * PI * j) / 26;
    m.add(p.bright, new T.SphereGeometry(0.027, 8, 6).scale(1, 1.2, 1), [
      0.389 * sin(a),
      0.106,
      0.389 * cos(a),
    ]);
  }
  // Heights and curved branch profiles are choices for this reconstruction.
  for (const y of [0.784, 1.171, 1.558, 2.51])
    blossom(m, p, new T.Vector3(0, y, 0), up, 1.25);
  for (let tier = 1; tier <= 3; tier++) {
    const start = 2.108 - 0.387 * tier;
    m.add(p.gold, new T.SphereGeometry(0.105, 16, 10).scale(1, 0.88, 1), [
      0,
      start,
      0,
    ]);
    for (const sign of [-1, 1]) {
      const x = sign * tier * 0.375;
      const sweep = new T.CubicBezierCurve3(
        new T.Vector3(0, start, 0),
        new T.Vector3(x * 0.66, start + 0.07, 0),
        new T.Vector3(x, start + 0.28, 0),
        new T.Vector3(x, 2.726, 0),
      );
      m.add(p.gold, new T.TubeGeometry(sweep, 38, 0.038, 12), [0, 0, 0]);
      for (const fraction of [0.29, 0.57, 0.85])
        blossom(m, p, sweep.getPointAt(fraction), sweep.getTangentAt(fraction));
    }
  }
  const oil = new T.MeshStandardMaterial({
    color: 0x632403,
    roughness: 0.2,
    emissive: 0xf58611,
    emissiveIntensity: 0.34,
  });
  for (let lamp = -3; lamp <= 3; lamp++) {
    const x = lamp * 0.375;
    turned(
      m,
      p.gold,
      [x, 2.667, 0],
      [
        [0.038, 0],
        [0.076, 0.045],
        [0.064, 0.094],
        [0.11, 0.117],
        [0.147, 0.149],
        [0.151, 0.186],
        [0.159, 0.214],
        [0.14, 0.214],
        [0.129, 0.197],
        [0.108, 0.167],
        [0, 0.151],
      ],
    );
    ring(m, p.bright, [x, 2.777, 0], 0.082, 0.011);
    ring(m, p.bright, [x, 2.876, 0], 0.151, 0.009);
    m.rod(oil, [x, 2.847, 0], [x, 2.858, 0], 0.127, 0.129, 24);
    m.rod(wick, [x, 2.853, -0.067], [x, 2.909, -0.085], 0.011);
  }
  // Tongs rest across the darkened center of a wick tray.
  turned(
    m,
    p.shadow,
    [0, 0.027, -0.617],
    [
      [0, -0.026],
      [0.144, -0.026],
      [0.208, 0.035],
      [0.207, 0.048],
      [0.188, 0.048],
      [0.134, 0],
      [0, 0],
    ],
  );
  ring(m, p.bright, [0, 0.073, -0.617], 0.205, 0.007);
  for (const s of [-1, 1]) {
    m.rod(
      p.bright,
      [-0.256, 0.081, -0.617 + s * 0.014],
      [0.247, 0.081, -0.617 + s * 0.057],
      0.012,
      0.008,
    );
    m.box(p.gold, [0.247, 0.081, -0.617 + s * 0.057], [0.056, 0.022, 0.039]);
  }
  ring(m, p.bright, [-0.265, 0.081, -0.617], 0.019, 0.009);
  const base = m.finish(-20);
  base.position.z = 3;
  // Present the seven flames toward the entrance and the center aisle.
  base.rotation.y = -0.92;
  const flameShape = new T.LatheGeometry(
    [
      [0, 0],
      [0.023, 0.011],
      [0.036, 0.049],
      [0.028, 0.087],
      [0.016, 0.133],
      [0, 0.192],
    ].map(([r, y]) => new T.Vector2(r, y)),
    12,
  );
  const positions = flameShape.attributes.position;
  const colors = [];
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    positions.setX(i, positions.getX(i) + 0.021 * (y / 0.192) ** 2);
    colors.push(
      1,
      0.42 + 0.54 * sin(PI * (y / 0.192) ** 0.6),
      0.05 + 0.5 * sin(PI * (y / 0.192) ** 0.6),
    );
  }
  flameShape.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const luminous = new T.MeshBasicMaterial({ vertexColors: true });
  const canvas = document.createElement("canvas");
  canvas.height = canvas.width = 64;
  const context = canvas.getContext("2d")!;
  const fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#ffbf35ce");
  fade.addColorStop(0.35, "#ff8d2234");
  fade.addColorStop(1, "#fb620100");
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  for (let j = -3; j <= 3; j++) {
    const flame = new T.Mesh(flameShape, luminous);
    flame.name = "flame";
    flame.position.set(j * 0.375, 2.898, -0.085);
    const halo = new T.Sprite(glow);
    halo.position.y = 0.059;
    halo.scale.set(0.56, 0.66, 1);
    halo.raycast = () => {};
    flame.add(halo);
    base.add(flame);
  }
  return base;
}

export function flicker(lamp: T.Group, elapsed: number) {
  lamp.children.forEach((part, i) => {
    if (part.name !== "flame") return;
    part.rotation.z =
      0.125 * sin(elapsed * 7 + i) + 0.055 * sin(elapsed * 19 - 3 * i);
    part.scale.y =
      1 + 0.096 * sin(elapsed * 9 - 4 * i) + 0.06 * cos(elapsed * 13 + i);
  });
}

function edging(
  m: Model,
  p: Metals,
  x: number,
  z: number,
  bottom: number,
  height: number,
) {
  const y = bottom + height / 2;
  m.box(p.gold, [0, y, 0], [2 * x, height, 2 * z]);
  for (const sign of [-1, 1]) {
    for (const h of [bottom + 0.012, bottom + height - 0.012]) {
      m.rod(p.bright, [-x, h, sign * z], [x, h, sign * z], 0.015);
      m.rod(p.bright, [sign * x, h, -z], [sign * x, h, z], 0.015);
    }
    m.rod(p.shadow, [-x, y, sign * z], [x, y, sign * z], 0.009);
    m.rod(p.shadow, [sign * x, y, -z], [sign * x, y, z], 0.009);
  }
}
function poles(
  m: Model,
  p: Metals,
  x: number,
  z: number,
  y: number,
  span: number,
) {
  for (const sign of [-1, 1]) {
    m.rod(p.gold, [-span, y, sign * z], [span, y, sign * z], 0.04, 0.04, 16);
    for (const tip of [-span, span]) {
      m.add(p.bright, new T.SphereGeometry(0.046, 12, 8), [tip, y, sign * z]);
    }
    for (const offset of x === 0 ? [0] : [-x, x]) {
      m.box(
        p.shadow,
        [offset, y + 0.048, sign * (z - 0.098)],
        [0.071, 0.102, 0.08],
      );
      ring(m, p.bright, [offset, y + 0.016, sign * z], 0.08, 0.021, "x");
    }
  }
}

function altar(p: Metals) {
  const m = new Model();
  m.box(p.gold, [0, 0.99, 0], [0.95, 1.9, 0.95]);
  edging(m, p, 0.5, 0.5, 0, 0.155);
  edging(m, p, 0.5, 0.5, 1.845, 0.155);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      // The four integral horns lean out slightly from the top corners.
      m.box(p.bright, [s * 0.453, 1, t * 0.453], [0.076, 1.76, 0.076]);
      const horn = new T.QuadraticBezierCurve3(
        new T.Vector3(s * 0.407, 1.979, t * 0.407),
        new T.Vector3(s * 0.481, 2.075, t * 0.481),
        new T.Vector3(s * 0.484, 2.259, t * 0.484),
      );
      for (let i = 0; i < 6; i++) {
        const r = (n: number) => 0.091 * (1 - n / 6) ** 0.8 + 0.004;
        m.rod(
          p.gold,
          horn.getPoint(i / 6).toArray(),
          horn.getPoint((i + 1) / 6).toArray(),
          r(i),
          r(i + 1),
          12,
        );
      }
    }
    for (const h of [0.21, 1.79]) {
      m.box(p.shadow, [0, h, s * 0.474], [0.823, 0.023, 0.011]);
      m.box(p.shadow, [s * 0.474, h, 0], [0.011, 0.023, 0.823]);
    }
    for (const u of [-0.391, 0.391]) {
      m.box(p.shadow, [u, 1, s * 0.474], [0.017, 1.578, 0.011]);
      m.box(p.shadow, [s * 0.474, 1, u], [0.011, 1.578, 0.017]);
    }
  }
  poles(m, p, 0, 0.602, 1.682, 0.855);
  // A shallow bed of coals and small grains of aromatic resin.
  const ash = new T.MeshStandardMaterial({ color: 0x3a251a, roughness: 1 });
  const coal = new T.MeshStandardMaterial({
    color: 0x7b3214,
    emissive: 0xfa3a08,
    emissiveIntensity: 0.64,
  });
  const resin = new T.MeshStandardMaterial({
    color: 0xc27a39,
    roughness: 0.58,
  });
  m.rod(ash, [0, 2, 0], [0, 2.017, 0], 0.304, 0.274, 28);
  for (let i = 0; i < 92; i++) {
    const r = 0.273 * Math.sqrt(i / 92);
    const a = i * 2.4;
    const y = 2.022 + (0.3 - r) * 0.12;
    m.add(
      i % 5 === 0 ? coal : ash,
      new T.DodecahedronGeometry(0.041 + 0.01 * sin(i)).scale(1, 0.74, 1),
      [r * sin(a), y, r * cos(a)],
    );
    if (i % 3 === 0)
      m.add(resin, new T.IcosahedronGeometry(0.012 + 0.006 * cos(a)), [
        r * sin(a),
        y + 0.034,
        r * cos(a),
      ]);
  }
  return m.finish(-27);
}

function table(p: Metals) {
  const m = new Model();
  // The apron spans a handbreadth, taking six handbreadths to the cubit.
  edging(m, p, 1, 0.5, 1.5 - 1 / 6, 1 / 6);
  for (const x of [-0.883, 0.883])
    for (const z of [-0.396, 0.396]) {
      turned(
        m,
        p.gold,
        [x, 0, z],
        [
          [0, 0],
          [0.086, 0],
          [0.092, 0.031],
          [0.086, 0.082],
          [0.064, 0.121],
          [0.08, 0.177],
          [0.064, 0.212],
          [0.05, 0.26],
          [0.065, 1.08],
          [0.087, 1.117],
          [0.078, 1.178],
          [0.087, 1.265],
          [0.094, 1.294],
          [0.09, 1.336],
          [0, 1.336],
        ],
        16,
      );
      for (const [y, r] of [
        [0.075, 0.083],
        [0.21, 0.061],
        [1.117, 0.083],
        [1.283, 0.09],
      ])
        ring(m, p.bright, [x, y, z], r, 0.009);
    }
  poles(m, p, 0.88, 0.607, 1.342, 1.476);
  // Pouring vessels and two dishes sit on the same tabletop.
  for (const s of [-1, 1]) {
    const z = s * 0.183;
    const x = -0.803;
    turned(
      m,
      p.gold,
      [x, 1.5, z],
      [
        [0, 0],
        [0.084, 0],
        [0.087, 0.025],
        [0.061, 0.047],
        [0.095, 0.075],
        [0.135, 0.137],
        [0.128, 0.197],
        [0.075, 0.249],
        [0.057, 0.268],
        [0.051, 0.334],
        [0.077, 0.355],
        [0.077, 0.369],
        [0.061, 0.369],
        [0.039, 0.336],
        [0.041, 0.293],
        [0, 0.284],
      ],
    );
    ring(m, p.bright, [x, 1.85, z], 0.069, 0.007);
    ring(m, p.shadow, [x, 1.642, z], 0.134, 0.007);
    const handle = new T.CubicBezierCurve3(
      new T.Vector3(x - 0.044, 1.824, z),
      new T.Vector3(x - 0.196, 1.862, z),
      new T.Vector3(x - 0.192, 1.744, z),
      new T.Vector3(x - 0.1, 1.722, z),
    );
    m.add(p.bright, new T.TubeGeometry(handle, 15, 0.013, 6), [0, 0, 0]);
    turned(
      m,
      p.gold,
      [0.795, 1.5, z],
      [
        [0, 0],
        [0.092, 0],
        [0.096, 0.023],
        [0.07, 0.037],
        [0.098, 0.057],
        [0.139, 0.116],
        [0.147, 0.151],
        [0.136, 0.158],
        [0.126, 0.14],
        [0.108, 0.101],
        [0.076, 0.07],
        [0, 0.057],
      ],
    );
    ring(m, p.bright, [0.795, 1.651, z], 0.144, 0.008);
  }
  for (const x of [-0.31, 0.31]) {
    turned(
      m,
      p.gold,
      [x, 1.5, 0],
      [
        [0, 0],
        [0.23, 0],
        [0.294, 0.031],
        [0.294, 0.046],
        [0.28, 0.046],
        [0.226, 0.023],
        [0, 0.023],
      ],
    );
    ring(m, p.bright, [x, 1.548, 0], 0.29, 0.007);
  }
  const base = m.finish(-20);
  base.position.z = -3;
  return base;
}

function bread(p: Metals) {
  const m = new Model();
  const crust = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.87,
    map: p.gold.map,
    bumpMap: p.gold.bumpMap,
    bumpScale: 0.008,
  });
  const resin = new T.MeshStandardMaterial({ color: 0xf6dfaf, roughness: 0.7 });
  const amber = new T.MeshStandardMaterial({
    color: 0xd3a063,
    roughness: 0.48,
  });
  for (const sign of [-1, 1]) {
    const x = sign * 0.31;
    for (let level = 0; level < 6; level++) {
      // Deliberately uneven loaves, with flecks of toasted crust and pale edges.
      const loaf = new T.SphereGeometry(0.257, 48, 22);
      const v = loaf.attributes.position;
      const shades = [];
      const tone = new T.Color();
      for (let i = 0; i < v.count; i++) {
        const u = v.getX(i) / 0.257,
          w = v.getZ(i) / 0.257,
          h = v.getY(i) / 0.257;
        const angle = Math.atan2(w, u);
        const seed = level * 2.27 + sign * 3.42;
        const bulge =
          1 + 0.024 * sin(5 * angle + seed) + 0.016 * sin(11 * angle + seed);
        const dimple = cos(11 * u + 4 * w + seed) * cos(14 * w + seed);
        const charcoal = sin(45 * u + seed) * sin(31 * w + seed);
        v.setXYZ(
          i,
          u * bulge * 0.257,
          0.052 *
            Math.sign(h) *
            Math.abs(h) ** 0.66 *
            (1 + 0.09 * dimple + 0.04 * charcoal),
          w * bulge * 0.254,
        );
        tone.setHSL(
          0.084 + 0.012 * dimple,
          0.61,
          0.44 + 0.117 * dimple + 0.073 * charcoal + 0.064 * cos(h * 4 + seed),
        );
        shades.push(tone.r, tone.g, tone.b);
      }
      loaf.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
      loaf.computeVertexNormals();
      m.add(crust, loaf, [
        x + 0.013 * sin(13 * level),
        1.575 + 0.102 * level,
        0.009 * cos(level * 4),
      ]);
    }
    // Two small gold bowls of frankincense beside the corresponding stacks.
    const z = -0.36 * sign;
    turned(
      m,
      p.gold,
      [x, 1.5, z],
      [
        [0, 0],
        [0.061, 0],
        [0.09, 0.063],
        [0.082, 0.075],
        [0.071, 0.054],
        [0, 0.025],
      ],
      20,
    );
    for (let i = 0; i < 23; i++) {
      const r = 0.066 * Math.sqrt(i / 23),
        a = i * 2.4;
      m.add(
        i % 3 ? resin : amber,
        new T.IcosahedronGeometry(0.014 + 0.005 * cos(i)),
        [x + r * sin(a), 1.594 - 0.39 * r, z + r * cos(a)],
      );
    }
  }
  const base = m.finish(-20);
  base.position.z = -3;
  return base;
}

export function furniture() {
  const p = materials();
  return {
    lampstand: lampstand(p),
    "incense-altar": altar(p),
    "bread-table": table(p),
    "bread-of-the-presence": bread(p),
  };
}
