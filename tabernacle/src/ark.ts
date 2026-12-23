import * as T from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const { PI, sin, cos } = Math;
const gold = 0xf4b848,
  light = 0xffda77,
  shadow = 0x99521a;

// All coordinates are cubits. The lid is independent so removing it in study
// mode reveals the tablets without moving any part of the chest.
class Relief {
  pieces: T.BufferGeometry[] = [];
  add(
    g: T.BufferGeometry,
    tint: number,
    center: T.Vector3,
    rotation?: T.Quaternion,
  ) {
    if (rotation) g.applyQuaternion(rotation);
    g.translate(center.x, center.y, center.z);
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    const colors = new Float32Array(g.attributes.position.count * 3);
    const color = new T.Color(tint);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.pieces.push(g);
  }
  box(tint: number, p: T.Vector3, w: number, h: number, d: number, r = 0.009) {
    this.add(new RoundedBoxGeometry(w, h, d, 1, r), tint, p);
  }
  oval(tint: number, p: T.Vector3, w: number, h: number, d: number, bend = 0) {
    this.add(
      new T.SphereGeometry(1, 16, 10).scale(w, h, d).rotateZ(bend),
      tint,
      p,
    );
  }
  wire(tint: number, r: number, ...points: T.Vector3[]) {
    this.add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        points.length * 3,
        r,
        7,
      ),
      tint,
      v(0, 0, 0),
    );
  }
  mesh(material: T.MeshStandardMaterial) {
    const mesh = new T.Mesh(mergeGeometries(this.pieces), material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function chest() {
  const body = new Relief();
  // Gold-plated walls and inner floor. Their thickness is a modeling choice.
  body.box(shadow, v(0, 0.065, 0), 2.5, 0.13, 1.5);
  for (const side of [-1, 1]) {
    body.box(gold, v(0, 0.75, side * 0.705), 2.5, 1.5, 0.09);
    body.box(gold, v(side * 1.205, 0.75, 0), 0.09, 1.5, 1.32);
  }
  // Recessed panels and stepped molding around the chest.
  for (const [height, gauge, thick, tint] of [
    [0.06, 0.08, 0.008, light],
    [0.137, 0.064, 0.014, shadow],
    [0.18, 0.036, 0.018, light],
    [1.29, 0.035, 0.015, light],
    [1.33, 0.05, 0.011, shadow],
    [1.37, 0.024, 0.018, light],
    [1.415, 0.068, 0.012, gold],
    [1.47, 0.055, 0.022, light],
  ]) {
    for (const s of [-1, 1]) {
      body.box(tint, v(0, height, 0.75 * s), 2.5 + thick * 2, gauge, thick * 2);
      body.box(tint, v(1.25 * s, height, 0), thick * 2, gauge, 1.5);
    }
  }
  for (const s of [-1, 1]) {
    for (const lengthwise of [true, false]) {
      const side = (a: number, h: number, o = 0) =>
        lengthwise ? v(a, h, s * (0.75 + o)) : v(s * (1.25 + o), h, a);
      const width = lengthwise ? 2.5 : 1.5;
      const strip = (
        tint: number,
        a: number,
        h: number,
        w: number,
        b: number,
        depth: number,
      ) => {
        body.box(
          tint,
          side(a, h),
          lengthwise ? w : depth,
          b,
          lengthwise ? depth : w,
          0.006,
        );
      };
      for (const [margin, tint] of [
        [0.1, shadow],
        [0.126, light],
        [0.146, gold],
      ]) {
        for (const d of [-1, 1]) {
          strip(
            tint,
            d * (width / 2 - margin),
            0.74,
            0.021,
            1.26 - margin * 2,
            0.022,
          );
          strip(
            tint,
            0,
            0.74 + (0.63 - margin) * d,
            width - 2 * margin,
            0.02,
            0.022,
          );
        }
      }
      for (let i = 0; i < width * 16; i++) {
        const x = -width / 2 + (i + 0.5) / 16;
        body.add(
          new T.OctahedronGeometry(0.023),
          i % 2 ? light : gold,
          side(x, 1.415, 0.012),
        );
      }
    }
    // Four rings at the feet, each embracing a carrying pole.
    for (const end of [-1, 1]) {
      body.box(gold, v(end * 1.2, 0.75, s * 0.704), 0.116, 1.37, 0.118);
      body.box(shadow, v(end * 1.033, 0.26, s * 0.77), 0.135, 0.2, 0.075);
      body.oval(gold, v(end * 1.033, 0.26, s * 0.805), 0.092, 0.092, 0.055);
      body.add(
        new T.TorusGeometry(0.089, 0.024, 10, 30).rotateY(PI / 2),
        light,
        v(end * 1.033, 0.26, s * 0.874),
      );
    }
    const pole = (x: number, r: number, length: number, tint: number) => {
      body.add(
        new T.CylinderGeometry(r, r, length, 20).rotateZ(PI / 2),
        tint,
        v(x, 0.244, 0.874 * s),
      );
    };
    pole(0, 0.048, 4.56, gold);
    for (const end of [-1, 1]) {
      pole(end * 2.25, 0.058, 0.095, light);
      pole(end * 2.19, 0.052, 0.014, shadow);
      pole(end * 2.15, 0.054, 0.015, light);
      body.oval(light, v(end * 2.288, 0.244, s * 0.874), 0.017, 0.057, 0.057);
    }
  }
  return body;
}

// Loft a pleated robe from the bent knees to the shoulders. The bowed human
// figures are an interpretation. Exodus specifies the wings, gaze and pair.
function figure(body: Relief) {
  const robe = new T.PlaneGeometry(1, 1, 56, 8);
  const rows = [
    [1.56, 0.843, 0.332, 0.242],
    [1.62, 0.834, 0.325, 0.238],
    [1.718, 0.829, 0.304, 0.235],
    [1.8, 0.923, 0.201, 0.179],
    [1.925, 0.963, 0.133, 0.139],
    [2.027, 0.933, 0.118, 0.133],
    [2.155, 0.904, 0.121, 0.17],
    [2.26, 0.87, 0.123, 0.187],
    [2.31, 0.862, 0.075, 0.099],
  ];
  const p = robe.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [y, x, w, d] = rows[Math.floor(i / 57)];
    const a = ((i % 57) * 2 * PI) / 56;
    const fold = 0.007 * sin(a * 14 + y * 1.8);
    p.setXYZ(i, x + (w + fold) * cos(a), y, (d + fold) * sin(a));
  }
  robe.computeVertexNormals();
  body.add(robe, gold, v(0, 0, 0));
  body.oval(gold, v(0.826, 2.311, 0), 0.087, 0.12, 0.09, 0.41);
  // Tilt the face down toward the cover.
  const face = (x: number, y: number, z: number) =>
    v(
      0.745 + x * cos(0.57) - y * sin(0.57),
      2.427 + x * sin(0.57) + y * cos(0.57),
      z,
    );
  body.oval(light, face(0, 0, 0), 0.127, 0.166, 0.123, 0.57);
  body.oval(gold, face(0.043, 0.046, 0), 0.14, 0.158, 0.145, 0.57);
  body.oval(gold, face(-0.122, -0.02, 0), 0.025, 0.043, 0.02, 0.25);
  body.wire(
    shadow,
    0.005,
    face(-0.107, -0.081, -0.027),
    face(-0.116, -0.076, 0),
    face(-0.107, -0.081, 0.027),
  );
  for (const s of [-1, 1]) {
    body.oval(gold, v(0.78, 1.677, 0.105 * s), 0.272, 0.09, 0.114, -0.15);
    body.oval(gold, v(0.858, 2.125, 0.18 * s), 0.069, 0.179, 0.065, -0.135);
    body.wire(
      gold,
      0.05,
      v(0.842, 2.082, 0.18 * s),
      v(0.824, 2, 0.191 * s),
      v(0.725, 1.922, 0.17 * s),
      v(0.632, 1.84, 0.132 * s),
    );
    body.oval(light, v(0.593, 1.8, 0.113 * s), 0.084, 0.036, 0.048, 0.69);
    for (let k = 0; k < 4; k++) {
      body.oval(
        gold,
        v(0.551, 1.77, 0.088 * s + 0.014 * k * s),
        0.052,
        0.009,
        0.009,
        0.61,
      );
    }
    body.oval(light, face(0.003, -0.026, 0.12 * s), 0.027, 0.044, 0.016, 0.57);
    body.wire(
      shadow,
      0.005,
      face(-0.121, 0.006, 0.024 * s),
      face(-0.113, -0.002, 0.05 * s),
      face(-0.098, 0.012, 0.075 * s),
    );
    body.wire(
      gold,
      0.009,
      face(-0.123, 0.036, 0.016 * s),
      face(-0.109, 0.041, 0.059 * s),
      face(-0.082, 0.026, 0.085 * s),
    );
    // Swept locks and a narrow fillet.
    for (let k = 0; k < 7; k++) {
      const x = -0.063 + k * 0.033;
      body.wire(
        k % 2 ? gold : light,
        0.0245,
        face(x, 0.113, (0.089 - k * 0.004) * s),
        face(x, 0.05, (0.135 - 0.001 * k * k) * s),
        face(x + 0.012, -0.086, (0.135 - 0.001 * k * k) * s),
        face(x + 0.023, -0.165, (0.126 - 0.001 * k * k) * s),
      );
    }
    body.wire(
      light,
      0.014,
      face(-0.119, 0.072, 0),
      face(-0.084, 0.079, 0.118 * s),
      face(0.087, 0.078, 0.144 * s),
      face(0.173, 0.076, 0),
    );
    wing(body, s);
  }
}

// Two tiers of tapered, individually cambered primary and covert feathers.
// The tips incline over the cover without touching the opposite wings.
function wing(body: Relief, s: number) {
  const root = v(0.932, 2.224, 0.126 * s);
  body.wire(
    gold,
    0.054,
    root,
    v(1.129, 2.48, 0.251 * s),
    v(1.128, 2.813, 0.365 * s),
    v(0.809, 3.155, 0.447 * s),
    v(0.447, 3.269, 0.454 * s),
  );
  for (const tier of [0, 1]) {
    const count = tier ? 10 : 14;
    for (let i = 0; i < count; i++) {
      const f = i / (count - 1);
      const base = root.clone().lerp(v(1.09, 2.68, 0.318 * s), f * 0.68);
      const tip = v(
        0.704 - 0.66 * f,
        2.803 + 0.573 * f,
        (0.796 - 0.366 * f) * s,
      );
      const mid = v(
        1.332 - 0.28 * f,
        2.587 + 0.619 * f,
        (0.56 - 0.104 * f) * s,
      );
      const curve = new T.QuadraticBezierCurve3(base, mid, tip);
      const point = (u: number) => {
        const pos = curve.getPoint(tier ? u * 0.67 : u);
        pos.z += tier ? 0.038 * s : 0;
        return pos;
      };
      const geo = new T.PlaneGeometry(1, 1, 8, 14);
      const pos = geo.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const u = Math.floor(j / 9) / 14;
        const a = ((j % 9) * PI) / 4;
        const center = point(u);
        const span = 0.068 * Math.pow(sin(u * PI), 0.4) + 0.003;
        const normal = curve
          .getTangent(tier ? u * 0.67 : u)
          .cross(v(0, 0, s))
          .normalize();
        center.addScaledVector(normal, span * cos(a));
        center.z += s * 0.34 * span * sin(a);
        pos.setXYZ(j, center.x, center.y, center.z);
      }
      geo.computeVertexNormals();
      body.add(geo, i % 3 ? gold : light, v(0, 0, 0));
    }
  }
}

export function ark() {
  const gilding = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.71,
    roughness: 0.315,
  });
  const box = new T.Group();
  box.position.x = -35;
  box.add(chest().mesh(gilding));
  const tablets = new Relief();
  for (const s of [-1, 1])
    tablets.box(0xaca28e, v(0.515 * s, 0.2, 0), 0.979, 0.14, 1.196, 0.036);
  box.add(
    tablets.mesh(
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    ),
  );

  const cover = new T.Group();
  cover.position.x = -35;
  const lid = new Relief();
  lid.box(gold, v(0, 1.536, 0), 2.5, 0.072, 1.5, 0.013);
  lid.box(light, v(0, 1.572, 0), 2.493, 0.008, 1.493, 0.003);
  const cherub = new Relief();
  figure(cherub);
  const first = mergeGeometries(cherub.pieces);
  lid.pieces.push(first, first.clone().rotateY(PI));
  cover.add(lid.mesh(gilding));
  return { "ark-of-the-covenant": box, "atonement-cover": cover };
}
