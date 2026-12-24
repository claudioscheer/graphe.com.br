import { campLayout, type CampId } from "./camps.js";
import * as T from "three/webgpu";

// Keep the approaches, stones and silhouettes in the same places across visits.
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const values = Float32Array.from({ length: 256 ** 2 }, randomSequence(883));
const { lerp, smoothstep } = T.MathUtils;
export function noise(x: number, z: number, period = 256) {
  const i = Math.floor(x),
    j = Math.floor(z);
  const fx = x - i,
    fz = z - j;
  const a = fx * fx * (3 - 2 * fx),
    b = fz * fz * (3 - 2 * fz);
  const mask = period - 1;
  const row0 = (j & mask) << 8,
    row1 = ((j + 1) & mask) << 8;
  const left = i & mask,
    right = (i + 1) & mask;
  return lerp(
    lerp(values[row0 + left], values[row0 + right], a),
    lerp(values[row1 + left], values[row1 + right], a),
    b,
  );
}

// One tile spans twelve cubits. The vertex colors below carry the larger
// patterns, so the grain stays small at eye level.
function sandTexture() {
  const size = 1024;
  const random = randomSequence(81);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size,
        v = y / size;
      const warp = noise(u * 4, v * 4, 4);
      const flecks = noise(u * 256, v * 256, 256);
      const ripple = Math.sin(Math.PI * 2 * (u * 5 + v * 31 + warp * 1.9));
      const luma =
        171 +
        random() * 46 +
        flecks * 37 +
        ripple * 3 +
        17 * noise(u * 32, v * 32, 32);
      const index = 4 * (x + size * y);
      pixels.data[index] =
        pixels.data[index + 1] =
        pixels.data[index + 2] =
          luma;
      pixels.data[index + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = 0; i < 5100; i++) {
    const x = random() * size,
      y = random() * size,
      r = 0.45 + 3 * random() ** 5;
    ctx.fillStyle = "rgba(65,53,38,.34)";
    ctx.fillRect(x, y, r * 1.5, r);
    ctx.fillStyle = "rgba(255,255,231,.68)";
    ctx.fillRect(x + r * 0.5, y - 0.4, r, 0.6 * r);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export function relief(x: number, z: number) {
  const d = Math.hypot(x, z);
  const rough = noise(x / 11, z / 11);
  const hill = noise(x / 30, z / 30);
  const plains = smoothstep(d, 90, 170) * (rough * 2 + hill * 11 - 3);
  if (d < 145) return plains;
  // Broken, overlapping escarpments around a low wadi. Smaller folds
  // follow the slopes, with a different frequency from the summit line.
  const warp = noise(x / 68 + 17, z / 72);
  const r = d + (warp - 0.5) * 55 + (rough - 0.5) * 8;
  const gorge = Math.abs(noise(x / 45 + hill * 0.24, z / 53) - 0.48) * 2;
  const mass = noise(x / 114 + 16, z / 147 - 7);
  const edge = smoothstep(d, 145, 210);
  const ridge = (radius: number, width: number) =>
    Math.max(0, 1 - Math.abs(radius - r) / width);
  const strata =
    59 * ridge(217, 70) + 110 * ridge(343, 110) + 175 * ridge(510, 180);
  const crest = strata * (0.21 + mass * 0.79 + gorge * 0.45);
  const rubble = (rough - 0.46) * 11 + (hill - 0.5) * 18;
  return plains + edge * Math.max(0, crest + rubble);
}

function valley(camp: T.Vector3[]) {
  const segments = 208;
  const ground = new T.PlaneGeometry(2, 2, segments, segments).rotateX(
    -Math.PI / 2,
  );
  const { position, uv } = ground.attributes;
  const colors = new Float32Array(position.count * 3);
  const sand = new T.Color("#e9c48f"),
    russet = new T.Color("#c09062");
  const stone = new T.Color("#9a6647"),
    shale = new T.Color("#4e3633");
  const temp = new T.Color(),
    ridge = new T.Color();
  // Nonlinear spacing puts most vertices in the near and middle distance.
  const span = (u: number) => 248 * u + 168 * u ** 3 + 374 * u ** 15;
  for (let i = 0; i < position.count; i++) {
    let x = span(position.getX(i)),
      z = span(position.getZ(i));
    // Keep jitter below the shortest grid spacing so quads cannot fold.
    const jitter = smoothstep(Math.hypot(x, z), 100, 300) * 0.61;
    x += jitter * (noise(x, z) - 0.5);
    z += jitter * (noise(z + 20, x) - 0.5);
    const h = relief(x, z);
    const patch = noise(x / 19, z / 17);
    const grit = noise(x / 4, z / 4);
    const path =
      (1 - smoothstep(Math.abs(z + 2 * patch - 1), 2, 7)) *
      smoothstep(x, -11, 10);
    const slope = smoothstep(h, 5, 32);
    temp
      .copy(sand)
      .lerp(russet, 0.14 + 0.59 * patch + 0.14 * grit - 0.29 * path);
    const band = Math.sin(h * 0.43 + x * 0.08 + z * 0.04);
    ridge.copy(stone).lerp(shale, 0.49 * noise(x / 83, z / 64) + 0.12 * band);
    temp
      .lerp(ridge, slope)
      .multiplyScalar(0.9 + grit * 0.2 + slope * (0.24 * band + 0.37 * grit));
    if (h > 5) {
      // Darken gullies behind the rocky spurs, beyond the shadow camera.
      const occlusion = Math.max(
        relief(x + 6, z - 4.5) - h - 4,
        relief(x + 15, z - 11) - h - 11,
      );
      temp.multiplyScalar(1 - 0.67 * smoothstep(occlusion, 0, 12) * slope);
    }
    if (Math.abs(x) < 135 && Math.abs(z) < 125) {
      for (const tent of camp) {
        const dx = x - tent.x + 1.3,
          dz = z - tent.z - 1;
        const r2 = dx * dx + dz * dz;
        if (r2 < 78) temp.multiplyScalar(0.49 + 0.51 * smoothstep(r2, 17, 78));
      }
    }
    temp.toArray(colors, i * 3);
    position.setXYZ(i, x, h, z);
    uv.setXY(i, x / 12, z / 12);
  }
  ground.setAttribute("color", new T.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const map = sandTexture();
  const floor = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      map,
      bumpMap: map,
      bumpScale: 0.027,
    }),
  );
  floor.name = "Wilderness";
  floor.receiveShadow = true;
  return floor;
}

// Two worn paths around the altar. The prints fade independently so they
// read as impressions in sand even after switching to moonlight.
function tracks() {
  const random = randomSequence(155);
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.filter = "blur(3px)";
  for (const [x, y, w, h] of [
    [22, 28, 15, 18],
    [20, 47, 9, 16],
    [23, 68, 12, 17],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const mat = new T.MeshBasicMaterial({
    color: 0x291508,
    map: new T.CanvasTexture(canvas),
    transparent: true,
    opacity: 0.145,
    fog: false,
    depthWrite: false,
  });
  const stamps = new T.InstancedMesh(
    new T.PlaneGeometry(0.41, 0.82).rotateX(-Math.PI / 2),
    mat,
    220,
  );
  stamps.count = 0;
  const foot = new T.Object3D();
  for (const side of [-1, 1]) {
    const route = new T.CatmullRomCurve3([
      new T.Vector3(70, 0, 4 * side),
      new T.Vector3(51, 0, 0.43 * side),
      new T.Vector3(39, 0, 1.15 * side),
      new T.Vector3(25, 0, 4.45 * side),
      new T.Vector3(16, 0, 3 * side),
      new T.Vector3(5, 0, 1.7 * side),
      new T.Vector3(-9, 0, 0.3 * side),
    ]);
    const count = 57 + Math.round(random() * 5);
    for (let i = 0; i < count; i++) {
      if (random() < 0.31) continue;
      const t = (i + random() * 0.31) / count;
      const tangent = route.getTangentAt(t);
      const angle = Math.atan2(-tangent.x, -tangent.z);
      const offset = i % 2 ? 1 : -1;
      route.getPointAt(t, foot.position);
      foot.position.y = 0.013;
      foot.position.z += offset * (0.13 + 0.13 * random());
      foot.rotation.y = angle + (random() - 0.5) * 0.29 - 0.06 * offset;
      foot.scale.set(1, 1, 0.88 + 0.2 * random());
      foot.updateMatrix();
      stamps.setMatrixAt(stamps.count++, foot.matrix);
    }
  }
  return stamps;
}

function rockAndGrass(scene: T.Object3D) {
  const random = randomSequence(946);
  const material = new T.MeshStandardMaterial({ roughness: 1 });
  const shape = new T.IcosahedronGeometry(1, 0);
  const points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const scale = 0.75 + 0.48 * noise(points.getX(i) * 4, points.getZ(i) * 3);
    points.setXYZ(
      i,
      points.getX(i) * scale,
      points.getY(i) * scale,
      points.getZ(i) * scale,
    );
  }
  shape.computeVertexNormals();
  const rocks = new T.InstancedMesh(shape, material, 6800);
  rocks.count = 0;
  rocks.castShadow = rocks.receiveShadow = true;
  const stalks: number[] = [];
  for (let j = 0; j < 46; j++) {
    const a = random() * 2 * Math.PI,
      s = Math.cos(a),
      c = Math.sin(a);
    const r = 0.45 + 0.65 * random();
    stalks.push(
      r * s * 0.28,
      0,
      r * c * 0.28,
      r * s * 0.28 + c * 0.12,
      0,
      r * c * 0.28 - s * 0.12,
      r * s,
      1.75 - r + random() * 0.45,
      r * c,
    );
  }
  const brush = new T.BufferGeometry();
  brush.setAttribute("position", new T.Float32BufferAttribute(stalks, 3));
  brush.computeVertexNormals();
  const grasses = new T.InstancedMesh(
    brush,
    new T.MeshStandardMaterial({ side: T.DoubleSide }),
    380,
  );
  grasses.count = 0;
  grasses.castShadow = true;
  const m = new T.Object3D();
  const dark = new T.Color("#553c31"),
    ochre = new T.Color("#dbac77");
  const color = new T.Color();
  for (let i = 0; i < 825; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 26 + 126 * random();
    const x = radius * Math.cos(angle),
      z = radius * Math.sin(angle);
    if ((Math.abs(z) < 29 && Math.abs(x) < 54) || (Math.abs(z) < 8 && x > 0))
      continue;
    const size = 0.11 + (radius > 87 ? 3.5 : 0.88) * random() ** 3;
    for (let j = 0; j < 8; j++) {
      const a = x + (random() - 0.5) * 6,
        b = z + (random() - 0.5) * 6;
      const scale = size * (j ? 0.1 + 0.68 * random() ** 3 : 1);
      m.position.set(
        a,
        relief(a, b) - scale * 0.17 - 0.21 * smoothstep(radius, 90, 145),
        b,
      );
      m.rotation.set(random() * 0.5, random() * 6, random() * 0.34);
      m.scale.set(
        scale,
        scale * (0.47 + random() * 0.56),
        scale * (0.65 + random()),
      );
      m.updateMatrix();
      rocks.setColorAt(
        rocks.count,
        color.copy(dark).lerp(ochre, random() ** 1.6),
      );
      rocks.setMatrixAt(rocks.count++, m.matrix);
    }
    if (
      random() < 0.38 &&
      grasses.count < grasses.instanceMatrix.count &&
      radius < 140
    ) {
      m.position.set(x + 1, relief(x + 1, z) - 0.08, z);
      m.scale.setScalar(0.24 + 0.6 * random());
      m.updateMatrix();
      grasses.setMatrixAt(grasses.count, m.matrix);
      grasses.setColorAt(
        grasses.count++,
        color.setHSL(0.105 + random() * 0.07, 0.47, 0.08 + random() * 0.2),
      );
    }
  }
  scene.add(rocks, grasses);
  return rocks;
}

// Small groupings suggest the larger camp beyond the explorable court.
// Leave the eastern approach open and the walking area clear.
function encampment(scene: T.Object3D) {
  const random = randomSequence(211);
  const camp: T.Vector3[] = [];
  const positions: number[] = [],
    colors: number[] = [];
  type Point = [number, number, number];
  const color = new T.Color();
  function fabric(a: Point, b: Point, c: Point, d: Point, brightness: number) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const [, height] of [a, b, c, a, c, d]) {
      color.setScalar(
        brightness * (0.24 + 0.76 * smoothstep(height, -0.9, 3.7)),
      );
      colors.push(color.r, color.g, color.b);
    }
  }
  // Suspended dark roofs with a central ridge and a shaded entrance.
  for (let j = 0; j < 10; j++) {
    const x0 = j - 5,
      x1 = x0 + 1;
    const top = (x: number) => 4.65 - 0.59 * Math.abs(Math.sin(x * 0.63));
    const ridge0: Point = [x0, top(x0), 0],
      ridge1: Point = [x1, top(x1), 0];
    const tone = j === 1 || j === 8 ? 1.35 : 1;
    for (const side of [-1, 1]) {
      const edge0: Point = [x0, top(x0) - 1.7, side * 3.5],
        edge1: Point = [x1, top(x1) - 1.7, side * 3.5];
      fabric(ridge0, ridge1, edge1, edge0, tone);
      fabric(
        edge0,
        edge1,
        [x1, -1.1, side * 4.75],
        [x0, -1.1, side * 4.75],
        side === 1 && j >= 4 && j <= 5 ? 0.055 : 0.61 * tone,
      );
    }
  }
  for (const end of [-5, 5]) {
    for (const side of [-1, 1]) {
      fabric(
        [end, 4.65, 0],
        [end, 2.95, side * 3.5],
        [end, -1.1, side * 4.75],
        [end, -1.1, 0],
        0.7,
      );
      fabric(
        [end, 2.95, side * 3.5],
        [end + 0.08, 2.95, side * 3.5],
        [end + 0.08, 0, side * 6],
        [end, 0, side * 6],
        0.6,
      );
    }
  }
  const tent = new T.BufferGeometry();
  tent.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  tent.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  tent.computeVertexNormals();
  const sites = campLayout();
  const tents = new T.InstancedMesh(
    tent,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    sites.length,
  );
  tents.castShadow = tents.receiveShadow = true;
  tents.count = 0;
  const m = new T.Object3D();
  const shade = new T.Color("#4d3021"),
    pale = new T.Color("#cdac7d");
  for (const site of sites) {
    const x = site.x + (random() - 0.5) * 3,
      z = site.z + (random() - 0.5) * 3;
    m.position.set(x, relief(x, z), z);
    camp.push(m.position.clone());
    m.rotation.y = Math.atan2(-x, -z) + (random() - 0.5) * 0.7;
    m.scale.setScalar(0.67 + random() * 0.41);
    m.updateMatrix();
    tents.setMatrixAt(tents.count, m.matrix);
    tents.setColorAt(
      tents.count++,
      color.copy(shade).lerp(pale, random() ** 2),
    );
  }
  scene.add(tents);
  const original = sites.map((_, i) => {
    const color = new T.Color();
    tents.getColorAt(i, color);
    return color;
  });
  function highlight(id?: CampId) {
    sites.forEach((site, i) =>
      tents.setColorAt(i, site.id === id ? new T.Color(0xffbd48) : original[i]),
    );
    tents.instanceColor!.needsUpdate = true;
  }
  return { camp, tents, sites, highlight };
}

export function sky(
  scene: T.Scene,
  sunlight = new T.Vector3(60, 60, -45),
  skyline = "#ffe8c6",
) {
  const random = randomSequence(765);
  const sunDirection = sunlight.clone().normalize();
  const dome = new T.SphereGeometry(1050, 160, 64);
  const positions = dome.attributes.position;
  const night = new Float32Array(positions.count * 3),
    day = new Float32Array(night.length);
  const current = new T.BufferAttribute(new Float32Array(day.length), 3);
  dome.setAttribute("color", current);
  const direction = new T.Vector3(),
    c = new T.Color();
  const horizon = new T.Color(skyline),
    haze = new T.Color("#a9c7db"),
    zenith = new T.Color("#30709d");
  const afterglow = new T.Color("#364362"),
    dark = new T.Color("#030919");
  const sun = new T.Color("#fff3d6");
  for (let i = 0; i < positions.count; i++) {
    direction.fromBufferAttribute(positions, i).normalize();
    const { x, y, z } = direction;
    c.copy(afterglow)
      .lerp(dark, Math.sqrt(smoothstep(y, 0, 0.79)))
      .toArray(night, i * 3);
    const elevation = Math.max(0, y);
    c.copy(horizon).lerp(haze, smoothstep(elevation, -0.05, 0.31));
    c.lerp(zenith, smoothstep(elevation, 0.04, 0.88));
    const cloud =
      noise(x * 12 + y * 35, z * 8) + 0.36 * noise(x * 24 + y * 53, z * 17);
    c.lerp(
      sun,
      0.22 * smoothstep(cloud, 0.76, 1.26) * smoothstep(y, 0.12, 0.35),
    );
    const glow = Math.max(direction.dot(sunDirection), 0);
    c.lerp(sun, 0.64 * glow ** 18 + 0.36 * glow ** 150).toArray(day, i * 3);
  }
  const sky = new T.Mesh(
    dome,
    new T.MeshBasicMaterial({
      side: T.BackSide,
      vertexColors: true,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  const dots: number[] = [],
    starlight: number[] = [];
  const u = new T.Vector3(),
    v = new T.Vector3();
  for (let i = 0; i < 4100; i++) {
    const theta = random() * Math.PI * 2;
    direction.setFromSphericalCoords(920, Math.acos(random()), theta);
    const radius = 0.32 + random() ** 6 * 1.14;
    u.set(Math.cos(theta), 0, -Math.sin(theta)).multiplyScalar(radius);
    v.crossVectors(direction, u).normalize().multiplyScalar(radius);
    const light = 0.24 + 0.76 * random();
    for (let j = 0; j < 3; j++) {
      const angle = j * ((2 * Math.PI) / 3);
      dots.push(
        ...direction
          .clone()
          .addScaledVector(u, Math.cos(angle))
          .addScaledVector(v, Math.sin(angle))
          .toArray(),
      );
      starlight.push(light * 0.88, light * 0.94, light);
    }
  }
  const field = new T.BufferGeometry();
  field.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  field.setAttribute("color", new T.Float32BufferAttribute(starlight, 3));
  const stars = new T.Mesh(
    field,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  scene.add(stars);
  const disc = new T.Mesh(
    new T.SphereGeometry(11, 20, 12),
    new T.MeshBasicMaterial({ color: 0xfffdf2, fog: false }),
  );
  disc.frustumCulled = false;
  disc.onBeforeRender = (_r, _s, camera) => {
    disc.position.copy(camera.position).addScaledVector(sunDirection, 970);
    disc.updateMatrixWorld();
  };
  scene.add(disc);
  // Parallax-free even when visitors cross the courtyard.
  for (const mesh of [sky, stars]) {
    mesh.onBeforeRender = (_r, _s, camera) => {
      mesh.position.copy(camera.position);
      mesh.updateMatrixWorld();
    };
  }
  const fog = new T.FogExp2(horizon, 0.00194);
  scene.fog = fog;
  let last = -1;
  return (factor: number, time: number) => {
    if (stars.visible) stars.rotation.y = time * 0.00017;
    // Light interpolation approaches its target asymptotically. Bound
    // buffer uploads to visible changes rather than every frame.
    factor = Math.round(factor * 512) / 512;
    if (factor === last) return;
    last = factor;
    for (let i = 0; i < day.length; i++)
      current.array[i] = lerp(night[i], day[i], factor);
    current.needsUpdate = true;
    fog.color.copy(afterglow).lerp(horizon, factor);
    stars.visible = factor < 0.68;
    stars.material.opacity = 1 - smoothstep(factor, 0, 0.68);
    disc.visible = factor > 0.55;
  };
}

export function terrain() {
  return valley(encampment(new T.Scene()).camp);
}
export function desert(scene: T.Scene, ground: T.Mesh) {
  const group = new T.Group();
  scene.add(group, ground);

  const camps = encampment(group);
  group.add(tracks());
  const rocks = rockAndGrass(group);
  const update = sky(scene);
  const count = rocks.count;
  return {
    ...camps,
    update,
    detail(hidden: boolean, level: number) {
      group.visible = !hidden;
      rocks.count = Math.floor(count * level);
    },
  };
}
