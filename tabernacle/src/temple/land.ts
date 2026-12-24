import * as T from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { noise, randomSequence, sky } from "../desert.js";

const { smoothstep, lerp, clamp } = T.MathUtils;
export const sunlight = new T.Vector3(62, 50, 36);

// The temple stood on the hill north of the City of David. To the east the
// Kidron valley lies between it and the Mount of Olives. The slopes follow
// the present ridges in outline only.
const away = (v: number, a: number, b: number) => Math.max(a - v, v - b, 0);
export function relief(x: number, z: number) {
  const top = z < 210 ? 0 : -(z - 210) * 0.2;
  const half = lerp(142, 58, smoothstep(z, 180, 250));
  const middle = lerp(11, 24, smoothstep(z, 180, 300));
  const east = x > middle;
  const d = Math.max(0, Math.abs(x - middle) - half);
  const bed = east ? -58 - 0.1 * Math.max(0, z) : -34 - 0.13 * Math.max(0, z);
  let h = lerp(top, Math.min(top, bed), smoothstep(d, 0, east ? 105 : 120));
  if (east) h += 118 * smoothstep(x - 265 - 0.12 * z, 0, 230);
  else h += 62 * smoothstep(-x - 250, 0, 170);
  h += 40 * smoothstep(z, 480, 760) + 22 * smoothstep(-z, 150, 420);
  const rough = noise(x / 34, z / 34) - 0.5,
    broad = noise(x / 120 + 9, z / 120) - 0.5;
  const wild = Math.max(
    smoothstep(Math.hypot(away(x, -136, 158), away(z, -100, 204)), 2, 60),
    0,
  );
  h += wild * (rough * 9 + broad * 30 * smoothstep(d, 20, 160));
  // Level ground for the courts, and a lower terrace for the palace.
  const court = Math.hypot(away(x, -134, 156), away(z, -98, 109));
  const terrace = Math.hypot(away(x, -116, 112), away(z, 104, 204));
  h = lerp(-4, h, smoothstep(terrace, 0, 14));
  // Keep the soil well under the paving that covers it.
  const under = (x0: number, x1: number, z0: number, z1: number) =>
    smoothstep(Math.min(x - x0, x1 - x, z - z0, z1 - z), 2, 7);
  return (
    lerp(-0.12, h, smoothstep(court, 0, 9)) -
    1.5 * Math.max(under(-131, 153, -95, 107), under(-116, 112, 107, 203))
  );
}

function ground() {
  const n = 250;
  const g = new T.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2);
  const { position: p, uv } = g.attributes;
  const color = new Float32Array(p.count * 3);
  const soil = new T.Color(0xb08a5a),
    grass = new T.Color(0x747a41),
    rock = new T.Color(0xc9b893),
    c = new T.Color();
  const span = (u: number) => 330 * u + 160 * u ** 3 + 560 * u ** 9;
  for (let i = 0; i < p.count; i++) {
    const x = span(p.getX(i)) + 14,
      z = span(p.getZ(i)) + 60;
    const h = relief(x, z);
    const a = noise(x / 27, z / 23),
      b = noise(x / 6, z / 6);
    const slope = Math.hypot(relief(x + 3, z) - h, relief(x, z + 3) - h) / 3;
    // Dry walls hold terraces on the slopes.
    const band = Math.abs(((h / 5.5 + 0.4 * a) % 1) + 1) % 1;
    const terrace = smoothstep(slope, 0.12, 0.3) * smoothstep(band, 0.78, 0.92);
    c.copy(soil)
      .lerp(grass, clamp(0.95 * a + 0.35 * b - 0.18, 0, 0.82))
      .lerp(rock, clamp(terrace * 0.3 + 0.35 * smoothstep(b, 0.72, 1), 0, 0.85))
      .multiplyScalar(
        0.72 +
          0.3 * b +
          0.14 * a -
          0.12 * terrace * smoothstep(band, 0.9, 0.98),
      );
    c.toArray(color, i * 3);
    p.setXYZ(i, x, h, z);
    uv.setXY(i, x / 11, z / 11);
  }
  g.setAttribute("color", new T.BufferAttribute(color, 3));
  g.computeVertexNormals();
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const random = randomSequence(7);
  for (let i = 0; i < size * size; i++) {
    const x = i % size,
      y = Math.floor(i / size);
    const v =
      196 + 34 * (noise(x / 4, y / 4, 64) - 0.5) + 40 * (random() - 0.5);
    data.set([v, v, v, 255], i * 4);
  }
  const map = new T.DataTexture(data, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, map }),
  );
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  return mesh;
}

// Paint each part of a small model before joining it.
function tinted(
  g: T.BufferGeometry,
  color: number,
  shade?: (y: number) => number,
) {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute("uv");
  const c = new T.Color(color);
  const p = out.attributes.position;
  const rgb = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = shade ? shade(p.getY(i)) : 1;
    rgb.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  out.setAttribute("color", new T.BufferAttribute(rgb, 3));
  return out;
}
function dwelling() {
  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    c: number,
  ) => tinted(new T.BoxGeometry(w, h, d).translate(x, y, z), c);
  const wall = 0xffffff,
    dark = 0x2a2018;
  const parts = [
    box(10, 7, 9, 0, 3.5, 0, wall),
    box(4.6, 5, 5, -2.4, 9, -1.8, wall),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      box(10.3, 1.1, 0.5, 0, 7.4, s * 4.4, wall),
      box(0.5, 1.1, 9.3, s * 4.9, 7.4, 0, wall),
    );
    parts.push(box(4.8, 0.7, 0.4, -2.4, 11.7, -1.8 + s * 2.4, wall));
  }
  parts.push(
    box(1.7, 3.6, 0.12, 1.6, 1.8, 4.53, dark),
    box(0.8, 1, 0.12, -2.4, 4.8, 4.53, dark),
  );
  parts.push(
    box(0.12, 1, 0.8, 5.03, 4.9, 1.2, dark),
    box(0.12, 1, 0.8, 5.03, 4.9, -2, dark),
  );
  parts.push(
    box(0.12, 1, 0.8, -5.03, 4.9, 0, dark),
    box(0.8, 1, 0.12, 0, 4.9, -4.53, dark),
  );
  for (let i = -4; i <= 4; i++)
    parts.push(box(0.3, 0.3, 0.6, i * 1.05, 6.6, 4.6, 0x7a5233));
  return mergeGeometries(parts);
}
function olive() {
  const random = randomSequence(33);
  const parts = [
    tinted(
      new T.CylinderGeometry(0.35, 0.6, 1.8, 7).translate(0, 0.9, 0),
      0x6d5740,
    ),
  ];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = i ? 1.5 : 0;
    const g = new T.IcosahedronGeometry(1.5 + 0.5 * random(), 1);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const k =
        0.8 +
        0.45 * noise(p.getX(j) * 3 + i * 7, p.getZ(j) * 3 + p.getY(j) * 2);
      p.setXYZ(j, p.getX(j) * k, p.getY(j) * k, p.getZ(j) * k);
    }
    g.translate(r * Math.cos(a), 2.9 + 1.3 * random(), r * Math.sin(a));
    g.computeVertexNormals();
    parts.push(tinted(g, 0x7d8a55, y => 0.45 + 0.17 * (y - 2)));
  }
  return mergeGeometries(parts);
}
function cypress() {
  const g = new T.ConeGeometry(1.25, 11, 11, 9).translate(0, 6.4, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k =
      0.75 + 0.55 * noise(p.getX(i) * 4 + 3, p.getY(i) * 1.6 + p.getZ(i) * 3);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return mergeGeometries([
    tinted(g, 0x41562f, y => 0.5 + 0.055 * y),
    tinted(
      new T.CylinderGeometry(0.22, 0.3, 1.4, 6).translate(0, 0.7, 0),
      0x5e4a35,
    ),
  ]);
}

type Placed = {
  x: number;
  z: number;
  y?: number;
  turn: number;
  size: number;
  tint: T.Color;
  tall?: number;
};
function scatter(g: T.BufferGeometry, list: Placed[], shadow = true) {
  const mesh = new T.InstancedMesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
    list.length,
  );
  const o = new T.Object3D();
  list.forEach(({ x, z, y, turn, size, tint, tall }, i) => {
    o.position.set(x, y ?? relief(x, z) - 0.15 * size, z);
    o.rotation.y = turn;
    o.scale.set(size, size * (tall ?? 1), size);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, tint);
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  return mesh;
}

function city() {
  const random = randomSequence(91);
  const homes: Placed[] = [];
  const pale = new T.Color(0xdcc9a4),
    warm = new T.Color(0xb99a6d);
  const tint = () =>
    pale
      .clone()
      .lerp(warm, random())
      .multiplyScalar(0.86 + 0.2 * random());
  // Terraced houses crowd the ridge of the City of David.
  for (let z = 228; z < 520; z += 11.5)
    for (let x = -46; x < 92; x += 12.2) {
      if (random() < 0.12) continue;
      const px = x + (random() - 0.5) * 3.4,
        pz = z + (random() - 0.5) * 3;
      if (Math.abs(px - 24) > 60 - (z - 228) * 0.05) continue;
      const lows = [
        [-5, -5],
        [5, -5],
        [-5, 5],
        [5, 5],
      ].map(([a, b]) => relief(px + a, pz + b));
      homes.push({
        x: px,
        z: pz,
        y:
          Math.min(...lows) -
          0.2 +
          0.25 * (Math.max(...lows) - Math.min(...lows)),
        turn: (Math.round(random() * 3) * Math.PI) / 2 + (random() - 0.5) * 0.2,
        size: 0.85 + 0.35 * random(),
        tall: 0.9 + 0.4 * random(),
        tint: tint(),
      });
    }
  // A few farms on the slopes.
  for (let i = 0; i < 26; i++) {
    const x = 330 + 130 * random(),
      z = -180 + 460 * random();
    homes.push({
      x,
      z,
      turn: random() * 6,
      size: 0.8 + 0.3 * random(),
      tint: tint(),
    });
  }
  return scatter(dwelling(), homes);
}
function ramparts() {
  // The wall around the City of David joins the terrace of the palace.
  const stops = [
    [-74, 206],
    [-46, 232],
    [-44, 330],
    [-40, 440],
    [-10, 540],
    [30, 552],
    [66, 520],
    [84, 420],
    [92, 320],
    [92, 236],
    [106, 206],
  ].map(([x, z]) => new T.Vector3(x, 0, z));
  const parts: T.BufferGeometry[] = [];
  const box = (
    w: number,
    h: number,
    d: number,
    at: T.Vector3,
    turn: number,
  ) => {
    const y = relief(at.x, at.z) - 5;
    parts.push(
      tinted(
        new T.BoxGeometry(w, h, d)
          .rotateY(turn)
          .translate(at.x, y + h / 2, at.z),
        0xcdb98f,
        v => 0.82 + 0.2 * smoothstep(v - y, 2, h),
      ),
    );
  };
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i],
      b = stops[i + 1];
    const n = Math.ceil(a.distanceTo(b) / 9);
    const turn = Math.atan2(b.x - a.x, b.z - a.z);
    for (let k = 0; k < n; k++) {
      const at = a.clone().lerp(b, (k + 0.5) / n);
      box(3.4, 16, a.distanceTo(b) / n + 0.8, at, turn);
      box(1.2, 18, 4.2, at, turn);
    }
    box(9, 22, 9, a, turn);
  }
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.raycast = () => {};
  return mesh;
}
function grove() {
  const random = randomSequence(404);
  const olives: Placed[] = [],
    pines: Placed[] = [];
  const pale = new T.Color(0xffffff),
    deep = new T.Color(0x9aa77a);
  for (let i = 0; i < 1500 && olives.length < 520; i++) {
    const x = -420 + 960 * random(),
      z = -330 + 820 * random();
    const court = Math.hypot(away(x, -136, 158), away(z, -100, 206));
    const town = z > 200 && x > -62 && x < 112;
    if (court < 9 || town) continue;
    const onOlives = x > 280 ? 1 : 0.42;
    if (random() > onOlives || noise(x / 40, z / 40) < 0.34) continue;
    olives.push({
      x,
      z,
      turn: random() * 6,
      size: 0.95 + 0.85 * random(),
      tint: pale.clone().lerp(deep, random()),
    });
  }
  for (let i = 0; i < 70; i++) {
    const x = -330 + 760 * random(),
      z = -260 + 420 * random();
    if (Math.hypot(away(x, -136, 158), away(z, -100, 206)) < 7) continue;
    pines.push({
      x,
      z,
      turn: random() * 6,
      size: 0.9 + 0.7 * random(),
      tint: pale.clone().lerp(deep, random()),
    });
  }
  const group = new T.Group();
  group.add(scatter(olive(), olives), scatter(cypress(), pines));
  return group;
}

export function land(scene: T.Scene, paving: T.MeshStandardMaterial) {
  const group = new T.Group();
  const floor = (
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    y: number,
    tint: number,
  ) => {
    const g = new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, p.getX(i) / 14, p.getZ(i) / 14);
    const mat = paving.clone();
    mat.color.setHex(tint);
    const mesh = new T.Mesh(g, mat);
    mesh.receiveShadow = true;
    mesh.raycast = () => {};
    group.add(mesh);
  };
  // The great court surrounds the inner court without passing under it.
  floor(-131, 153, -95, -54, 0, 0xfff3dc);
  floor(-131, 153, 54, 107, 0, 0xfff3dc);
  floor(-131, -92, -54, 54, 0, 0xfff3dc);
  floor(104, 153, -54, 54, 0, 0xfff3dc);
  floor(-92, 104, -54, 54, 0, 0xffffff);
  floor(-116, 112, 107, 203, -3.95, 0xd8ccb4);
  group.add(ground(), city(), ramparts(), grove());
  scene.add(group);
  const update = sky(scene, sunlight, "#e8eae2");
  (scene.fog as T.FogExp2).density = 0.00085;
  return { group, update };
}
