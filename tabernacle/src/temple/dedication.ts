import * as T from "three/webgpu";
import {
  attribute,
  float,
  mix,
  mx_fractal_noise_float,
  positionLocal,
  smoothstep as smooth,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import type { Beat, Copy } from "../ceremonies/lessons.js";
import { fist, foldedHands } from "../ceremonies/poses.js";
import type { Run } from "../ceremonies/run.js";
import type { Scene, Shot } from "../ceremonies/scenes.js";
import { Stage, type Performer, type Setting } from "../ceremonies/stage.js";
import {
  east,
  lerp,
  pulse,
  smoothstep,
  toward,
  Track,
  west,
  type Spot,
} from "../ceremonies/track.js";
import { randomSequence } from "../desert.js";
import type { Figures } from "../figures.js";
import { Fire, Smoke } from "../fire.js";
import type { Hand, Pose } from "../person.js";
import type { Face } from "../rig.js";
import type { Dress } from "../wardrobe.js";
import { bowed, raised } from "./casts.js";
import {
  Crowd,
  robes,
  scarves,
  type Kind,
  type Member,
  type Models,
} from "./crowd.js";
import {
  altar,
  ark as resting,
  floor,
  ground,
  hall,
  shrine,
  stage as scaffold,
} from "./plan.js";
import { t as tr } from "./text.js";

const V = T.Vector3;
const v = (x: number, y: number, z: number) => new V(x, y, z);

const who = {
  solomon: tr("King Solomon", "Rei Salomão", "Rey Salomón"),
  priests: tr("Priests", "Sacerdotes", "Sacerdotes"),
  priest: tr("Priest", "Sacerdote", "Sacerdote"),
  singer: tr("Levite singer", "Cantor levita", "Cantor levita"),
  elder: tr("Elder of Israel", "Ancião de Israel", "Anciano de Israel"),
  man: tr("Israelite", "Israelita", "Israelita"),
  people: tr("The people", "O povo", "El pueblo"),
};
const doing = {
  carry: tr("Carry the ark", "Carregam a arca", "Llevan el arca"),
  follows: tr("Goes with the ark", "Acompanha a arca", "Acompaña el arca"),
  before: tr(
    "Stands before the ark",
    "Está diante da arca",
    "Está delante del arca",
  ),
  brings: tr("Brings an ox", "Traz um boi", "Trae un buey"),
  sheep: tr("Brings his sheep", "Traz suas ovelhas", "Trae sus ovejas"),
  guard: tr("Stay by the ark", "Ficam junto à arca", "Quedan junto al arca"),
  leave: tr(
    "Leaves the ark in its place",
    "Deixa a arca no lugar",
    "Deja el arca en su lugar",
  ),
  trumpet: tr("Sounds the trumpet", "Toca a trombeta", "Toca la trompeta"),
  sings: tr(
    "Sings with raised hands",
    "Canta com as mãos erguidas",
    "Canta con las manos alzadas",
  ),
  back: tr(
    "Cannot stay to minister",
    "Não consegue ficar para servir",
    "No puede quedarse a ministrar",
  ),
  blesses: tr(
    "Blesses the assembly",
    "Abençoa a assembleia",
    "Bendice a la asamblea",
  ),
  prays: tr("Kneels and prays", "Ajoelha-se e ora", "Se arrodilla y ora"),
  listens: tr("Listens", "Ouve", "Escucha"),
  bows: tr(
    "Bows to the pavement",
    "Inclina-se até o chão",
    "Se inclina hasta el suelo",
  ),
  offers: tr("Leads the offerings", "Conduz as ofertas", "Dirige las ofrendas"),
  receives: tr(
    "Receives the offerings",
    "Recebe as ofertas",
    "Recibe las ofrendas",
  ),
  home: tr(
    "Goes home joyful",
    "Volta alegre para casa",
    "Vuelve alegre a casa",
  ),
  farewell: tr("Sends the people home", "Despede o povo", "Despide al pueblo"),
};

// A blue cloth over the ark and its cover, as on a journey (Numbers 4:5–6).
function shroud() {
  const rows: [y: number, x: number, z: number][] = [
    [0.44, 1.42, 0.9],
    [0.9, 1.36, 0.85],
    [1.5, 1.33, 0.82],
    [1.75, 1.36, 0.8],
    [2.3, 1.4, 0.82],
    [2.75, 1.36, 0.87],
    [3.05, 1.18, 0.82],
    [3.3, 0.86, 0.66],
    [3.42, 0.45, 0.42],
    [3.45, 0.001, 0.001],
  ];
  const around = 128,
    up = 45;
  const g = new T.PlaneGeometry(1, 1, around, up);
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const blue = new T.Color(0x1f4a94),
    fringe = new T.Color(0xd2a24a),
    c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const k = (Math.floor(i / (around + 1)) / up) * (rows.length - 1);
    const a = ((i % (around + 1)) / around) * Math.PI * 2;
    const n = Math.min(rows.length - 2, Math.floor(k)),
      f = k - n;
    const [y, x, z] = rows[n].map((value, j) => lerp(value, rows[n + 1][j], f));
    // A rounded box, with folds that deepen toward the hem.
    const round = (q: number) => Math.sign(q) * Math.abs(q) ** 0.42;
    const low = 1 - smoothstep(y, 0.5, 2.6);
    const fold =
      1 +
      0.035 * low * Math.sin(a * 17 + 1.3 * Math.sin(a * 3)) +
      0.012 * Math.sin(a * 7 + y * 4);
    p.setXYZ(
      i,
      x * fold * round(Math.cos(a)),
      y,
      z * fold * round(Math.sin(a)),
    );
    c.copy(y < 0.56 ? fringe : blue).multiplyScalar(
      1 - 0.22 * low * (0.5 - 0.5 * Math.sin(a * 17 + 1.3 * Math.sin(a * 3))),
    );
    c.toArray(color, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(color, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      side: T.DoubleSide,
    }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Fire that comes down on the altar (2 Chronicles 7:1). It stands for what
// the text says, and does not claim to show how it looked.
function descendingFire() {
  const time = uniform(0),
    reach = uniform(0),
    power = uniform(0);
  const high = 130;
  const g = new T.BufferGeometry();
  const place: number[] = [],
    tex: number[] = [],
    ply: number[] = [],
    index: number[] = [];
  // Crossed sheets read as one column from every side.
  const sheets = 5,
    rows = 24;
  for (let k = 0; k < sheets; k++) {
    const a = (k / sheets) * Math.PI;
    for (let j = 0; j <= rows; j++)
      for (const side of [-1, 1]) {
        const u = j / rows;
        const w = 3.1 + 4.4 * u + 3 * (1 - smoothstep(u, 0, 0.06));
        place.push(side * w * Math.cos(a), high * u, side * w * Math.sin(a));
        tex.push(side * 0.5 + 0.5, u);
        ply.push(k);
      }
    for (let j = 0; j < rows; j++) {
      const n = (k * (rows + 1) + j) * 2;
      index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  g.setAttribute("ply", new T.Float32BufferAttribute(ply, 1));
  g.setIndex(index);
  const m = new T.MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    fog: false,
  });
  const p = uv();
  const seed = attribute<"float">("ply", "float").mul(7.3);
  const across = p.x.sub(0.5).mul(2);
  const noise = mx_fractal_noise_float(
    vec3(
      across.mul(1.6),
      positionLocal.y.mul(0.09).add(time.mul(2.4)),
      seed.add(time.mul(0.4)),
    ),
    4,
  );
  const edge = float(1).sub(across.add(noise.mul(0.55)).abs());
  const core = smooth(0.05, 0.95, edge);
  // The lower end of the fire travels down from the sky.
  const front = float(1).sub(reach).add(noise.mul(0.03));
  m.colorNode = mix(vec3(1.0, 0.3, 0.02), vec3(1.0, 0.78, 0.34), core);
  m.opacityNode = core
    .mul(smooth(front, front.add(0.05), p.y))
    .mul(smooth(1, 0.55, p.y))
    .mul(power)
    .mul(0.42);
  const mesh = new T.Mesh(g, m);
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return {
    mesh,
    set(t: number, down: number, strength: number) {
      time.value = t;
      reach.value = down * 1.08;
      power.value = strength;
    },
  };
}

type Company = { crowd: Crowd; members: Member[] };
type Look = Pick<Member, "robe" | "head" | "size">;
const dressed = (i: number): Look => ({
  robe: robes[(i * 5 + Math.floor(i / 7)) % robes.length],
  head: scarves[(i * 3) % scarves.length],
  size: 0.94 + 0.022 * ((i * 7) % 6),
});
const coats = [0xffffff, 0xc9b9a6, 0x8d7a68, 0xe8d6be, 0x6f5c4c];
// Cattle are brown already. These turn the coat to dun, black or grey.
const hides = [0x9fc0c8, 0x5a6c70, 0xc4d8d8, 0x7d9294];
const hide = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.84,
  color: new T.Color(0.86, 1.02, 1.06),
});

export type Theatre = {
  scene: T.Scene;
  objects: Record<"ark", T.Object3D>;
  glory: number;
};
export function dedicationStage(
  view: Theatre,
  figures: Figures,
  models: Models,
) {
  const companies = new Map<string, Company>();
  // A crowd that belongs to one or more scenes, made when first needed.
  function company(
    s: Stage<Beat>,
    key: string,
    kind: Kind,
    make: () => Member[],
  ) {
    let it = companies.get(key);
    if (!it) {
      const members = make();
      it = { crowd: new Crowd(models[kind], members), members };
      companies.set(key, it);
    }
    s.stored("company-" + key, () => it.crowd.mesh);
    return it.crowd;
  }
  // Rows of people, a little out of line, with room left for others.
  function rows(
    seed: number,
    [x0, x1, dx]: [number, number, number],
    [z0, z1, dz]: [number, number, number],
    heading: number | ((x: number, z: number) => number),
    look: (i: number) => Look,
    free: (x: number, z: number) => boolean = () => true,
    loose = 0.5,
  ) {
    const random = randomSequence(seed);
    const list: Member[] = [];
    let r = 0;
    for (let x = x0; x <= x1 + 0.01; x += dx, r++)
      for (let z = z0 + (r % 2) * dz * 0.5; z <= z1 + 0.01; z += dz) {
        const px = x + (random() - 0.5) * dx * loose,
          pz = z + (random() - 0.5) * dz * loose;
        const spin = (random() - 0.5) * loose;
        const size = look(list.length);
        if (!free(px, pz)) continue;
        list.push({
          x: px,
          z: pz,
          y: ground(px, pz),
          heading:
            (typeof heading === "number" ? heading : heading(px, pz)) + spin,
          ...size,
        });
      }
    return list;
  }
  // The assembly that faces the platform and the house.
  const assembly = (s: Stage<Beat>) => {
    const all = () =>
      rows(
        5,
        [92.5, 101.5, 1.9],
        [-33, 33, 2.05],
        (x, z) => toward([x, z], [scaffold.x, 0]),
        dressed,
        // Leave room for the platform and for the open leaves of the gate.
        (x, z) =>
          Math.hypot(x - scaffold.x, z) > 7.4 &&
          (x < 92 || Math.abs(Math.abs(z) - 8.84) > 1),
      );
    return [
      company(s, "men", "man", () => all().filter((_, i) => i % 3)),
      company(s, "youths", "youth", () => all().filter((_, i) => i % 3 === 0)),
      company(s, "outside", "man", () =>
        rows(9, [109, 117, 2.6], [-22, 22, 2.4], west, dressed),
      ),
      company(s, "north", "man", () =>
        rows(
          15,
          [75, 90, 2.4],
          [-36, -16, 2.6],
          (x, z) => toward([x, z], [scaffold.x - 3, 0]),
          dressed,
        ),
      ),
    ];
  };
  const trumpets = (s: Stage<Beat>) =>
    company(s, "trumpets", "trumpeter", () =>
      rows(
        3,
        [77.4, 81.8, 2.2],
        [-39, 41, 1.95],
        west,
        i => ({ size: 0.96 + 0.02 * (i % 4) }),
        // The platform and its steps stand between them.
        (x, z) => x < 80 || Math.abs(z) > 3.2,
        0.08,
      ).slice(0, 120),
    );
  const singers = (s: Stage<Beat>) => [
    company(s, "harps", "harpist", () =>
      rows(
        4,
        [91, 93.6, 2.6],
        [-24, 24, 3],
        west,
        i => ({
          size: 0.96 + 0.02 * (i % 4),
        }),
        undefined,
        0.12,
      ),
    ),
    company(s, "cymbals", "cymbalist", () =>
      rows(
        6,
        [96.4, 96.4, 2],
        [-18, 18, 4],
        west,
        i => ({
          size: 0.96 + 0.02 * (i % 4),
        }),
        undefined,
        0.12,
      ),
    ),
  ];

  // The ark, on its way under a cloth or already uncovered.
  function coffer(s: Stage<Beat>, covered: boolean) {
    const item = s.stored("coffer", () => {
      const group = new T.Group();
      for (const part of view.objects.ark.children[0].children) {
        const copy = part.clone();
        copy.position.set(0, 0, 0);
        copy.visible = true;
        group.add(copy);
      }
      const cloth = shroud();
      cloth.name = "cloth";
      group.add(cloth);
      return group;
    });
    item.getObjectByName("cloth")!.visible = covered;
    return item;
  }
  // Four priests with the poles of the ark on their shoulders
  // (1 Kings 8:3; Numbers 7:9; 1 Chronicles 15:15).
  function bearers(
    s: Stage<Beat>,
    item: T.Object3D,
    points: Spot[],
    pace = 1.5,
    start = 0,
  ) {
    const track = new Track(points, start, pace);
    const corners: [number, number, Face][] = [
      [1.86, -1, "young"],
      [1.86, 1, "aaron"],
      [-1.86, -1, "elder"],
      [-1.86, 1, "moses"],
    ];
    const men = corners.map(([ahead, side, face], i) => ({
      ahead,
      side,
      man: s.actor(face, "priest", who.priests, doing.carry, i === 0),
    }));
    return {
      end: track.end,
      men,
      frame(t: number) {
        const at = track.at(t);
        const [fx, fz] = [-Math.sin(at.heading), -Math.cos(at.heading)];
        let high = 0;
        for (const { ahead, side, man } of men) {
          const off = side * (0.874 + 0.37);
          const x = at.x + fx * ahead - fz * off,
            z = at.z + fz * ahead + fx * off;
          man.step = { ...at, x, z };
          man.body.position.set(x, ground(x, z), z);
          man.body.rotation.y = at.heading;
          man.body.updateMatrixWorld(true);
          const inner = -side;
          const grip: Hand = {
            at: v(inner * 0.41, 2.86, -0.56),
            face: v(side * 0.15, 0.85, -0.5).normalize(),
            point: v(inner * 0.55, 0.5, -0.65).normalize(),
            curl: 1,
          };
          man.pose(
            {
              look: v(0, 3.3, -7),
              ...(inner < 0 ? { left: grip } : { right: grip }),
            },
            t,
          );
          high +=
            man.person.bones[inner < 0 ? "armL" : "armR"].getWorldPosition(
              v(0, 0, 0),
            ).y / 4;
        }
        item.position.set(at.x, high + 0.13 - 0.244, at.z);
        item.rotation.y = at.heading + Math.PI / 2;
      },
    };
  }
  const solomon = (s: Stage<Beat>, text: Copy) =>
    s.actor("priest", "king", who.solomon, text);
  const stand = (
    s: Stage<Beat>,
    face: Face,
    dress: Dress,
    name: Copy,
    text: Copy,
    at: Spot,
    heading: number,
    labeled = true,
  ) => {
    const a = s.actor(face, dress, name, text, labeled);
    a.walk([at], 0, 1, heading);
    return a;
  };
  const bullock = (s: Stage<Beat>, i: number) => {
    const ox = s.beast("bull", i);
    ox.body.traverse(o => {
      if ((o as T.SkinnedMesh).isSkinnedMesh) (o as T.Mesh).material = hide;
    });
    return ox;
  };
  const shot = (from: Shot["from"], to?: Shot["from"], fov = 42): Shot => ({
    from,
    to,
    fov,
  });
  const still = (crowds: Crowd[]) =>
    crowds.forEach(c => c.every(() => ["calm", 0]));
  // Everyone goes down in turn, the nearest first.
  const kneeling = (crowds: Crowd[], t: number, at: number) =>
    crowds.forEach(c =>
      c.every((i, m) => {
        const late = 0.02 * Math.abs(m.x - 90) + 0.09 * ((i * 7) % 9);
        return ["kneel", smoothstep(t, at + late, at + late + 2.8)];
      }),
    );
  const praying = (k: number, sway = 0): Pose => ({
    left: { ...raised(-1, k, sway), weight: Math.min(1, k * 2) },
    right: { ...raised(1, k, sway), weight: Math.min(1, k * 2) },
  });
  const mist = new Smoke(
    64,
    { height: 21, start: 9, end: 17, drift: 7, rate: 0.036 },
    0xf4ecdc,
  );
  mist.group.position.set(7, floor + 1.5, 0);
  const billow = (s: Stage<Beat>, t: number, k: number) => {
    s.stored("mist", () => new T.Group().add(mist.group));
    mist.light.value.setRGB(0.92, 0.84, 0.7);
    mist.update(t + 60, k);
  };
  const beam = descendingFire();
  beam.mesh.position.set(altar.x, altar.top + 1, 0);
  const hearths = [new Fire(1.5), new Fire(1.5), new Fire(1.5)];

  const scenes: Record<string, (s: Stage<Beat>) => Scene> = {
    // The ark comes up from the City of David and enters the court.
    procession(s) {
      const item = coffer(s, true);
      const king = solomon(s, doing.follows);
      king.walk(
        [
          [122.5, -4.6],
          [102.5, -4.6],
        ],
        0,
        1.5,
      );
      const line = bearers(s, item, [
        [129, 0],
        [109, 0],
      ]);
      const elder = s.actor("elder", "israelite", who.elder, doing.follows);
      elder.walk(
        [
          [123.2, 4.8],
          [103.2, 4.8],
        ],
        0,
        1.5,
      );
      const edge = (x: number, z: number) => toward([x, z], [x - 3, 0]);
      const lines = [
        company(s, "way-men", "man", () => [
          ...rows(11, [107.5, 141, 2], [-15.4, -8.6, 2.3], edge, dressed),
          ...rows(12, [107.5, 141, 2], [8.6, 15.4, 2.3], edge, dressed),
        ]),
      ];
      const after = company(s, "elders", "man", () =>
        rows(13, [134, 142, 2.6], [-3.6, 3.6, 2.4], west, dressed),
      );
      const start = after.members.map(m => m.x);
      const followers = new Track(
        [
          [0, 0],
          [20, 0],
        ],
        0,
        1.5,
      );
      return {
        shot: shot(
          [
            [93, 8.6, 5],
            [121, 4.4, 0],
          ],
          [
            [90.6, 6.8, 4],
            [111, 4.4, 0],
          ],
          40,
        ),
        fire: 0.6,
        still: 6,
        update(t) {
          line.frame(t);
          king.pose({ look: v(0, 3.4, -7), ...foldedHands() }, t);
          elder.pose({ look: v(0, 3.4, -7) }, t);
          lines[0].every(i =>
            i % 3 === 0 ? ["praise", t * 0.35 + i * 0.37] : ["calm", 0],
          );
          const { travelled, speed } = followers.at(t);
          after.members.forEach((m, i) =>
            after.put(i, start[i] - travelled, m.z, west),
          );
          after.every(i =>
            speed > 0.05 ? ["walk", travelled / 2.1 + i * 0.13] : ["calm", 0],
          );
        },
      };
    },
    // Sheep and oxen past counting, before the ark.
    offerings(s) {
      const item = coffer(s, true);
      item.position.set(84, 0, -27);
      item.rotation.y = 0;
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.before,
        [88.8, -25.2],
        west,
      );
      const guards = (
        [
          [81.6, -29.4, "young"],
          [81.6, -24.6, "moses"],
        ] as const
      ).map(([x, z, face], i) =>
        stand(s, face, "priest", who.priests, doing.guard, [x, z], east, !i),
      );
      const man = s.actor("elder", "israelite", who.man, doing.brings);
      const ox = bullock(s, 0);
      man.walk(
        [
          [95.6, -17],
          [91.2, -18.2],
        ],
        0,
        1.35,
        west + 0.5,
      );
      ox.walk(
        [
          [99.4, -15.8],
          [94.2, -17.4],
        ],
        0,
        1.35,
        west + 0.35,
      );
      const flock = company(s, "flock", "sheep", () =>
        rows(
          21,
          [92, 101, 1.7],
          [-44, -31, 3],
          (x, z) => toward([x, z], [84, -29]),
          i => ({
            size: 0.9 + 0.04 * (i % 4),
            robe: coats[(i * 3) % 4],
          }),
        ),
      );
      const cattle = company(s, "cattle", "ox", () =>
        rows(
          22,
          [97, 101, 3.4],
          [-7, 7, 6.6],
          west + 0.4,
          i => ({
            size: 0.95 + 0.03 * (i % 3),
            robe: hides[(i * 3 + 1) % 4],
          }),
          undefined,
          0.2,
        ),
      );
      const people = [
        company(s, "bringers", "man", () =>
          rows(
            23,
            [74, 90, 2.3],
            [-47, -41, 2.6],
            (x, z) => toward([x, z], [84, -27]),
            dressed,
          ),
        ),
      ];
      return {
        shot: shot(
          [
            [99, 8.2, -48],
            [85, 2.6, -23],
          ],
          [
            [95, 7, -44],
            [84.5, 2.6, -23],
          ],
          46,
        ),
        fire: 0.85,
        still: 6,
        update(t) {
          king.pose({ look: king.local(v(84, 2, -27)), ...foldedHands() }, t);
          guards.forEach(g =>
            g.pose({ look: v(0, 3.3, -6), ...foldedHands() }, t),
          );
          man.pose(
            {
              look: v(-1, 3, -6),
              right: fist(1, v(0.42, 2.05, -0.1)),
            },
            t,
          );
          ox.creature.pose(
            {
              travelled: ox.step.travelled,
              speed: ox.step.speed,
              dip: 0.12,
            },
            t + 3,
          );
          s.effects.rope(
            ox.creature.halter(v(0, 0, 0)),
            man.world(man.person.grip(1, 0.05, 0.13, v(0, 0, 0))),
            0.3,
          );
          flock.every(i => ["calm", t * 0.13 + i * 0.31]);
          cattle.every(i => ["calm", t * 0.09 + i * 0.37]);
          still(people);
        },
      };
    },
    // Through the hall and into the inner room.
    enter(s) {
      s.open = true;
      view.objects.ark.visible = false;
      const item = coffer(s, false);
      const line = bearers(
        s,
        item,
        [
          [-40.7, 0],
          [-47.4, 0],
        ],
        0.85,
      );
      return {
        shot: shot(
          [
            [-48.6, floor + 4.4, -8],
            [-40.6, floor + 4.3, 0],
          ],
          [
            [-45.4, floor + 5.4, -8.2],
            [-48, floor + 4.6, 0],
          ],
          60,
        ),
        still: 8,
        update(t) {
          line.frame(t);
        },
      };
    },
    // The ark under the wings of the cherubim, and the priests go out.
    rest(s) {
      s.open = true;
      view.objects.ark.visible = true;
      const men = (
        [
          ["priest", -46.9, -3.1, 0],
          ["moses", -46.9, 3.1, 0.5],
          ["young", -45, -5.4, 0.9],
          ["elder", -45, 5.4, 1.2],
        ] as const
      ).map(([face, x, z, late], i) => {
        const a = s.actor(face, "priest", who.priest, doing.leave, i < 1);
        a.walk([[x, z]], 0, 1, toward([x, z], [resting.x, 0]));
        return { a, late };
      });
      return {
        shot: shot(
          [
            [-41.3, floor + 9, 0.6],
            [-50, floor + 3.6, 0],
          ],
          [
            [-41.6, floor + 7.4, 0.3],
            [-50.4, floor + 4, 0],
          ],
          72,
        ),
        still: 9,
        update(t) {
          for (const { a, late } of men)
            a.pose(
              {
                ...bowed(
                  0.55 * smoothstep(t, 1 + late, 3.6 + late) +
                    0.45 * smoothstep(t, 4.6 + late, 7.4 + late),
                ),
              },
              t,
            );
        },
      };
    },
    // Trumpets and voices as one, east of the altar.
    music(s) {
      const line = trumpets(s),
        [harps, cymbals] = singers(s);
      const lead = stand(
        s,
        "moses",
        "linen",
        who.singer,
        doing.sings,
        [76.2, -17.2],
        west,
      );
      const second = stand(
        s,
        "young",
        "linen",
        who.singer,
        doing.sings,
        [76, -20.6],
        west,
        false,
      );
      return {
        shot: shot(
          [
            [62.5, 5.4, -28],
            [77.6, 3.6, -17],
          ],
          [
            [66, 9.6, -34],
            [84, 3.2, -6],
          ],
          44,
        ),
        still: 5,
        update(t) {
          line.every(i => ["play", t * 0.22 + i * 0.17]);
          harps.every(i => ["play", t * 0.75 + i * 0.29]);
          cymbals.every(() => ["play", t * 0.5]);
          const k = 0.35 + 0.62 * smoothstep(t, 0.6, 2.6);
          const sway = 0.05 * Math.sin(t * 1.25);
          lead.pose(
            { ...praying(k, sway), look: v(0, 4.4, -5), lean: -0.04 },
            t,
          );
          second.pose(
            { ...praying(k * 0.94, -sway), look: v(0, 4.3, -5), lean: -0.03 },
            t,
          );
        },
      };
    },
    // The cloud fills the house.
    cloud(s) {
      s.open = true;
      const line = trumpets(s);
      const men = (
        [
          [
            "priest",
            [
              [10, 1.6],
              [24, 4.4],
              [31, 9],
            ],
            0.2,
          ],
          [
            "young",
            [
              [9, -1.6],
              [24, -4.8],
              [30, -10],
            ],
            0.9,
          ],
          [
            "elder",
            [
              [6.5, 0.2],
              [23, 0.4],
              [28.4, 1.4],
            ],
            1.8,
          ],
        ] as [Face, Spot[], number][]
      ).map(([face, points, start], i) => {
        const a = s.actor(face, "priest", who.priest, doing.back, i < 2);
        a.walk(points, start, 2.1, west);
        return a;
      });
      return {
        shot: shot(
          [
            [56, 9.5, -19],
            [16, 11, 0],
          ],
          [
            [52, 7.5, -15],
            [15, 12.5, 0],
          ],
          50,
        ),
        fire: 0.8,
        still: 10,
        update(t) {
          billow(s, t, 0.85 * smoothstep(t, 0.4, 5));
          view.glory = smoothstep(t, 0, 6);
          line.every(i => ["play", t * 0.22 + i * 0.17]);
          men.forEach(a => {
            const k = smoothstep(t, a.end + 0.5, a.end + 3.2);
            a.pose(
              k > 0
                ? bowed(k)
                : {
                    look: v(0, 3.1, -6),
                    left: {
                      at: v(-0.1, 3.0, -0.6),
                      face: v(0.1, -0.2, -1).normalize(),
                      point: v(0.8, 0.5, -0.2).normalize(),
                      curl: 0.2,
                      weight: 0.0,
                    },
                  },
              t,
            );
          });
        },
      };
    },
    bless(s) {
      const crowds = assembly(s);
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.blesses,
        [scaffold.x + 0.4, 0],
        east,
      );
      return {
        shot: shot(
          [
            [112, 13.5, 7],
            [82, 8.4, 0],
          ],
          [
            [98.5, 8, 4.6],
            [82, 7, 0],
          ],
          40,
        ),
        fire: 0.7,
        still: 5,
        update(t) {
          const k = smoothstep(t, 0.8, 2.8);
          king.pose(
            {
              ...praying(0.9 * k, 0.03 * Math.sin(t * 0.9)),
              look: v(0.8 * Math.sin(t * 0.35), 2.9, -7),
              turn: 0.1 * Math.sin(t * 0.35),
            },
            t,
          );
          still(crowds);
        },
      };
    },
    prayer(s) {
      const crowds = assembly(s);
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.prays,
        [scaffold.x + 0.3, 0],
        west,
      );
      return {
        shot: shot(
          [
            [76.5, 6.4, -9.5],
            [86.4, 5.3, 0],
          ],
          [
            [78.6, 5.6, -5.2],
            [86.2, 5.1, 0],
          ],
          42,
        ),
        fire: 0.7,
        still: 7,
        update(t) {
          const kneel = smoothstep(t, 0.8, 3),
            k = smoothstep(t, 2.6, 4.6);
          king.pose(
            {
              ...praying(k, 0.02 * Math.sin(t * 0.8)),
              kneel,
              look: v(0, lerp(3.2, 6.4, k), -6),
            },
            t,
          );
          still(crowds);
        },
      };
    },
    fire(s) {
      const crowds = assembly(s);
      s.stored("beam", () => beam.mesh);
      s.open = true;
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.bows,
        [scaffold.x + 0.6, 0],
        west,
      );
      return {
        shot: shot(
          [
            [104, 16.5, -29],
            [73, 8.4, -4],
          ],
          [
            [101, 14.5, -27],
            [70, 9.4, -3],
          ],
          58,
        ),
        still: 7,
        update(t) {
          const down = smoothstep(t, 0.9, 2.3);
          const strength = pulse(t, 0.9, 1.6, 7.5, 11.5);
          beam.set(t, down, strength * (0.9 + 0.1 * Math.sin(t * 13)));
          s.flame = 0.15 + 1.5 * smoothstep(t, 2, 2.8);
          s.smoke = 0.1 + 0.32 * smoothstep(t, 2.6, 6);
          billow(s, t, 0.7 * smoothstep(t, 1, 5));
          view.glory = smoothstep(t, 1.6, 5);
          const k = smoothstep(t, 3.4, 6.4);
          king.pose(k > 0 ? bowed(k) : { look: v(0, 6, -9) }, t);
          kneeling(crowds, t, 2.8);
        },
      };
    },
    // The middle of the court becomes an altar too.
    sacrifice(s) {
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.offers,
        [77.6, 21],
        west + 0.35,
      );
      const priest = stand(
        s,
        "elder",
        "priest",
        who.priest,
        doing.receives,
        [70.4, 24.6],
        east + 0.1,
      );
      const man = s.actor("moses", "israelite", who.man, doing.brings);
      const ox = bullock(s, 1);
      man.walk(
        [
          [84, 30.6],
          [74.4, 27.6],
        ],
        0,
        1.35,
        west,
      );
      ox.walk(
        [
          [88, 32],
          [77.8, 28.8],
        ],
        0,
        1.35,
        west + 0.1,
      );
      const flock = company(s, "flocks", "sheep", () =>
        rows(31, [79, 97, 2], [35, 47, 3], west + 0.2, i => ({
          size: 0.9 + 0.04 * (i % 4),
          robe: coats[(i * 3) % 4],
        })),
      );
      const cattle = company(s, "herds", "ox", () =>
        rows(
          32,
          [86, 99, 4.2],
          [12.5, 24, 5.4],
          west + 0.15,
          i => ({
            size: 0.95 + 0.03 * (i % 3),
            robe: hides[(i * 3 + 1) % 4],
          }),
          undefined,
          0.2,
        ),
      );
      const keepers = company(s, "keepers", "man", () =>
        rows(33, [94, 99.4, 5.4], [30.6, 31.2, 9], west, dressed),
      );
      const hearthAt: Spot[] = [
        [47, -14],
        [49, 13],
        [42, 0],
      ];
      hearthAt.forEach(([x, z], i) => {
        const g = s.stored("hearth" + i, () => {
          const group = new T.Group();
          group.add(stones(i), hearths[i].group);
          hearths[i].group.position.y = 1.1;
          hearths[i].group.scale.setScalar(1.5);
          return group;
        });
        g.position.set(x, 0, z);
      });
      return {
        shot: shot(
          [
            [96, 15, 48],
            [66, 4.6, 12],
          ],
          [
            [90, 11.5, 43],
            [66, 5, 13],
          ],
          48,
        ),
        still: 7,
        fire: 1.25,
        update(t) {
          hearths.forEach((h, i) => h.update(t + i * 5, 0.85, 0.3));
          king.pose(
            {
              look: king.local(v(70, 3, 26)),
              right: {
                at: v(0.5, 2.5, -0.75),
                face: v(-0.5, 0.8, 0).normalize(),
                point: v(0, 0.1, -1).normalize(),
                curl: 0.15,
                weight: pulse(t, 1.5, 2.8, 7, 9),
              },
            },
            t,
          );
          priest.pose(
            {
              look: priest.local(v(76, 3, 28)),
              ...foldedHands(0.8 * smoothstep(t, 2, 4)),
            },
            t,
          );
          man.pose(
            { look: v(0, 3, -6), right: fist(1, v(0.42, 2.05, -0.1)) },
            t,
          );
          ox.creature.pose(
            { travelled: ox.step.travelled, speed: ox.step.speed, dip: 0.12 },
            t,
          );
          s.effects.rope(
            ox.creature.halter(v(0, 0, 0)),
            man.world(man.person.grip(1, 0.05, 0.13, v(0, 0, 0))),
            0.3,
          );
          flock.every(i => ["calm", t * 0.13 + i * 0.31]);
          cattle.every(i => ["calm", t * 0.09 + i * 0.37]);
          still([keepers]);
        },
      };
    },
    feast(s) {
      const king = stand(
        s,
        "priest",
        "king",
        who.solomon,
        doing.farewell,
        [108.6, -7.4],
        east - 0.3,
      );
      const family: [Face, Dress, Spot[]][] = [
        [
          "elder",
          "israelite",
          [
            [109, 0.6],
            [128, 5.4],
          ],
        ],
        [
          "young",
          "attendant",
          [
            [107, 3.2],
            [126, 8.2],
          ],
        ],
      ];
      const walkers = family.map(([face, dress, points], i) => {
        const a = s.actor(face, dress, who.man, doing.home, !i);
        a.walk(points, 0, 1.45);
        return a;
      });
      const going = company(s, "going", "man", () =>
        rows(41, [91.4, 105, 3.1], [-3.4, 6, 3.1], east, dressed),
      );
      const start = going.members.map(m => [m.x, m.z]);
      const path = new Track(
        [
          [0, 0],
          [24, 0],
        ],
        0,
        1.5,
      );
      const joyful = company(s, "joyful", "youth", () => [
        ...rows(
          42,
          [110, 134, 2.4],
          [-19, -11, 2.8],
          (x, z) => toward([x, z], [118, 0]),
          dressed,
        ),
        ...rows(
          43,
          [108, 124, 2.4],
          [15, 21, 2.8],
          (x, z) => toward([x, z], [118, 0]),
          dressed,
        ),
      ]);
      return {
        shot: shot(
          [
            [136, 9.4, 8],
            [109, 6.4, -0.6],
          ],
          [
            [139, 7, 6.6],
            [112, 6, 0.4],
          ],
          40,
        ),
        fire: 0.8,
        still: 5,
        update(t) {
          king.pose(
            {
              ...praying(0.55 * smoothstep(t, 0.6, 2), 0.03 * Math.sin(t)),
              look: v(0, 3.2, -7),
            },
            t,
          );
          walkers.forEach((a, i) =>
            a.pose({ look: v(i ? 1.4 : -1.2, 3.3, -6) }, t),
          );
          const { travelled } = path.at(t);
          going.members.forEach((_, i) =>
            going.put(i, start[i][0] + travelled, start[i][1], east),
          );
          going.every(i => ["walk", travelled / 2.1 + i * 0.13]);
          joyful.every(i =>
            i % 3 ? ["praise", t * 0.5 + i * 0.37] : ["calm", 0],
          );
        },
      };
    },
  };

  const setting: Setting<Beat> = {
    compose(s, run) {
      view.glory = 0;
      view.objects.ark.visible = !["procession", "offerings"].includes(
        run.step.id,
      );
      return scenes[run.step.id](s);
    },
    ground,
    cloud: { at: [13, 5, 0], scale: [1, 1, 1] },
    room: ({ step }) =>
      step.site === "shrine"
        ? {
            west: shrine.west + 1.2,
            east: shrine.east - 1.2,
            side: 8.4,
            low: floor + 0.8,
            high: floor + 18,
          }
        : {
            west: hall.west + 1.5,
            east: hall.east - 1,
            side: 8.4,
            low: floor + 0.8,
            high: floor + 28,
          },
  };
  return new Stage<Beat>(view.scene, {}, figures, setting);
}

// A low hearth of unhewn stones, for the offerings in the court.
function stones(seed: number) {
  const random = randomSequence(seed + 70);
  const rock = new T.IcosahedronGeometry(1, 2);
  const mesh = new T.InstancedMesh(
    rock,
    new T.MeshStandardMaterial({ color: 0xb7a88f, roughness: 0.96 }),
    72,
  );
  const o = new T.Object3D();
  for (let i = 0; i < 72; i++) {
    const row = Math.floor(i / 24);
    const a = ((i % 24) / 24) * Math.PI * 2 + row * 0.13;
    const r = 2.35 - 0.16 * row - (i % 3 === 2 ? 0.9 : 0);
    o.position.set(r * Math.cos(a), 0.2 + 0.36 * row, r * Math.sin(a));
    o.rotation.set(random() * 3, random() * 3, random() * 3);
    o.scale.set(
      0.3 + 0.16 * random(),
      0.24 + 0.08 * random(),
      0.3 + 0.14 * random(),
    );
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
