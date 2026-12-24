import * as T from "three/webgpu";

const { PI, sin, cos, hypot, max, min, sqrt, abs } = Math;
const { smoothstep, clamp, lerp } = T.MathUtils;
type Spot = [x: number, y: number];

const sequence = (seed: number) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;

// A square tile with a height for every pixel. Carving raises rounded forms
// out of the ground, and the finished heights give the shading and the light.
class Tile {
  readonly h: Float32Array;
  readonly rgb: Float32Array;
  constructor(readonly n: number) {
    this.h = new Float32Array(n * n);
    this.rgb = new Float32Array(n * n * 3).fill(1);
  }
  at(x: number, y: number) {
    const m = this.n - 1;
    return (y & m) * this.n + (x & m);
  }
  each(f: (x: number, y: number, i: number) => void) {
    for (let y = 0, i = 0; y < this.n; y++)
      for (let x = 0; x < this.n; x++, i++) f(x, y, i);
  }
  paint(i: number, c: T.Color, k = 1) {
    this.rgb[3 * i] = c.r * k;
    this.rgb[3 * i + 1] = c.g * k;
    this.rgb[3 * i + 2] = c.b * k;
  }
  private raise(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    shape: (x: number, y: number) => number,
  ) {
    for (let y = Math.floor(y0); y <= y1; y++)
      for (let x = Math.floor(x0); x <= x1; x++) {
        const v = shape(x, y);
        if (v <= 0) continue;
        const i = this.at(x, y);
        this.h[i] = max(this.h[i], v);
      }
  }
  // A rounded ridge that follows a bent line and changes its width.
  ridge(points: Spot[], from: number, to: number, height: number, lift = 0) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y]) => new T.Vector3(x, y, 0)),
    );
    const parts = max(8, points.length * 8);
    const line = curve.getPoints(parts);
    const wide = max(from, to) + 1;
    for (let k = 0; k < parts; k++) {
      const a = line[k],
        b = line[k + 1];
      const dx = b.x - a.x,
        dy = b.y - a.y,
        l2 = dx * dx + dy * dy || 1;
      this.raise(
        min(a.x, b.x) - wide,
        min(a.y, b.y) - wide,
        max(a.x, b.x) + wide,
        max(a.y, b.y) + wide,
        (x, y) => {
          const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1);
          const d = hypot(x - a.x - dx * t, y - a.y - dy * t);
          const r = lerp(from, to, (k + t) / parts);
          return d >= r ? 0 : lift + height * sqrt(1 - (d / r) ** 2);
        },
      );
    }
  }
  oval([cx, cy]: Spot, rx: number, ry: number, height: number, turn = 0) {
    const c = cos(turn),
      s = sin(turn),
      r = max(rx, ry) + 1;
    this.raise(cx - r, cy - r, cx + r, cy + r, (x, y) => {
      const u = ((x - cx) * c + (y - cy) * s) / rx,
        v = (-(x - cx) * s + (y - cy) * c) / ry;
      const q = u * u + v * v;
      return q >= 1 ? 0 : height * sqrt(1 - q);
    });
  }
  bar(x0: number, y0: number, x1: number, y1: number, height: number) {
    this.raise(x0, y0, x1, y1, (x, y) => {
      const edge = min(x - x0, x1 - x, y - y0, y1 - y);
      return height * smoothstep(edge, -1, 4);
    });
  }
  flower(at: Spot, r: number, height: number, petals = 8) {
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * 2 * PI;
      this.oval(
        [at[0] + 0.56 * r * cos(a), at[1] + 0.56 * r * sin(a)],
        0.44 * r,
        0.19 * r * (8 / petals) ** 0.7,
        height * 0.8,
        a,
      );
    }
    this.oval(at, 0.24 * r, 0.24 * r, height * 1.2);
  }
  blurred(r: number) {
    let from = this.h;
    const { n } = this;
    for (const across of [true, false]) {
      const to = new Float32Array(n * n);
      for (let a = 0; a < n; a++) {
        const read = (b: number) =>
          from[across ? this.at(b, a) : this.at(a, b)];
        let sum = 0;
        for (let b = -r; b <= r; b++) sum += read(b);
        for (let b = 0; b < n; b++) {
          to[across ? a * n + b : b * n + a] = sum / (2 * r + 1);
          sum += read(b + r + 1) - read(b - r);
        }
      }
      from = to;
    }
    return from;
  }
  private canvas(fill: (data: Uint8ClampedArray) => void) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = this.n;
    const c = canvas.getContext("2d")!;
    const image = c.createImageData(this.n, this.n);
    fill(image.data);
    c.putImageData(image, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  }
  // Grime settles in the hollows. Heights are in pixels.
  color(hollow = 0.5, spread = 12, gain = 0.06) {
    const low = this.blurred(spread);
    const map = this.canvas(data =>
      this.each((_x, _y, i) => {
        const k = 1 - hollow * clamp((low[i] - this.h[i]) * gain, -0.25, 1);
        for (let j = 0; j < 3; j++)
          data[4 * i + j] =
            255 * clamp(this.rgb[3 * i + j] * k, 0, 1) ** (1 / 2.2);
        data[4 * i + 3] = 255;
      }),
    );
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  normal(strength = 1) {
    return this.canvas(data =>
      this.each((x, y, i) => {
        const { h } = this;
        const dx = (h[this.at(x + 1, y)] - h[this.at(x - 1, y)]) * strength,
          dy = (h[this.at(x, y + 1)] - h[this.at(x, y - 1)]) * strength;
        const l = hypot(dx, dy, 2);
        data[4 * i] = 127.5 * (1 - dx / l);
        data[4 * i + 1] = 127.5 * (1 + dy / l);
        data[4 * i + 2] = 127.5 * (1 + 2 / l);
        data[4 * i + 3] = 255;
      }),
    );
  }
}

// Repeating noise, for tone and for the tool marks.
function grain(n: number, seed: number) {
  const size = 64;
  const random = sequence(seed);
  const v = Float32Array.from({ length: size * size }, random);
  return (x: number, y: number, cells: number) => {
    const u = (x / n) * cells,
      w = (y / n) * cells;
    const i = Math.floor(u),
      j = Math.floor(w);
    const f = u - i,
      g = w - j;
    const a = f * f * (3 - 2 * f),
      b = g * g * (3 - 2 * g);
    const at = (p: number, q: number) =>
      v[
        ((((q % cells) + cells) % cells) % size) * size +
          ((((p % cells) + cells) % cells) % size)
      ];
    return lerp(
      lerp(at(i, j), at(i + 1, j), a),
      lerp(at(i, j + 1), at(i + 1, j + 1), a),
      b,
    );
  };
}

type Look = {
  color?: number;
  roughness: number;
  metalness?: number;
  // The width and height covered by one tile, in cubits.
  tile: [number, number];
  relief?: number;
};
function finish(
  tile: Tile,
  look: Look,
  hollow = 0.5,
  spread = 12,
  gain = 0.06,
) {
  const mat = new T.MeshStandardMaterial({
    color: look.color ?? 0xffffff,
    map: tile.color(hollow, spread, gain),
    normalMap: tile.normal(look.relief ?? 1),
    roughness: look.roughness,
    metalness: look.metalness ?? 0,
  });
  mat.userData.tile = look.tile;
  return mat;
}

// Dressed blocks with a drafted margin around a slightly raised face.
function masonry(kind: "wall" | "paving") {
  const n = 1024;
  const t = new Tile(n);
  const noise = grain(n, kind === "wall" ? 71 : 29);
  const random = sequence(17);
  const wall = kind === "wall";
  const rows = wall ? 6 : 4;
  const tall = n / rows;
  const blocks: { x: number; w: number; tone: number; warm: number }[][] = [];
  for (let r = 0; r < rows; r++) {
    // Headers and stretchers alternate, as in royal masonry of the age.
    const row = [];
    let x = (r % 2) * (wall ? 90 : 128) + random() * 40;
    const end = x + n;
    while (x < end - 1) {
      const long: number = wall ? (row.length % 3 === 2 ? 118 : 206) : 256;
      let w: number = long * (0.88 + 0.24 * random());
      if (end - x - w < 90) w = end - x;
      row.push({ x, w, tone: random(), warm: random() });
      x += w;
    }
    blocks.push(row);
  }
  const pale = new T.Color(wall ? 0xe4dccb : 0xc9bda5),
    honey = new T.Color(wall ? 0xd2b98f : 0xb09a78),
    c = new T.Color();
  t.each((x, y, i) => {
    const r = Math.floor(y / tall);
    const row = blocks[r];
    const u = x < row[0].x ? x + n : x;
    const b = row.find(q => u >= q.x && u < q.x + q.w) ?? row[row.length - 1];
    const edge = min(u - b.x, b.x + b.w - u, y - r * tall, (r + 1) * tall - y);
    const pit = noise(x, y, 64) - 0.5,
      big = noise(x, y, 8),
      mid = noise(x, y, 23);
    const joint = smoothstep(edge, 0.6, 3.4 + 2 * mid);
    const boss = wall ? 3.2 * smoothstep(edge, 13, 20) : 0;
    t.h[i] = 7 * joint + boss * (0.7 + 0.6 * mid) + 1.7 * pit + 2 * mid * joint;
    c.copy(pale).lerp(honey, 0.62 * b.warm + 0.3 * (big - 0.4));
    const k =
      (0.84 + 0.2 * b.tone + 0.12 * pit + 0.1 * (mid - 0.5)) *
      (0.5 + 0.5 * joint);
    t.paint(i, c, k);
  });
  return finish(
    t,
    {
      roughness: wall ? 0.9 : 0.8,
      tile: wall ? [9, 8] : [14, 14],
      relief: wall ? 0.62 : 0.4,
    },
    0.32,
    6,
    0.09,
  );
}

function beaten(t: Tile, seed: number, amount: number) {
  const noise = grain(t.n, seed);
  t.each((x, y, i) => {
    t.h[i] +=
      amount *
      (noise(x, y, 32) + 0.55 * noise(x, y, 61) + 0.7 * noise(x, y, 9));
  });
}
const gilt = new T.Color(0xf8c766);
function gild(t: Tile, seed: number) {
  const noise = grain(t.n, seed);
  const c = new T.Color(),
    rose = new T.Color(0xe5a64c);
  t.each((x, y, i) =>
    t.paint(
      i,
      c.copy(gilt).lerp(rose, 0.5 * noise(x, y, 7)),
      0.93 + 0.12 * noise(x, y, 41),
    ),
  );
}

// Cherubim, palms and open flowers cover the walls "in the inner and the
// outer rooms" (1 Kings 6:29). Ezekiel 41:18–19 sets each palm between two
// cherubim. The drawing itself is ours.
function carved() {
  const n = 1024;
  const t = new Tile(n);
  const mid = n / 2;
  // Border bands of gourds and open flowers above and below.
  for (const [y, h] of [
    [8, 9],
    [92, 9],
    [932, 9],
    [1016, 9],
  ])
    t.bar(-8, y - 6, n + 8, y + 6, h);
  for (let i = 0; i < 12; i++) {
    const x = (i + 0.5) * (n / 12);
    t.flower([x, 50], 32, 9);
    t.oval([x, 974], 15, 25, 12);
    t.oval([x, 946], 6, 9, 8);
    t.ridge(
      [
        [x + 17, 974],
        [x + 42, 958],
        [x + 68, 974],
      ],
      4,
      4,
      5,
    );
  }
  palm(t, 0, 920);
  cherub(t, mid, 916);
  for (const x of [mid - 256, mid + 256]) {
    t.flower([x, 168], 40, 10);
    t.flower([x, 860], 34, 9);
  }
  // A small chain links the flowers.
  for (let i = 0; i < 14; i++)
    for (const x of [mid - 256, mid + 256])
      t.oval([x, 232 + i * 44], i % 2 ? 6 : 9, i % 2 ? 15 : 17, 5);
  beaten(t, 5, 1.1);
  gild(t, 12);
  return finish(
    t,
    { roughness: 0.33, metalness: 0.86, tile: [10, 10], relief: 0.95 },
    0.85,
    12,
    0.075,
  );
}
function palm(t: Tile, x: number, foot: number) {
  const crown = foot - 560;
  t.ridge(
    [
      [x, foot],
      [x, foot - 280],
      [x, crown],
    ],
    30,
    21,
    15,
  );
  for (let i = 0; i < 17; i++) {
    const y = foot - 16 - i * 32,
      w = 31 - i * 0.55;
    for (const s of [-1, 1])
      t.ridge(
        [
          [x, y - 4],
          [x + s * w * 0.6, y - 12],
          [x + s * w * 1.12, y - 27],
        ],
        8,
        3,
        8,
        10,
      );
  }
  for (const s of [-1, 1]) {
    // Curled shoots at the foot and dates under the crown.
    t.ridge(
      [
        [x + s * 18, foot - 4],
        [x + s * 74, foot - 22],
        [x + s * 86, foot - 74],
        [x + s * 54, foot - 78],
      ],
      13,
      7,
      11,
    );
    for (let k = 0; k < 12; k++)
      t.oval(
        [x + s * (52 + 12 * sin(k * 2.4) * (1 - k / 20)), crown + 58 + k * 9],
        9,
        11,
        13 + (k % 3),
      );
    t.ridge(
      [
        [x + s * 8, crown + 8],
        [x + s * 42, crown + 14],
        [x + s * 52, crown + 54],
      ],
      7,
      5,
      11,
    );
    for (let i = 0; i < 6; i++) {
      const a = -1.35 + i * 0.44;
      const l = 205 - 10 * abs(i - 2.5);
      const p = (u: number): Spot => [
        x + s * l * u * cos(a) * (1 - 0.1 * u),
        crown + l * u * sin(a) + 92 * u * u * (0.5 + 0.13 * i),
      ];
      t.ridge([p(0), p(0.35), p(0.7), p(1)], 8, 3, 14);
      for (let k = 2; k < 16; k++) {
        const u = k / 16,
          [px, py] = p(u);
        const len = 40 * sin(PI * min(1, u * 0.72 + 0.22));
        const [qx, qy] = p(u + 0.03);
        const dir = Math.atan2(qy - py, qx - px);
        for (const side of [-1, 1]) {
          const b = dir + side * 0.72;
          t.ridge(
            [
              [px, py],
              [px + len * 0.55 * cos(b), py + len * 0.55 * sin(b)],
              [px + len * cos(b - side * 0.2), py + len * sin(b - side * 0.2)],
            ],
            5.5,
            2,
            8,
          );
        }
      }
    }
  }
  t.ridge(
    [
      [x, crown + 6],
      [x, crown - 90],
      [x, crown - 178],
    ],
    9,
    3,
    14,
  );
}
// An upright winged guardian in a long robe, seen from the front.
function cherub(t: Tile, x: number, foot: number) {
  const head = foot - 520;
  for (const s of [-1, 1]) {
    // Two wings on each side: one raised, one folded toward the ground.
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const a = -1.32 + 1.12 * u;
      const l = 262 - 62 * u;
      const root: Spot = [x + s * (40 + 22 * u), head + 128 + 26 * u];
      t.ridge(
        [
          root,
          [
            root[0] + s * l * 0.55 * cos(a - 0.2),
            root[1] + l * 0.55 * sin(a - 0.2),
          ],
          [root[0] + s * l * cos(a), root[1] + l * sin(a)],
        ],
        13,
        11,
        8.5 + 1.5 * (i % 2),
      );
    }
    for (let i = 0; i < 10; i++) {
      const u = i / 9;
      const a = 0.42 + 0.86 * u;
      const l = 190 + 150 * u;
      const root: Spot = [x + s * (62 - 14 * u), head + 164 + 14 * u];
      t.ridge(
        [
          root,
          [
            root[0] + s * l * 0.55 * cos(a - 0.12),
            root[1] + l * 0.55 * sin(a - 0.12),
          ],
          [root[0] + s * l * cos(a), root[1] + l * sin(a)],
        ],
        13,
        10,
        8 + 1.5 * (i % 2),
      );
    }
    // Coverts over the shoulder.
    for (let i = 0; i < 9; i++) {
      const a = -1.2 + i * 0.29;
      t.oval(
        [x + s * (60 + 48 * cos(a)), head + 142 + 58 * sin(a)],
        28,
        13,
        13,
        s > 0 ? a : PI - a,
      );
    }
  }
  // Robe, sash, arms, head and headdress.
  t.ridge(
    [
      [x, head + 124],
      [x, head + 300],
      [x, foot - 26],
    ],
    52,
    84,
    15,
    3,
  );
  for (let i = -5; i <= 5; i++)
    t.ridge(
      [
        [x + i * 7.5, head + 250],
        [x + i * 11, head + 380],
        [x + i * 14.5, foot - 12],
      ],
      6,
      8,
      6,
      14,
    );
  t.bar(x - 86, foot - 24, x + 86, foot - 8, 20);
  t.bar(x - 52, head + 226, x + 52, head + 250, 23);
  for (const s of [-1, 1]) {
    t.ridge(
      [
        [x + s * 48, head + 122],
        [x + s * 66, head + 196],
        [x + s * 22, head + 214],
      ],
      18,
      12,
      14,
      10,
    );
    t.oval([x + s * 25, foot - 6], 22, 10, 18);
  }
  t.ridge(
    [
      [x, head + 60],
      [x, head + 116],
    ],
    20,
    28,
    14,
    5,
  );
  t.oval([x, head + 38], 47, 62, 17);
  for (const s of [-1, 1])
    t.ridge(
      [
        [x + s * 34, head + 6],
        [x + s * 47, head + 52],
        [x + s * 50, head + 112],
      ],
      13,
      12,
      18,
      3,
    );
  t.oval([x, head + 36], 30, 43, 25);
  for (const s of [-1, 1]) {
    t.oval([x + s * 12, head + 29], 7, 4, 29);
    t.ridge(
      [
        [x + s * 4, head + 20],
        [x + s * 20, head + 20],
      ],
      2.6,
      2.2,
      28,
    );
  }
  t.ridge(
    [
      [x, head + 24],
      [x, head + 47],
    ],
    4,
    6,
    30,
  );
  t.oval([x, head + 60], 10, 3.4, 28);
  t.bar(x - 44, head - 14, x + 44, head + 4, 25);
  for (let i = -3; i <= 3; i++)
    t.oval([x + i * 12, head - 26 - 5 * (3 - abs(i))], 6, 19, 18, 0);
}

function planks(kind: "gold" | "cedar") {
  const n = 1024;
  const t = new Tile(n);
  const noise = grain(n, 47);
  const random = sequence(5);
  const boards = kind === "gold" ? 5 : 8;
  const wide = n / boards;
  const cut = Array.from({ length: boards }, () => random() * n);
  const tone = Array.from({ length: boards * 2 }, random);
  const heart = new T.Color(0x9a4e26),
    sap = new T.Color(0xc27a41),
    c = new T.Color();
  if (kind === "gold") gild(t, 31);
  t.each((x, y, i) => {
    const b = Math.floor(y / wide);
    const across = y - b * wide;
    const along = (((x - cut[b]) % n) + n) % n;
    const half = along < n / 2 ? 0 : 1;
    const edge = min(
      across,
      wide - across,
      along % (n / 2),
      n / 2 - (along % (n / 2)),
    );
    const joint = smoothstep(edge, 0.5, kind === "gold" ? 3 : 4);
    const rings =
      sin(across * 0.21 + 7 * noise(x, y, 5) + 14 * tone[b * 2 + half]) * 0.5 +
      0.5;
    const fiber = noise(x * 1, y * 1, 63);
    if (kind === "gold") {
      t.h[i] = 4 * joint + 1.2 * noise(x, y, 17) + 0.5 * fiber;
      for (let j = 0; j < 3; j++)
        t.rgb[3 * i + j] *=
          (0.9 + 0.12 * tone[b * 2 + half]) * (0.55 + 0.45 * joint);
    } else {
      t.h[i] = 6 * joint + 1.4 * rings + fiber;
      c.copy(heart).lerp(sap, 0.55 * rings + 0.35 * tone[b * 2 + half]);
      t.paint(i, c, (0.82 + 0.2 * fiber) * (0.45 + 0.55 * joint));
    }
  });
  return finish(
    t,
    kind === "gold"
      ? { roughness: 0.27, metalness: 0.88, tile: [13, 10], relief: 0.4 }
      : { roughness: 0.62, tile: [10, 8], relief: 0.5 },
  );
}

function plain(kind: "gold" | "bronze" | "plaster", color: number, look: Look) {
  const n = 512;
  const t = new Tile(n);
  const noise = grain(n, kind.length * 13);
  const c = new T.Color(color),
    low = c.clone().multiplyScalar(kind === "bronze" ? 0.76 : 0.82),
    tint = new T.Color();
  t.each((x, y, i) => {
    t.h[i] =
      1.6 * noise(x, y, 27) + 0.8 * noise(x, y, 55) + 1.4 * noise(x, y, 11);
    t.paint(
      i,
      tint.copy(c).lerp(low, 0.9 * noise(x, y, 6) * noise(x, y, 19)),
      0.94 + 0.1 * noise(x, y, 47),
    );
  });
  return finish(t, look, 0.15);
}

// One bronze panel with a rosette, for the altar and the doors of the courts.
function plate() {
  const n = 512;
  const t = new Tile(n);
  const mid = n / 2;
  for (const s of [22, 70]) {
    t.bar(s, s, n - s, s + 12, 9);
    t.bar(s, n - s - 12, n - s, n - s, 9);
    t.bar(s, s, s + 12, n - s, 9);
    t.bar(n - s - 12, s, n - s, n - s, 9);
  }
  for (let i = 0; i < 14; i++) {
    const a = 52 + (i * (n - 104)) / 13;
    for (const b of [52, n - 52]) {
      t.oval([a, b], 9, 9, 9);
      t.oval([b, a], 9, 9, 9);
    }
  }
  t.flower([mid, mid], 138, 17, 16);
  t.flower([mid, mid], 62, 22, 8);
  for (const x of [126, n - 126])
    for (const y of [126, n - 126]) t.flower([x, y], 34, 11);
  beaten(t, 21, 0.8);
  const noise = grain(n, 23);
  const c = new T.Color(),
    light = new T.Color(0xf3bd78),
    deep = new T.Color(0xcf9152);
  t.each((x, y, i) =>
    t.paint(i, c.copy(light).lerp(deep, 0.7 * noise(x, y, 6))),
  );
  return finish(
    t,
    { roughness: 0.3, metalness: 0.84, tile: [4, 4], relief: 0.8 },
    0.8,
    10,
    0.07,
  );
}

export function surfaces() {
  const solid = (color: number, metalness: number, roughness: number) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  return {
    stone: masonry("wall"),
    paving: masonry("paving"),
    carved: carved(),
    planks: planks("gold"),
    cedar: planks("cedar"),
    gold: plain("gold", 0xfac867, {
      roughness: 0.3,
      metalness: 0.88,
      tile: [4, 4],
      relief: 0.5,
    }),
    bronze: plain("bronze", 0xefb877, {
      roughness: 0.26,
      metalness: 0.86,
      tile: [4, 4],
      relief: 0.3,
    }),
    plate: plate(),
    plaster: plain("plaster", 0xe4d3b1, {
      roughness: 0.95,
      tile: [9, 9],
      relief: 0.9,
    }),
    brass: solid(0xffd08a, 0.88, 0.2),
    dark: solid(0x5d3a22, 0.7, 0.5),
    black: solid(0x14100d, 0, 1),
    olive: solid(0x8a5a30, 0, 0.6),
  };
}
export type Surfaces = ReturnType<typeof surfaces>;
