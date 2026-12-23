import * as T from "three/webgpu";
import { altarX, ramp, rampHeight, woodTop } from "../altar.js";
import { relief } from "../desert.js";
import type { Dress } from "../wardrobe.js";
import type { Hand, Pose } from "../person.js";
import type { Face } from "../rig.js";
import type { Actor as Role, Animal, Copy, Visual } from "./lessons.js";
import { tr } from "./lessons.js";
import type { Run } from "./run.js";
import type { Performer, Stage } from "./stage.js";
import { spout } from "./models.js";
import {
  base,
  before,
  beside,
  blood as red,
  coverEdge,
  sprinkles,
  throws,
} from "./blood.js";
import {
  clamp,
  east,
  lerp,
  north,
  pulse,
  smoothstep,
  south,
  toward,
  west,
  type Spot,
} from "./track.js";

const V = T.Vector3;
const v = (x: number, y: number, z: number) => new V(x, y, z);
type Point = [number, number, number];
export type Shot = {
  from: [Point, Point];
  to?: [Point, Point];
  fov?: number;
};
export type Scene = {
  shot: Shot;
  // Strength of the altar fire, unless the update changes it.
  fire?: number;
  // A clear moment for people who prefer reduced motion.
  still?: number;
  update(t: number): void;
};

export const people = {
  aaron: tr(
    "Aaron, the high priest",
    "Arão, o sumo sacerdote",
    "Aarón, el sumo sacerdote",
  ),
  son: tr(
    "Aaron’s son, a priest",
    "Filho de Arão, sacerdote",
    "Hijo de Aarón, sacerdote",
  ),
  priest: tr("Priest", "Sacerdote", "Sacerdote"),
  israelite: tr("Worshipper", "Israelita", "Israelita"),
  family: tr("Family", "Família", "Familia"),
  moses: tr("Moses", "Moisés", "Moisés"),
  attendant: tr("Appointed man", "Homem designado", "Hombre designado"),
  people: tr("The people", "O povo", "El pueblo"),
};
const leads: Record<Role, { who: Copy; face: Face; dress: Dress }> = {
  israelite: { who: people.israelite, face: "elder", dress: "israelite" },
  priest: { who: people.priest, face: "priest", dress: "priest" },
  "high-priest": { who: people.aaron, face: "aaron", dress: "high-priest" },
  moses: { who: people.moses, face: "moses", dress: "moses" },
  attendant: { who: people.attendant, face: "young", dress: "attendant" },
};
const doing = {
  brings: tr("Brings the animal", "Traz o animal", "Trae el animal"),
  hand: tr(
    "Lays a hand on its head",
    "Põe a mão sobre a cabeça",
    "Pone la mano sobre la cabeza",
  ),
  both: tr(
    "Lays both hands and confesses",
    "Impõe as duas mãos e confessa",
    "Pone ambas manos y confiesa",
  ),
  receives: tr("Receives the offering", "Recebe a oferta", "Recibe la ofrenda"),
  gives: tr(
    "Hands over the offering",
    "Entrega a oferta",
    "Entrega la ofrenda",
  ),
  pays: tr("Repays the loss", "Restitui a perda", "Restituye la pérdida"),
  washes: tr(
    "Washes his hands and feet",
    "Lava as mãos e os pés",
    "Se lava las manos y los pies",
  ),
  blood: tr(
    "Applies the blood to the altar",
    "Aplica o sangue ao altar",
    "Aplica la sangre al altar",
  ),
  horns: tr(
    "Touches the horns of the altar",
    "Toca os chifres do altar",
    "Toca los cuernos del altar",
  ),
  sprinkles: tr(
    "Sprinkles seven times",
    "Asperge sete vezes",
    "Rocía siete veces",
  ),
  lays: tr(
    "Lays the portion on the fire",
    "Põe a parte sobre o fogo",
    "Pone la porción sobre el fuego",
  ),
  throws: tr(
    "Casts the grain on the fire",
    "Lança o cereal no fogo",
    "Echa el cereal al fuego",
  ),
  waits: tr("Assists", "Auxilia", "Ayuda"),
  watches: tr("Watches", "Observa", "Observa"),
  ashes: tr("Gathers the ashes", "Recolhe as cinzas", "Recoge las cenizas"),
  empties: tr("Empties the ashes", "Despeja as cinzas", "Vacía las cenizas"),
  wine: tr(
    "Pours the drink offering",
    "Derrama a libação",
    "Derrama la libación",
  ),
  lamps: tr(
    "Fills and trims the lamps",
    "Cuida das lâmpadas",
    "Cuida las lámparas",
  ),
  incense: tr(
    "Burns fragrant incense",
    "Queima incenso aromático",
    "Quema incienso aromático",
  ),
  bread: tr("Sets out the bread", "Arruma os pães", "Coloca los panes"),
  resin: tr(
    "Sets frankincense beside it",
    "Põe o incenso ao lado",
    "Pone el incienso al lado",
  ),
  eats: tr("Shares the meal", "Participa da refeição", "Comparte la comida"),
  lifts: tr(
    "Sets apart the priests’ share",
    "Separa a parte dos sacerdotes",
    "Aparta la porción sacerdotal",
  ),
  robes: tr(
    "Changes his garments",
    "Troca as vestes",
    "Se cambia de vestiduras",
  ),
  dresses: tr("Clothes Aaron", "Veste Arão", "Viste a Aarón"),
  clothed: tr(
    "Receives the garments",
    "Recebe as vestes",
    "Recibe las vestiduras",
  ),
  lots: tr("Casts the lots", "Lança as sortes", "Echa las suertes"),
  coals: tr(
    "Takes coals from the altar",
    "Toma brasas do altar",
    "Toma brasas del altar",
  ),
  cloud: tr(
    "Raises a cloud of incense",
    "Faz subir a nuvem de incenso",
    "Hace subir la nube de incienso",
  ),
  leads: tr(
    "Leads the goat away",
    "Conduz o bode para longe",
    "Lleva lejos el macho cabrío",
  ),
  blesses: tr("Blesses the people", "Abençoa o povo", "Bendice al pueblo"),
  falls: tr("Fall facedown", "Prostram-se", "Se postran"),
  enters: tr("Comes out of the tent", "Sai da tenda", "Sale de la tienda"),
  places: tr(
    "Sets the ark in place",
    "Põe a arca no lugar",
    "Coloca el arca en su lugar",
  ),
  presents: tr(
    "Presents the offering",
    "Apresenta a oferta",
    "Presenta la ofrenda",
  ),
  outside: tr("Stays outside", "Permanece do lado de fora", "Permanece afuera"),
  ordains: tr(
    "Marks ear, thumb and toe",
    "Marca orelha, polegar e dedo do pé",
    "Marca oreja, pulgar y dedo del pie",
  ),
};

// Hands that carry a round vessel at a point in the space of the figure.
function carry(pose: Pose, p: T.Vector3, r: number, weight = 1) {
  const hand = (side: number): Hand => ({
    at: v(p.x + side * r * 0.96, p.y - 0.12, p.z + 0.16),
    face: v(-side * 0.8, 0.6, 0).normalize(),
    point: v(-side * 0.28, 0.12, -1).normalize(),
    curl: 0.42,
    weight,
  });
  pose.left = hand(-1);
  pose.right = hand(1);
}
// One raised palm steadies a jug, a pan or a rope.
const fist = (side: number, at: T.Vector3, curl = 1.15): Hand => ({
  at,
  face: v(-side, 0, -0.15).normalize(),
  point: v(-side * 0.1, 0.1, -1).normalize(),
  curl,
});
// Close both hands around the handle of a pan, palms up. Grips are distances
// from the middle of the pan. The handle passes the right hip.
function shovel(
  pose: Pose,
  at: T.Vector3,
  tilt: number,
  grips: [number, number] = [0.5, 0.86],
) {
  const turn = new T.Euler(tilt, 0.3, 0, "YXZ");
  [-1, 1].forEach((side, i) => {
    const face = v(-side * 0.1, 1, 0.1).normalize(),
      point = v(-side, 0, -0.45).normalize();
    const hand: Hand = {
      at: v(0, 0.03, grips[i])
        .applyEuler(turn)
        .add(at)
        .addScaledVector(point, -0.125)
        .addScaledVector(face, -0.05),
      face,
      point,
      curl: 1.05,
    };
    if (side < 0) pose.left = hand;
    else pose.right = hand;
  });
  return turn;
}
function holdPan(
  s: Stage,
  pan: T.Object3D,
  by: Performer,
  at: T.Vector3,
  turn: T.Euler,
) {
  s.hold(pan, by, at);
  pan.rotation.set(turn.x, by.step.heading + turn.y, 0);
}
const over = (at: T.Vector3, weight: number): Hand => ({
  at: at.clone().add(v(0, 0.095, 0.17)),
  face: v(0, -1, -0.12).normalize(),
  point: v(0, -0.22, -1).normalize(),
  curl: 0.2,
  weight,
});
const blend = (a: T.Vector3, b: T.Vector3, k: number) => a.clone().lerp(b, k);

function lead(s: Stage, run: Run, text: Copy, dress?: Dress) {
  const { actor } = run.step;
  const it = leads[actor];
  const linen = run.linen && actor === "high-priest";
  return s.actor(it.face, dress ?? (linen ? "linen" : it.dress), it.who, text);
}

// ---------------------------------------------------------------- entrance

const headAt: Record<Animal, number> = {
  bull: 0.89,
  calf: 0.8,
  ram: 0.7,
  lamb: 0.6,
  goat: 0.66,
};
function presenting(
  s: Stage,
  run: Run,
  kind: Animal,
  mode: "bring" | "touch" | "lay" | "confess",
): Scene {
  const man = lead(
    s,
    run,
    mode === "bring"
      ? doing.brings
      : mode === "confess"
        ? doing.both
        : doing.hand,
  );
  const beast = s.beast(kind);
  const h = beast.height;
  const settled = mode === "lay" || mode === "confess";
  // The animal stops short of the priest. The man turns back to its head.
  const front = -2.3;
  const beside = kind === "bull" ? 0.66 : 0.5;
  const ahead = kind === "bull" ? 1.14 : 0.84;
  const centre = front + headAt[kind] * h;
  const place: Spot = [front - ahead, -beside];
  const crown: Spot = [front, 0];
  man.walk(
    settled ? [place] : [[place[0] + 8.4, 4.6], [place[0] + 5, 3], place],
    0,
    1.95,
    toward(place, crown),
  );
  beast.walk(
    settled
      ? [[centre, 0]]
      : [
          [centre + 8.4, 5],
          [centre + 4.6, 3.3],
          [centre, 0],
        ],
    0,
    1.95,
    west,
  );
  const priest =
    run.step.actor === "israelite"
      ? s.actor("priest", "priest", people.priest, doing.receives)
      : run.step.actor === "high-priest" || run.step.actor === "moses"
        ? s.actor(
            "young",
            run.step.actor === "moses" ? "priest" : "priest",
            people.son,
            doing.waits,
          )
        : undefined;
  priest?.walk([[-6.1, 1.2]], 0, 1, toward([-6.1, 1.2], [front, 0]));
  const done = man.end;
  const small =
    kind === "bull" ? 0 : kind === "goat" || kind === "ram" ? 0.35 : 0.75;
  return {
    shot: {
      from: [
        [3.4, 3.9, 8.6],
        [-1.7, 1.75, 0],
      ],
      to:
        kind === "bull"
          ? [
              [-0.4, 3.3, 7.6],
              [-2.3, 1.95, -0.2],
            ]
          : [
              [-0.6, 2.9, 5.9],
              [-2.7, 1.75, -0.1],
            ],
      fov: 40,
    },
    still: settled ? 4 : done + 3,
    update(t) {
      const touch =
        mode === "bring"
          ? 0
          : settled
            ? smoothstep(t, 0.7, 2.1)
            : smoothstep(t, done + 0.7, done + 2);
      beast.creature.pose(
        {
          travelled: beast.step.travelled,
          speed: beast.step.speed,
          dip: 0.1 + 0.12 * touch,
          turn: 0.1 * (1 - touch),
        },
        t + 3,
      );
      const top = man.local(beast.world(beast.creature.crown(v(0, 0, 0))));
      const pose: Pose = {
        look: blend(
          v(0, 3.3, -6),
          top,
          settled ? 1 : smoothstep(t, done - 0.8, done + 0.6),
        ),
        lean: touch * (0.1 + small * 0.42),
        crouch: touch * small * 0.3,
        nod: touch * (mode === "confess" ? 0.22 : 0.08),
      };
      const rest = v(0.34, 2.08, -0.42);
      if (mode === "confess") {
        pose.left = over(top.clone().add(v(-0.13, 0, 0)), touch);
        pose.right = over(top.clone().add(v(0.13, 0, 0)), touch);
      } else {
        pose.left = over(top, touch);
        pose.right = fist(1, rest);
      }
      man.pose(pose, t);
      const halter = beast.creature.halter(v(0, 0, 0));
      if (mode !== "confess") {
        const grip = man.world(man.person.grip(1, 0.05, 0.13, v(0, 0, 0)));
        s.effects.rope(
          halter,
          grip,
          lerp(0.16, 0.42, smoothstep(t, done - 0.6, done + 0.4)),
        );
      }
      priest?.pose(
        {
          look: priest.local(v(front, 2.6, 0)),
          ...foldedHands(smoothstep(t, done, done + 2) * 0.4),
        },
        t,
      );
    },
  };
}
// Hands clasped loosely before the sash while someone waits.
function foldedHands(open = 0): Pose {
  return {
    left: {
      at: v(-0.15 - 0.15 * open, 2.13, -0.4 - 0.1 * open),
      face: v(0.55, 0.3 + 0.6 * open, 0.6).normalize(),
      point: v(0.75, -0.2, -0.5).normalize(),
      curl: 0.4,
    },
    right: {
      at: v(0.16 + 0.15 * open, 2.17, -0.42 - 0.1 * open),
      face: v(-0.55, 0.3 + 0.6 * open, 0.6).normalize(),
      point: v(-0.75, -0.2, -0.5).normalize(),
      curl: 0.4,
    },
  };
}

function handing(
  s: Stage,
  run: Run,
  kind: "grain" | "bread" | "silver",
  text: Copy,
): Scene {
  const man = lead(s, run, text);
  const priest = s.actor("priest", "priest", people.priest, doing.receives);
  man.walk(
    [
      [3.6, 2.2],
      [0.8, 0.2],
      [-2.55, 0],
    ],
    0,
    1.95,
    west,
  );
  priest.walk(
    [
      [-6.4, 0.6],
      [-4.45, 0],
    ],
    1.6,
    1.6,
    east,
  );
  const dish = s.vessel(kind);
  const done = man.end;
  return {
    shot: {
      from: [
        [2.2, 3.5, 6.9],
        [-2.4, 1.95, 0],
      ],
      to: [
        [-0.9, 3.1, 5.3],
        [-3.5, 2.1, 0],
      ],
      fov: 40,
    },
    still: done + 1.2,
    update(t) {
      const give = smoothstep(t, done + 0.3, done + 1.7),
        take = smoothstep(t, done + 0.7, done + 1.7),
        away = smoothstep(t, done + 2.3, done + 3.7);
      const held = v(0, 2.13, -0.56);
      const offered = man.local(v(-3.5, 2.28, 0));
      const at = blend(held, offered, give);
      const own = priest.local(man.world(at.clone()));
      const keep = v(0, 2.13, -0.55);
      const mine: Pose = {
        look: man.local(v(-4.45, 3.3, 0)),
        lean: 0.12 * give * (1 - away),
      };
      carry(mine, at, 0.36, 1 - away);
      const theirs: Pose = {
        look: blend(own, v(0, 3.3, -2), smoothstep(t, done + 1.4, done + 2.6)),
        lean: 0.12 * take * (1 - away),
      };
      const mid = blend(own, keep, away);
      carry(theirs, mid, 0.36, take);
      man.pose(mine, t);
      priest.pose(theirs, t);
      if (away > 0) s.hold(dish, priest, mid);
      else s.hold(dish, man, at);
    },
  };
}

// The portion that belongs to the priests, eaten seated in the court.
function meal(s: Stage, run: Run, camp: boolean): Scene {
  const middle: Spot = camp ? [89, 0] : [-4.4, 3.2];
  const mat = s.prop("spread");
  mat.position.set(middle[0], camp ? relief(...middle) : 0, middle[1]);
  const seats: [number, number, Face, Dress][] = camp
    ? [
        [0, -1.55, "elder", "israelite"],
        [1.95, 0.1, "young", "attendant"],
        [-1.95, 0.2, "priest", "moses"],
      ]
    : [
        [
          0,
          -1.55,
          run.step.actor === "high-priest" ? "aaron" : "priest",
          run.step.actor === "high-priest" ? "high-priest" : "priest",
        ],
        [1.95, 0.1, "young", "priest"],
        [-1.95, 0.2, "elder", "priest"],
      ];
  const cast = seats.map(([x, z, face, dress], i) => {
    const who = camp
      ? i
        ? people.family
        : people.israelite
      : dress === "high-priest"
        ? people.aaron
        : i
          ? people.son
          : people.priest;
    const a = s.actor(face, dress, who, doing.eats);
    const spot: Spot = [middle[0] + x, middle[1] + z];
    a.walk([spot], 0, 1, toward(spot, middle));
    return a;
  });
  const breads = cast.map((_, i) => s.loaf(i, 0.13));
  return {
    shot: {
      from: [
        [middle[0] + 5.2, 4.3, middle[1] + 5.9],
        [middle[0], 1.05, middle[1] - 0.3],
      ],
      to: [
        [middle[0] + 3.6, 3.3, middle[1] + 5.5],
        [middle[0], 1.2, middle[1] - 0.4],
      ],
      fov: 40,
    },
    still: 4.2,
    update(t) {
      cast.forEach((a, i) => {
        // Reach, break the bread, then raise it, each at a different pace.
        const cycle = ((t + 1.1 + i * 1.7) % 5.4) / 5.4;
        const reach = pulse(cycle, 0.04, 0.18, 0.24, 0.38),
          bite = pulse(cycle, 0.42, 0.58, 0.72, 0.88);
        const lap = v(0.2, 1.28 - 0.0, -0.62),
          dish = v(0.14, 0.78, -0.98),
          mouth = v(0.055, 2.3, -0.36);
        const at = lap.clone().lerp(dish, reach).lerp(mouth, bite);
        const pose: Pose = {
          kneel: 1,
          crouch: 0.3,
          lean: 0.1 + 0.42 * reach + 0.05 * bite,
          nod: 0.12 + 0.05 * bite * Math.sin(t * 9),
          look: a
            .local(
              cast[(i + (Math.sin(t * 0.7 + i) > 0 ? 1 : 2)) % 3].world(
                v(0, 2.1, 0),
              ),
            )
            .lerp(v(0, 0.5, -1.4), 0.5 + 0.5 * reach),
          right: {
            at,
            face: v(-0.7, 0.55, 0.45 * bite).normalize(),
            point: v(-0.45, 0.25 + 0.5 * bite, -1 + 0.8 * bite).normalize(),
            curl: 0.85,
          },
          left: {
            at: v(-0.2, 1.24, -0.58),
            face: v(0.5, 0.85, 0).normalize(),
            point: v(0.45, -0.05, -1).normalize(),
            curl: 0.6,
          },
        };
        a.pose(pose, t);
        s.hold(breads[i], a, a.person.grip(1, 0.07, 0.15, v(0, 0, 0)));
        breads[i].visible = !(reach > 0.4 && cycle < 0.2);
      });
    },
  };
}

// ------------------------------------------------------------------- basin

// Hands and feet are washed "from" the basin (Ex 30:19), so a jug draws the
// water. Each entry gives a time, the foot of the jug, its tilt, its turn
// toward the other hand and the side of the hand that holds it.
type JugKey = [number, number, number, number, number, number, number];
const jugPath: JugKey[] = [
  [0, 0.62, 1.32, -0.12, 0, 0, 1],
  [0.55, 0.32, 2.12, -0.86, 0.1, 0, 1],
  [1, 0.17, 1.5, -1.2, 0.5, 0, 1],
  [1.4, 0.17, 1.5, -1.2, 0.5, 0, 1],
  [2, 0.46, 2.3, -0.82, 0.2, 0.75, 1],
  [2.3, 0.46, 2.3, -0.82, 0.98, 0.75, 1],
  [3.2, 0.46, 2.3, -0.82, 1.02, 0.75, 1],
  [3.7, 0, 2.12, -0.62, 0.1, 0, 0],
  [4.2, -0.46, 2.3, -0.82, 0.2, -0.75, -1],
  [4.5, -0.46, 2.3, -0.82, 0.98, -0.75, -1],
  [5.4, -0.46, 2.3, -0.82, 1.02, -0.75, -1],
  [6.2, -0.72, 0.98, -0.34, 0.2, -1.1, -1],
  [6.5, -0.72, 0.98, -0.34, 0.98, -1.1, -1],
  [7.6, -0.72, 0.98, -0.34, 1.02, -1.1, -1],
  [8.3, 0, 1.75, -0.62, 0.1, 0, 0],
  [9, 0.72, 0.98, -0.34, 0.2, 1.1, 1],
  [9.3, 0.72, 0.98, -0.34, 0.98, 1.1, 1],
  [10.4, 0.72, 0.98, -0.34, 1.02, 1.1, 1],
  [11.2, 0.62, 1.32, -0.12, 0, 0, 1],
];
function jugAt(u: number) {
  let i = 0;
  while (i < jugPath.length - 2 && u > jugPath[i + 1][0]) i++;
  const [a, b] = [jugPath[i], jugPath[i + 1]];
  const k = smoothstep(u, a[0], b[0]);
  const [, x, y, z, tilt, yaw, side] = a.map((n, j) => lerp(n, b[j], k));
  return { at: v(x, y, z), turn: new T.Euler(-tilt, yaw, 0, "YXZ"), side };
}
function washing(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.washes);
  man.walk(
    [
      [10.2, 1.3],
      [6.94, 0],
    ],
    0,
    2.1,
    west,
  );
  const jug = s.prop("ewer");
  const a = man.end - 0.5;
  const water = 0x9fd0dc;
  const handle = v(0, 0.43, 0.21);
  return {
    shot: {
      from: [
        [5.3, 3.1, -7.2],
        [6.5, 1.85, 0],
      ],
      to: [
        [4.2, 2.6, -5.6],
        [6.35, 1.65, 0],
      ],
      fov: 38,
    },
    still: a + 2.8,
    update(t) {
      const u = t - a;
      const { at, turn, side } = jugAt(u);
      const reach = pulse(u, 0.2, 1, 5.3, 6);
      const low = pulse(u, 5.4, 6.2, 10.6, 11.4);
      const first = pulse(u, 5.4, 6.1, 7.6, 8.1),
        second = pulse(u, 8.2, 8.9, 10.7, 11.3);
      const near = first > second ? -1 : 1;
      const pour =
        pulse(u, 2.15, 2.4, 3.1, 3.3) +
        pulse(u, 4.35, 4.6, 5.3, 5.5) +
        pulse(u, 6.35, 6.6, 7.5, 7.7) +
        pulse(u, 9.15, 9.4, 10.3, 10.5);
      const pose: Pose = {
        look: blend(v(0, 2, -1.25), v(near * 0.17, 0.1, -0.6), low),
        lean: 0.3 * reach + 0.42 * low,
        crouch: 0.4 * low,
        feet: [0.3 * first, 0.3 * second],
      };
      // The hand on the handle follows every turn of the jug.
      const grip = handle.clone().applyEuler(turn).add(at);
      const holding = (hand: number): Hand => ({
        at: grip.clone().add(v(hand * 0.055, 0.03, 0.13)),
        face: v(-hand, -0.1, -0.1).normalize(),
        point: v(-hand * 0.12, -0.18, -1).normalize(),
        curl: 1.1,
      });
      // The other hand turns in the stream, palm up, then palm down.
      const rub = Math.sin(u * 5.5);
      const wetHand = (hand: number): Hand => ({
        at: v(hand * 0.2 + 0.02 * rub, 2.12 + 0.02 * rub, -1.0),
        face: v(-hand * 0.35 * rub, 1, 0.15).normalize(),
        point: v(-hand * 0.75, 0.05, -0.75).normalize(),
        curl: 0.3 + 0.2 * rub,
      });
      // While the feet are washed it gathers the robe at the thigh.
      const gather = (hand: number): Hand => ({
        at: v(hand * 0.5, 1.5, -0.36),
        face: v(-hand * 0.6, 0, 0.6).normalize(),
        point: v(-hand * 0.1, -1, -0.3).normalize(),
        curl: 0.8,
      });
      const mix = (p: Hand, q: Hand, k: number): Hand => ({
        at: p.at.clone().lerp(q.at, k),
        face: p.face!.clone().lerp(q.face!, k),
        point: p.point!.clone().lerp(q.point!, k),
        curl: lerp(p.curl!, q.curl!, k),
        weight: 1,
      });
      const arm = (hand: number) => {
        // The free hand settles once the jug has moved to the other side.
        const held = smoothstep(side * hand, -0.35, 0.05);
        const free = mix(wetHand(hand), gather(hand), low);
        const out = mix(free, holding(hand), held);
        out.weight = hand > 0 ? 1 : pulse(u, 0.9, 1.9, 10.4, 11.2);
        return out;
      };
      pose.left = arm(-1);
      pose.right = arm(1);
      man.pose(pose, t);
      s.hold(jug, man, at);
      jug.rotation.set(turn.x, man.step.heading + turn.y, 0);
      if (pour > 0.05) {
        const lip = man.world(spout.clone().applyEuler(turn).add(at));
        const palm = man.person.grip(side > 0 ? 0 : 1, 0.05, 0.12, v(0, 0, 0));
        const target = low > 0.5 ? v(near * 0.205, 0.12, -0.5) : palm;
        s.effects.stream(
          lip,
          man.world(target.clone()),
          v(-0.02, 0.04, 0),
          water,
          pour,
          t,
        );
      }
      s.effects.puddle.visible = u > 6.6;
      s.effects.puddle.position.copy(man.world(v(0, 0.012, -0.48)));
      s.effects.puddle.scale.setScalar(0.46 * smoothstep(u, 6.5, 9.8));
      // Water runs off the hands back into the basin.
      const wet = pulse(u, 2.4, 2.6, 3.5, 4.1) + pulse(u, 4.6, 4.8, 5.5, 5.9);
      const drip = man.person.grip(u < 4.2 ? 0 : 1, -0.02, 0.12, v(0, 0, 0));
      for (let i = 0; i < 26; i++) {
        const c = (u * 1.7 + i / 13) % 1;
        const p = v(
          drip.x + 0.06 * Math.sin(i * 5),
          lerp(drip.y, 1.96, c * c),
          Math.min(-1.0, drip.z + 0.07 * Math.cos(i * 3)),
        );
        s.effects.bead(man.world(p), 0.0125 * wet, water, 1.8);
      }
    },
  };
}

// ------------------------------------------------------------------- altar

const stand = ramp.top + 0.62;
const atop = v(altarX, woodTop, 0);
const slope = ramp.height / ramp.run;
function climbing(a: Performer, from = 8.6) {
  a.walk(
    [
      [altarX, from],
      [altarX, stand],
    ],
    0,
    1.85,
    north,
  );
  a.ground = (_, z) => rampHeight(z);
  return (pose: Pose): Pose => ({ ...pose, slope });
}
const rampShot: Shot = {
  from: [
    [32.4, 8.4, 9.4],
    [23.2, 3.5, 2.6],
  ],
  to: [
    [29.6, 6.7, 6.2],
    [23, 3.55, 1],
  ],
  fov: 41,
};

// Portions already on the wood, and one more carried up the ramp.
function burning(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.lays);
  const up = climbing(man);
  const fatOnly = run.lesson.id === "sin";
  const kinds = fatOnly
    ? (["fat"] as const)
    : (["haunch", "ribs", "fat", "haunch", "ribs"] as const);
  const rest = kinds.map((kind, i) => {
    const item = s.cut(kind);
    const a = i * 2.2 + 0.4;
    return {
      item,
      x: fatOnly ? 0.5 : 0.95 * Math.cos(a),
      z: fatOnly ? -0.5 : 0.95 * Math.sin(a) - 0.25,
      turn: i * 1.3,
    };
  });
  const piece = s.cut(fatOnly ? "fat" : "haunch");
  const arrive = man.end;
  const release = arrive + 1.35,
    land = release + 0.42;
  return {
    shot: rampShot,
    still: land + 1.4,
    update(t) {
      const bend = pulse(
        t,
        arrive - 0.1,
        release - 0.1,
        release + 0.15,
        release + 1.5,
      );
      const free = smoothstep(t, release - 0.02, release + 0.2);
      const held = blend(v(0, 2.02, -0.55), v(0, 1.5, -0.98), bend);
      const pose: Pose = {
        lean: 0.05 + 0.58 * bend,
        crouch: 0.5 * bend,
        look: blend(
          man.local(atop.clone().setY(3.2)),
          man.local(v(altarX + 0.6, 9, -2)),
          smoothstep(t, land + 1.1, land + 2.8),
        ),
      };
      const w = 1 - smoothstep(t, release + 0.5, release + 1.6);
      const pray = smoothstep(t, land + 1.4, land + 2.8);
      for (const side of [-1, 1]) {
        const at = v(side * (0.2 + 0.16 * free), held.y - 0.1, held.z + 0.18);
        const hand: Hand = {
          at,
          face: v(-side * 0.25, 1, 0).normalize(),
          point: v(-side * 0.12, 0, -1).normalize(),
          curl: 0.42 - 0.25 * free,
          weight: w,
        };
        if (pray > 0) {
          hand.at = v(side * 0.42, lerp(1.9, 2.5, pray), -0.62);
          hand.face = v(-side * 0.3, 0.75, 0.2).normalize();
          hand.point = v(side * 0.1, 0.7, -0.7).normalize();
          hand.weight = pray;
          hand.curl = 0.15;
        }
        if (side < 0) pose.left = hand;
        else pose.right = hand;
      }
      man.pose(up(pose), t);
      const flight = clamp((t - release) / (land - release), 0, 1);
      const start = man.world(held.clone()),
        end = v(altarX + 0.1, 3.0, 1.15);
      piece.position.lerpVectors(start, end, flight);
      piece.position.y += 0.55 * flight * (1 - flight);
      piece.rotation.set(
        0.7 * Math.sin(flight * Math.PI) * 0.4,
        0.3 + 0.5 * flight,
        0.14 * flight,
      );
      for (const { item, x, z, turn } of rest) {
        item.position.set(altarX + x, 2.99, z);
        item.rotation.y = turn;
        s.char(item, 0.35 + 0.65 * smoothstep(t, land, land + 5));
      }
      s.char(piece, smoothstep(t, land + 0.4, land + 5.5));
      s.flame =
        0.72 -
        0.26 * pulse(t, land, land + 0.15, land + 0.3, land + 0.9) +
        0.72 * pulse(t, land + 0.45, land + 1.2, land + 3, land + 5.5);
      s.smoke = 0.3 + 0.62 * smoothstep(t, land + 0.3, land + 1.8);
    },
  };
}
function casting(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.throws);
  const up = climbing(man, 7.8);
  const dish = s.vessel("grain");
  const arrive = man.end;
  return {
    shot: rampShot,
    still: arrive + 1.95,
    update(t) {
      const u = t - arrive;
      const n = clamp(Math.floor((u - 0.35) / 1.9), 0, 2);
      const c = clamp((u - 0.35 - n * 1.9) / 1.9, 0, 1);
      const dip = pulse(c, 0.02, 0.2, 0.26, 0.44),
        fling = pulse(c, 0.42, 0.62, 0.7, 0.98);
      const bowl = v(-0.17, 2.0, -0.56);
      const pose: Pose = {
        lean: 0.08 + 0.3 * fling,
        look: man.local(atop.clone().setY(3.2)),
      };
      carry(pose, bowl, 0.36);
      pose.left!.at.set(bowl.x - 0.17, bowl.y - 0.17, bowl.z + 0.12);
      pose.left!.face = v(0.3, 1, 0).normalize();
      if (u > 0.2) {
        const at = v(0.26, 2.32, -0.5)
          .lerp(v(0.03, 2.16, -0.5), dip)
          .lerp(v(0.22, 2.0, -1.02), fling);
        pose.right = {
          at,
          face: v(-0.35, -0.8 + 1.1 * fling, 0).normalize(),
          point: v(-0.25 * (1 - fling), -0.8 * dip, -1).normalize(),
          curl: 1 - 0.85 * smoothstep(c, 0.56, 0.66),
          weight: smoothstep(u, 0.2, 0.6),
        };
      }
      man.pose(up(pose), t);
      s.hold(dish, man, bowl);
      const hand = man.world(v(0.2, 1.98, -1.4));
      const beat = arrive + 0.35 + n * 1.9 + 1.08;
      for (let i = 0; i < 3; i++)
        s.effects.toss(
          hand,
          v(altarX - 0.1 + 0.14 * i, 3.05, 0.9 - 0.3 * i),
          t,
          beat + i * 0.05,
          i === 2 ? 0xe9d3a0 : 0xf5e4bd,
          26,
          0.34,
          0.013,
        );
      const flare = [0, 1, 2].reduce(
        (sum, i) =>
          sum +
          pulse(
            u,
            0.35 + i * 1.9 + 1.45,
            0.35 + i * 1.9 + 1.65,
            0.35 + i * 1.9 + 1.8,
            0.35 + i * 1.9 + 2.7,
          ),
        0,
      );
      s.flame = 0.74 + 0.62 * flare;
      s.smoke = 0.28 + 0.4 * smoothstep(u, 1.5, 3);
      if (run.lesson.id !== "grain") {
        const under = s.cut("ribs");
        under.position.set(altarX + 0.2, 2.98, -0.7);
        s.char(under, 0.75);
      }
    },
  };
}

// The blood is thrown from the bowl against the side of the altar (Lev 1:5).
// He draws the bowl back to his hip, swings it forward and lets it fly.
function throwing(
  s: Stage,
  man: Performer,
  dish: T.Object3D,
  t: number,
  start: number,
) {
  const beat = 2.1,
    release = 0.53,
    u = (t - start) / beat;
  const n = clamp(Math.floor(u), 0, throws.length - 1);
  const c = clamp(u - n, 0, 1);
  const draw = pulse(c, 0.06, 0.36, 0.4, release),
    swing = pulse(c, 0.38, release + 0.03, 0.64, 0.92);
  const aim = (i: number) => {
    const p = man.local(throws[clamp(i, 0, throws.length - 1)].clone());
    return Math.atan2(-p.x, -p.z);
  };
  // Turn toward the next place between two throws.
  const angle =
    u < 0
      ? aim(0) * smoothstep(t, start - 0.5, start)
      : lerp(aim(n), aim(n + 1), smoothstep(c, 0.82, 1));
  const turn = new T.Euler(-1.15 * swing + 0.16 * draw, angle, 0, "YXZ");
  const facing = new T.Euler(0, angle, 0);
  const bowl = v(0, 2, -0.56)
    .lerp(v(0.2, 1.88, -0.47), draw)
    .lerp(v(0, 2.16, -0.92), swing);
  const pose: Pose = {
    look: man.local(throws[n].clone()),
    lean: 0.05 + 0.24 * swing - 0.04 * draw,
    turn: angle * 0.85 - 0.3 * draw + 0.12 * swing,
  };
  carry(pose, bowl, 0.36);
  for (const hand of [pose.left!, pose.right!])
    for (const p of [hand.at, hand.face!, hand.point!]) p.applyEuler(facing);
  bowl.applyEuler(facing);
  man.pose(pose, t);
  s.hold(dish, man, bowl);
  dish.rotation.set(turn.x, man.step.heading + turn.y, 0);
  throws.forEach((place, i) => {
    const at = start + (i + release) * beat;
    // The sheet leaves the lip of the bowl and breaks into drops.
    const lip = v(0, 2.2, -1.28).applyEuler(new T.Euler(0, aim(i), 0));
    for (const [count, spread, size] of [
      [16, 0.09, 0.04],
      [16, 0.24, 0.024],
    ])
      s.effects.toss(
        man.world(lip.clone()),
        place,
        t,
        at,
        red,
        count,
        spread,
        size,
      );
  });
  s.stains.onSides(i => t - start - (i + release) * beat - 0.36);
}

function applying(s: Stage, run: Run, horns: boolean): Scene {
  const man = lead(
    s,
    run,
    horns
      ? run.step.visual === "cleanse"
        ? doing.sprinkles
        : doing.horns
      : run.step.id === "consecrate"
        ? doing.ordains
        : doing.blood,
  );
  const dish = s.vessel("blood");
  // At arm's length for the horn, and two steps back to throw.
  const spot: Spot = horns ? [altarX + 3.35, 2.35] : [altarX + 4.2, -0.35];
  man.walk(
    [[31.4, 5.2], [29.2, spot[1]], spot],
    0,
    1.95,
    horns ? toward(spot, [altarX + 2.35, 2.1]) : west,
  );
  const arrive = man.end;
  const horn = v(altarX + 2.43, 3.6, 2.4);
  const cleanse = run.step.visual === "cleanse";
  return {
    shot: horns
      ? {
          from: [
            [33.4, 4.7, -4.8],
            [26.2, 2.4, 1.9],
          ],
          to: [
            [29.9, 4.1, -1.9],
            [25.75, 2.65, 2.15],
          ],
          fov: 40,
        }
      : {
          from: [
            [33.4, 4.3, 7.6],
            [25.9, 2.1, 0.5],
          ],
          to: [
            [30.9, 3.5, 5.4],
            [25.6, 2.1, 0.35],
          ],
          fov: 40,
        },
    still: arrive + 1.5,
    fire: 0.8,
    update(t) {
      if (!horns) {
        throwing(s, man, dish, t, arrive + 0.2);
        return;
      }
      const u = t - arrive - 0.3;
      const beat = 0.95;
      const total = cleanse ? 7 : 3;
      const n = clamp(Math.floor(u / beat), 0, total - 1);
      const c = u > 0 ? clamp((u - n * beat) / beat, 0, 1) : 0;
      const dip = pulse(c, 0, 0.22, 0.26, 0.45),
        out = pulse(c, 0.4, 0.66, 0.76, 1);
      const bowl = v(-0.2, 2.06, -0.55);
      const target = man.local(horn.clone());
      const pose: Pose = {
        look: blend(target, bowl, dip * 0.8),
        lean: 0.05 + 0.03 * out,
      };
      carry(pose, bowl, 0.36);
      pose.left!.at.set(bowl.x - 0.16, bowl.y - 0.18, bowl.z + 0.12);
      pose.left!.face = v(0.3, 1, 0).normalize();
      if (u > -0.3) {
        const reach = target.clone().add(v(0.02, -0.08, 0.36));
        const at = v(0.24, 2.4, -0.5)
          .lerp(v(0.0, 2.2, -0.47), dip)
          .lerp(reach, out);
        pose.right = {
          at,
          face: v(-0.4, -0.75 + 0.5 * out, -0.2).normalize(),
          point: v(-0.3 + 0.3 * out, -0.9 * dip + 0.2 * out, -1).normalize(),
          curl: 0.75 - 0.4 * out,
          weight: smoothstep(u, -0.3, 0.1),
        };
      }
      const last = u - total * beat;
      const emptying = !cleanse ? pulse(last, 0.2, 1, 2.3, 3) : 0;
      if (emptying) {
        bowl.lerp(v(0.22, 1.8, -0.66), emptying);
        pose.lean = 0.45 * emptying;
        pose.look = v(0, 0.3, -1.2);
        carry(pose, bowl, 0.36);
      }
      man.pose(pose, t);
      s.hold(dish, man, bowl);
      dish.rotation.x = -1.05 * emptying;
      if (emptying > 0.6)
        s.effects.stream(
          man.world(bowl.clone().add(v(0, -0.05, -0.37))),
          base.clone(),
          v(0, 0.02, 0),
          red,
          1.1,
          t,
        );
      // Every touch and every throw leaves its mark.
      const touched = clamp((u - 0.6 * beat) / beat, 0, 2.6);
      s.stains.onHorn(
        touched ? Math.floor(touched) + smoothstep(touched % 1, 0, 0.7) : 0,
      );
      if (!cleanse) s.stains.atBase(base, smoothstep(last, 0.75, 2.7));
      const landed = (i: number) => u - (i + 0.55) * beat - 0.38;
      if (cleanse) s.stains.onSide(landed);
      // A wet fingertip between the bowl and the altar.
      if (u > 0 && u < total * beat && c > 0.24 && c < 0.8)
        s.effects.bead(
          man.world(man.person.grip(1, 0.02, 0.27, v(0, 0, 0))),
          0.019,
          red,
        );
      if (cleanse)
        for (let i = 0; i < total; i++) {
          const start = arrive + 0.3 + i * beat + beat * 0.55;
          s.effects.toss(
            man.world(v(0.4, 2.52, -1.3)),
            sprinkles[i],
            t,
            start,
            red,
            8,
            0.12,
            0.017,
          );
        }
    },
  };
}

// An animal led to the north side, where the flock was offered (Lev 1:11).
function atAltar(s: Stage, run: Run, kind: Animal, count = 1): Scene {
  const man = lead(s, run, doing.presents);
  const herd = Array.from({ length: count }, (_, i) => s.beast(kind, i));
  const h = herd[0].height;
  const at: Spot = [21.9, -6.1];
  man.walk([[32.5, -2.2], [28, -5.6], at], 0, 1.95, east + 0.3);
  herd.forEach((beast, i) =>
    beast.walk(
      [
        [33 + h, -2.4 - i * 1.6],
        [28.6 + h, -5.4 - i * 1.7],
        [at[0] + 1.02 + h * (headAt[kind] + 0.14), at[1] + 0.42 - i * 1.75],
      ],
      0.35 + 0.15 * i,
      1.95,
      west,
    ),
  );
  const helper = s.actor("young", "priest", people.son, doing.waits);
  helper.walk([[19.4, -4.6]], 0, 1, toward([19.4, -4.6], [24, -6]));
  const done = man.end;
  return {
    shot: {
      from: [
        [31.8, 4.5, -14.6],
        [25, 1.8, -4.8],
      ],
      to: [
        [29.2, 3.7, -13.4],
        [23.6, 1.9, -5.1],
      ],
      fov: 41,
    },
    still: done + 1.8,
    fire: 0.85,
    update(t) {
      for (const [i, beast] of herd.entries())
        beast.creature.pose(
          {
            travelled: beast.step.travelled,
            speed: beast.step.speed,
            dip: 0.08,
          },
          t + i * 2 + 1,
        );
      const top = man.local(herd[0].world(herd[0].creature.crown(v(0, 0, 0))));
      const touch = smoothstep(t, done + 0.7, done + 1.9);
      const low = clamp((3 - h) / 1.7, 0, 1);
      man.pose(
        {
          look: blend(
            v(0, 3.2, -5),
            top,
            smoothstep(t, done - 0.8, done + 0.5),
          ),
          lean: touch * 0.36 * low,
          crouch: 0.22 * touch * low,
          right: over(top, touch),
          left: fist(-1, v(-0.3, 2.02, -0.44)),
        },
        t,
      );
      s.effects.rope(
        herd[0].creature.halter(v(0, 0, 0)),
        man.world(man.person.grip(1, 0.05, 0.13, v(0, 0, 0))),
        0.24,
      );
      helper.pose({ look: helper.local(v(24, 2.4, -6)), ...foldedHands() }, t);
    },
  };
}
function pouring(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.wine);
  const jug = s.prop("ewer");
  const spot: Spot = [altarX + 3.45, 0.9];
  man.walk([[30.6, 4.6], [29, 1.2], spot], 0, 1.95, west);
  const a = man.end;
  return {
    shot: {
      from: [
        [31.4, 4.3, 8.6],
        [26, 1.95, 0.8],
      ],
      to: [
        [28, 3.3, 7.6],
        [25.7, 1.85, 0.8],
      ],
      fov: 40,
    },
    still: a + 2,
    update(t) {
      const pour = pulse(t - a, 0.5, 1.5, 4.2, 5.1);
      const at = blend(v(0.04, 1.86, -0.5), v(0.02, 1.98, -0.62), pour);
      const pose: Pose = {
        lean: 0.14 * pour,
        look: blend(v(0, 3, -3), v(0, 0.6, -1.4), pour),
      };
      pose.right = fist(1, at.clone().add(v(0.03, 0.34, 0.27)));
      pose.left = {
        at: at.clone().add(v(-0.17, 0.02 + 0.1 * pour, 0.05)),
        face: v(0.6, 0.75, 0).normalize(),
        point: v(0.35, 0.1, -1).normalize(),
        curl: 0.5,
      };
      man.pose(pose, t);
      s.hold(jug, man, at);
      jug.rotation.x = -1.02 * pour;
      const flow = smoothstep(pour, 0.62, 0.92);
      if (flow > 0)
        s.effects.stream(
          man.world(spout.clone().applyEuler(jug.rotation).add(at)),
          man.world(v(0.02, 0.04, -1.22)),
          v(0, 0.02, 0),
          0x6b1524,
          flow * 1.15,
          t,
        );
    },
  };
}
function ashes(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.ashes, "linen");
  const pan = s.prop("ashpan");
  const heap = s.prop("heap");
  const spot: Spot = [altarX + 4.7, -0.2];
  heap.position.set(altarX + 3.55, 0, -0.2);
  man.walk([[31.5, 3.4], spot], 0, 1.9, west);
  const a = man.end;
  return {
    shot: {
      from: [
        [31.6, 3.8, 7],
        [27, 1.5, -0.1],
      ],
      to: [
        [28.6, 2.9, 6.4],
        [27, 1.3, -0.1],
      ],
      fov: 40,
    },
    still: a + 2.4,
    fire: 0.6,
    update(t) {
      const u = t - a;
      const down = pulse(u, 0.1, 1.1, 4.6, 5.8);
      const push = 0.5 - 0.5 * Math.cos(clamp(u - 1.2, 0, 3.2) * 3.9);
      const at = blend(
        v(-0.05, 1.93, -1.12),
        v(-0.05, 0.24 + 0.08 * push, -1.02 - 0.16 * push),
        down,
      );
      const pose: Pose = {
        kneel: down,
        lean: 0.06 + 0.98 * down,
        look: blend(v(0, 1.2, -2), at, 0.7),
      };
      const turn = shovel(pose, at, -0.62 * down, [
        0.5 + 0.06 * down,
        0.86 + 0.04 * down,
      ]);
      man.pose(pose, t);
      holdPan(s, pan, man, at, turn);
      pan
        .getObjectByName("bed")!
        .scale.setScalar(clamp(0.05 + (u - 1.4) / 2.4, 0.02, 1));
      heap.scale.setScalar(1 - 0.3 * smoothstep(u, 1.4, 4.4));
    },
  };
}
function coals(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.coals);
  const up = climbing(man, 7.4);
  const pan = s.prop("censer");
  const a = man.end;
  return {
    shot: rampShot,
    still: a + 1.8,
    update(t) {
      const reach = pulse(t - a, 0.2, 1.4, 2.3, 3.6);
      const at = blend(v(-0.05, 1.93, -1.12), v(-0.12, 0.62, -1.55), reach);
      const pose: Pose = {
        lean: 0.06 + 0.8 * reach,
        crouch: 0.95 * reach,
        look: at,
      };
      const turn = shovel(pose, at, -0.6 * reach, [
        0.5 + 0.1 * reach,
        0.86 + 0.06 * reach,
      ]);
      man.pose(up(pose), t);
      holdPan(s, pan, man, at, turn);
      pan.getObjectByName("bed")!.visible = t - a > 1.7;
      s.flame = 0.85;
      if (t - a > 2)
        s.haze(man.world(at.clone()), 0.5 * smoothstep(t - a, 2, 3.4));
    },
  };
}
function lifting(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.lifts);
  const helper = s.actor("elder", "priest", people.son, doing.waits);
  man.walk(
    [
      [30.8, 2.8],
      [28.2, 0.4],
    ],
    0,
    1.7,
    east + 0.55,
  );
  helper.walk([[29.9, -2.6]], 0, 1, toward([29.9, -2.6], [28.2, 0.4]));
  const piece = s.cut("haunch"),
    other = s.cut("ribs");
  const a = man.end;
  return {
    shot: {
      from: [
        [34.6, 4, 6.6],
        [28.4, 2, -0.5],
      ],
      to: [
        [33, 3.5, 5.6],
        [28.6, 2.15, -0.7],
      ],
      fov: 40,
    },
    still: a + 1.8,
    update(t) {
      const lift = pulse(t - a, 0.3, 1.8, 3.4, 4.8);
      const sway = 0.12 * Math.sin((t - a) * 2.4) * lift;
      const at = v(0, 2.02 + 0.72 * lift, -0.6 - 0.12 * lift + sway);
      const hold = (a2: Performer, p: T.Vector3, look: T.Vector3) => {
        const pose: Pose = { look };
        for (const side of [-1, 1]) {
          const hand: Hand = {
            at: v(side * 0.21, p.y - 0.09, p.z + 0.16),
            face: v(-side * 0.25, 1, 0).normalize(),
            point: v(-side * 0.15, 0.05, -1).normalize(),
            curl: 0.4,
          };
          if (side < 0) pose.left = hand;
          else pose.right = hand;
        }
        a2.pose(pose, t);
      };
      hold(man, at, blend(v(0, 3, -4), v(0, 4.6, -3), lift));
      hold(helper, v(0, 2, -0.58), helper.local(man.world(v(0, 3.2, 0))));
      s.hold(piece, man, at.clone().add(v(0.04, -0.06, 0)));
      s.hold(other, helper, v(0, 1.95, -0.6));
    },
  };
}

function crowd(s: Stage, spots: Spot[], center: Spot, text: Copy) {
  const looks: [Face, Dress][] = [
    ["elder", "israelite"],
    ["young", "attendant"],
    ["priest", "israelite"],
  ];
  return spots.map((spot, i) => {
    const [face, dress] = looks[i % 3];
    const a = s.actor(face, dress, people.people, text, i !== 1);
    a.walk([spot], 0, 1, toward(spot, center));
    return a;
  });
}
function blessing(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.blesses);
  man.walk(
    [
      [altarX + 3.5, 3.4],
      [altarX + 4.6, 0.4],
    ],
    0,
    1.7,
    east,
  );
  const watchers = crowd(
    s,
    [
      [33.6, 3.5],
      [34.4, -3.1],
      [35.6, -5.4],
    ],
    [altarX + 4.6, 0.4],
    doing.watches,
  );
  const a = man.end;
  for (const [i, kind] of (["haunch", "ribs", "fat"] as const).entries()) {
    const item = s.cut(kind);
    item.position.set(
      altarX + 0.7 * Math.cos(i * 2),
      2.98,
      0.7 * Math.sin(i * 2),
    );
    s.char(item, 0.2);
  }
  return {
    shot: {
      from: [
        [39.4, 4.7, 0.9],
        [28.6, 2.3, 0],
      ],
      to: [
        [37.4, 4.1, 0.6],
        [27.8, 2.7, 0.1],
      ],
      fov: 41,
    },
    still: a + 2,
    fire: 0.6,
    update(t) {
      const lift = smoothstep(t, a - 0.1, a + 1.7);
      const sway = 0.05 * Math.sin(t * 1.1);
      const hand = (side: number): Hand => ({
        at: v(
          side * (0.62 + 0.05 * lift),
          2.2 + 1.18 * lift + sway * 0.5,
          -0.55,
        ),
        face: v(-side * 0.1, -0.45, -1).normalize(),
        point: v(side * 0.12, 1, -0.35).normalize(),
        curl: 0.06,
        weight: lift,
      });
      man.pose(
        {
          left: hand(-1),
          right: hand(1),
          look: v(0, 3.2, -6),
          turn: 0.1 * Math.sin(t * 0.6),
        },
        t,
      );
      watchers.forEach((w, i) =>
        w.pose(
          {
            look: w.local(man.world(v(0, 3.4, 0))),
            nod: 0.32 * smoothstep(t, a + 1.2 + i * 0.3, a + 2.6 + i * 0.3),
            ...foldedHands(),
          },
          t,
        ),
      );
    },
  };
}
function glory(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.watches);
  man.walk(
    [[altarX + 4.4, 4.7]],
    0,
    1,
    toward([altarX + 4.4, 4.7], [altarX, 0]),
  );
  const witnesses = crowd(
    s,
    [
      [30.6, 2.6],
      [32.2, -0.2],
      [30.4, -3.1],
    ],
    [altarX, 0],
    doing.falls,
  );
  const cuts = (["haunch", "ribs", "fat", "haunch"] as const).map((kind, i) => {
    const item = s.cut(kind);
    item.position.set(
      altarX + 0.8 * Math.cos(i * 1.7),
      2.98,
      0.8 * Math.sin(i * 1.7),
    );
    item.rotation.y = i;
    return item;
  });
  return {
    shot: {
      from: [
        [38.6, 6.3, 7.6],
        [26.8, 2.5, 0],
      ],
      to: [
        [36.4, 5.4, 6.6],
        [27, 2.2, 0],
      ],
      fov: 43,
    },
    still: 5,
    update(t) {
      const blaze = smoothstep(t, 0.9, 1.35);
      s.flame = 0.22 + blaze * (1.55 - 0.5 * smoothstep(t, 4, 7));
      s.smoke = 0.12 + 0.7 * smoothstep(t, 1.4, 3);
      for (const item of cuts) s.char(item, smoothstep(t, 1.3, 5));
      const awe = pulse(t, 1, 1.5, 6.5, 8);
      const shield = (side: number): Hand => ({
        at: v(side * 0.5, 2.75, -0.7),
        face: v(0, 0, -1),
        point: v(-side * 0.1, 1, -0.2).normalize(),
        curl: 0.1,
        weight: awe,
      });
      man.pose(
        {
          left: shield(-1),
          right: shield(1),
          lean: -0.09 * awe,
          look: man.local(v(altarX, 4.6, 0)),
        },
        t,
      );
      witnesses.forEach((w, i) => {
        const u = t - 1.35 - i * 0.24;
        const kneel = smoothstep(u, 0, 1.3),
          bow = smoothstep(u, 1, 2.6);
        const reach = smoothstep(u, 0.75, 1.9);
        const hand = (side: number): Hand => ({
          at: v(
            side * lerp(0.42, 0.34, bow),
            lerp(1.3, 0.09, smoothstep(bow, 0, 0.75)),
            lerp(-0.7, -0.98, bow),
          ),
          face: v(0, -1, 0),
          point: v(-side * 0.12, 0.02, -1).normalize(),
          curl: 0.04,
          weight: reach,
        });
        w.pose(
          {
            kneel,
            bow,
            left: hand(-1),
            right: hand(1),
            look: kneel < 0.7 ? w.local(v(altarX, 4.4, 0)) : undefined,
            nod: 0.2 * bow,
          },
          t,
        );
      });
    },
  };
}

// --------------------------------------------------------------- inside

const inside = (
  from: Point,
  look: Point,
  to: Point = from,
  end: Point = look,
): Shot => ({ from: [from, look], to: [to, end], fov: 52 });
function lamps(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.lamps);
  const jug = s.prop("ewer", "gold");
  jug.scale.setScalar(0.62);
  // The branches run along this line on the turned stand.
  const along = v(Math.cos(0.92), 0, Math.sin(0.92));
  const lamp = (i: number) => v(-20, 2.9, 3).addScaledVector(along, i * 0.375);
  const front = v(-Math.sin(0.92), 0, Math.cos(0.92)).multiplyScalar(-1);
  const spot = v(-20, 0, 3).addScaledVector(front, 0.98);
  const face = Math.atan2(front.x, front.z);
  man.walk(
    [
      [-15, 0.4],
      [spot.x + 0.4, spot.z - 0.6],
      [spot.x, spot.z],
    ],
    0,
    1.7,
    face,
  );
  const a = man.end;
  return {
    shot: inside(
      [-23.6, 3.55, 1],
      [-19.8, 2.3, 2.3],
      [-22.9, 3.4, 1.35],
      [-19.7, 2.5, 2.4],
    ),
    still: a + 1.5,
    update(t) {
      const u = Math.max(0, t - a - 0.2) / 1.25;
      const n = Math.min(6, Math.floor(u)),
        c = clamp(u - n, 0, 1);
      const order = [0, -1, 1, -2, 2, -3, 3];
      const now = man.local(lamp(order[n]));
      const next = man.local(lamp(order[Math.min(6, n + 1)]));
      const move = smoothstep(c, 0.68, 1);
      const target = now.lerp(next, move);
      const pour = pulse(c, 0.12, 0.3, 0.52, 0.68) * (t > a ? 1 : 0);
      const ready = smoothstep(t, a - 0.4, a + 0.3);
      const at = blend(
        v(0.22, 2, -0.45),
        target.clone().add(v(0.02, -0.08, 0.27)),
        ready,
      );
      const pose: Pose = {
        look: target,
        lean: 0.07 * ready,
        turn: clamp(-target.x * 0.22, -0.25, 0.25),
      };
      pose.right = fist(1, at.clone().add(v(0.02, 0.24, 0.16)));
      pose.left = {
        at: at.clone().add(v(-0.16, 0.02, 0.06)),
        face: v(0.7, 0.6, 0).normalize(),
        point: v(0.3, 0.15, -1).normalize(),
        curl: 0.45,
        weight: 0.85,
      };
      man.pose(pose, t);
      s.hold(jug, man, at);
      jug.rotation.x = -0.72 * pour;
      if (pour > 0.55)
        s.effects.stream(
          man.world(
            spout.clone().multiplyScalar(0.62).applyEuler(jug.rotation).add(at),
          ),
          man.world(target.clone().setY(target.y - 0.03)),
          v(0, 0, 0),
          0xd8a22c,
          0.5 * pour,
          t,
        );
    },
  };
}
function tableService(s: Stage, run: Run): Scene {
  const resin = run.step.id === "resin";
  const man = lead(s, run, resin ? doing.resin : doing.bread);
  man.walk(
    [
      [-15.2, 1.7],
      [-19.1, 1.4],
      [-19.95, -1.93],
    ],
    0,
    1.7,
    north + 0.1,
  );
  const helper =
    run.step.actor === "priest"
      ? s.actor("young", "priest", people.priest, doing.waits)
      : undefined;
  // The helper stands within reach and holds out the stack.
  const aside: Spot = resin ? [-18.1, -0.9] : [-18.6, -1.85];
  helper?.walk(
    [aside],
    0,
    1,
    toward(aside, resin ? [-19.9, -2.6] : [-20.2, -2.02]),
  );
  const a = man.end;
  const loaves = resin
    ? []
    : Array.from({ length: 6 }, (_, i) => s.loaf(i, 0.25));
  const dish = resin ? s.vessel("grain") : undefined;
  if (dish) dish.scale.setScalar(0.55);
  return {
    // With two at the table, look from the side that shows them apart.
    shot:
      helper && !resin
        ? inside(
            [-22.5, 3.6, 2.2],
            [-19.4, 1.95, -1.9],
            [-21.8, 3.4, 1.6],
            [-19.4, 1.9, -2.1],
          )
        : inside(
            [-23.6, 3.6, 0.9],
            [-19.5, 1.95, -1.9],
            [-22.9, 3.35, 0.1],
            [-19.6, 1.95, -2.1],
          ),
    still: a + 1.4,
    update(t) {
      const beat = 1.25;
      s.bread.visible = resin || t > a + 6 * beat;
      const u = Math.max(0, t - a) / beat;
      const n = Math.min(5, Math.floor(u)),
        c = u >= 6 ? 1 : clamp(u - n, 0, 1);
      const stack = (i: number) =>
        v(
          -20 + (i % 2 ? 0.31 : -0.31),
          1.575 + 0.102 * Math.floor(i / 2) + 0.03,
          -3,
        );
      const put = smoothstep(c, 0.12, 0.62),
        back = smoothstep(c, 0.7, 1);
      const chest = v(0, 1.98, -0.55);
      if (dish) {
        const go = pulse(t - a, 0.3, 1.7, 2.6, 4);
        const at = blend(chest, man.local(v(-19.7, 1.78, -2.7)), go);
        const pose: Pose = { lean: 0.55 * go, crouch: 0.25 * go, look: at };
        carry(pose, at, 0.2);
        man.pose(pose, t);
        const put2 = smoothstep(t - a, 1.7, 1.9);
        if (put2 < 1) s.hold(dish, man, at);
        else dish.position.set(-19.7, 1.62, -2.68);
      } else {
        const on = man.local(stack(n));
        // The next loaf waits on top of the stack that the helper holds.
        const pile = (i: number) => v(0, 1.94 + 0.095 * (5 - i), -0.6);
        const source = (i: number) =>
          helper ? man.local(helper.world(pile(Math.min(5, i)))) : chest;
        const from = source(n);
        const at = blend(
          blend(from, on, put),
          n < 5 ? source(n + 1) : chest,
          back,
        );
        at.y += 0.12 * Math.sin(Math.PI * put) * (1 - back);
        const down = put * (1 - back);
        const pose: Pose = {
          lean: 0.05 + 0.7 * down,
          crouch: 0.4 * down,
          turn: helper && !(n === 5 && back > 0) ? -0.85 * (1 - down) : 0,
          look: blend(at, on, 0.4 + 0.3 * down),
        };
        const started = smoothstep(t, a - 0.6, a);
        const rest = blend(chest, at, helper ? started : 1);
        if (pose.turn) pose.turn *= started;
        carry(
          pose,
          rest,
          0.25,
          u >= 6 ? 1 - smoothstep(t, a + 6.3 * beat, a + 7 * beat) : 1,
        );
        man.pose(pose, t);
        loaves.forEach((bread, i) => {
          bread.visible = !s.bread.visible;
          if (i < n || (i === n && put >= 1)) bread.position.copy(stack(i));
          else if (helper && (i > n || c < 0.12))
            s.hold(bread, helper, pile(i));
          else if (i === n || (i === n + 1 && put >= 1))
            s.hold(bread, man, i === n ? at : chest);
          else bread.visible = false;
        });
      }
      if (helper) {
        const pose: Pose = { look: helper.local(v(-19.8, 2, -2.6)) };
        if (resin) Object.assign(pose, foldedHands());
        else carry(pose, v(0, 1.94, -0.6), 0.25, s.bread.visible ? 0.5 : 1);
        helper.pose(pose, t);
      }
    },
  };
}
function incense(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.incense);
  man.walk(
    [
      [-19.6, 0.7],
      [-25.55, 0],
    ],
    0,
    1.75,
    west,
  );
  const dish = s.vessel("grain");
  dish.scale.setScalar(0.62);
  const a = man.end;
  return {
    shot: inside(
      [-28.9, 3.5, 3.9],
      [-26, 2.2, -0.1],
      [-28.7, 3.35, 3.4],
      [-26.1, 2.35, 0],
    ),
    still: a + 2.4,
    update(t) {
      const u = t - a;
      const n = clamp(Math.floor(u / 1.7), 0, 2),
        c = clamp((u - n * 1.7) / 1.7, 0, 1);
      const dip = u < 0 ? 0 : pulse(c, 0.02, 0.2, 0.25, 0.42),
        give = u < 0 ? 0 : pulse(c, 0.4, 0.62, 0.78, 1);
      const bowl = v(-0.2, 2.08, -0.5);
      const pose: Pose = {
        look: v(0, 2.2, -1.4),
        lean: 0.05 + 0.13 * give,
        nod: 0.05,
      };
      pose.left = {
        at: bowl.clone().add(v(-0.1, -0.13, 0.14)),
        face: v(0.3, 1, 0).normalize(),
        point: v(0.25, 0, -1).normalize(),
        curl: 0.5,
      };
      const at = v(0.22, 2.38, -0.5)
        .lerp(v(0, 2.2, -0.42), dip)
        .lerp(v(0.03, 2.58, -1.0), give);
      pose.right = {
        at,
        face: v(-0.3, -0.95, 0).normalize(),
        point: v(-0.15, -0.75 * dip - 0.25, -1).normalize(),
        curl: 0.95 - 0.45 * give,
      };
      man.pose(pose, t);
      s.hold(dish, man, bowl);
      const from = man.world(v(0, 2.42, -1.3));
      for (let i = 0; i < 3; i++)
        s.effects.toss(
          from,
          v(-27, 2.08, 0.05 * i),
          t,
          a + i * 1.7 + 1.0,
          0xe8c878,
          12,
          0.07,
          0.009,
        );
      s.haze(v(-27, 2.15, 0), 0.35 + 0.65 * smoothstep(u, 1.2, 4.5));
    },
  };
}
function beforeArk(s: Stage, run: Run): Scene {
  const { visual } = run.step;
  const entry = visual === "entry",
    dedicate = visual === "dedicate";
  const man = lead(
    s,
    run,
    entry ? doing.cloud : dedicate ? doing.places : doing.sprinkles,
  );
  man.walk(
    entry
      ? [
          [-31.1, 0.3],
          [-32.3, 0],
        ]
      : [[dedicate ? -32.72 : -32.35, 0]],
    0,
    1.3,
    west,
  );
  const pan = entry ? s.prop("censer") : undefined;
  const dish = !entry && !dedicate ? s.vessel("blood") : undefined;
  const again = visual === "people";
  const cover = again ? beside(coverEdge) : coverEdge,
    places = again ? before.map(beside) : before;
  const helper = dedicate
    ? s.actor("aaron", "tunic", people.aaron, doing.watches)
    : undefined;
  helper?.walk([[-32, 3]], 0, 1, toward([-32, 3], [-35, 0]));
  return {
    // The blood goes on the east side, so watch it from there.
    shot: dish
      ? inside(
          [-31, 3.5, -4.1],
          [-33.5, 1.55, 0],
          [-31.3, 3, -3.6],
          [-33.5, 1.5, 0.02],
        )
      : inside(
          [-38.4, 3.8, -4],
          [-33.9, 1.75, 0.1],
          [-37.6, 3.6, -4],
          [-33.6, 1.9, 0.1],
        ),
    still: dish ? 7.5 : 3.4,
    update(t) {
      if (pan) {
        const low = smoothstep(t, 2, 3.4);
        const at = blend(v(-0.14, 1.95, -1.12), v(-0.14, 1.85, -1.14), low);
        const pose: Pose = {
          look: v(0, 1.8, -2.4),
          nod: 0.12,
          lean: 0.06 + 0.1 * low,
        };
        const turn = shovel(pose, at, 0);
        man.pose(pose, t);
        holdPan(s, pan, man, at, turn);
        s.haze(
          man.world(at.clone()),
          0.4 + 0.6 * smoothstep(t, 1.4, 4),
          1 + 1.1 * smoothstep(t, 2, 6),
        );
        return;
      }
      if (dish) {
        // Once on the cover, then seven times before it (Lev 16:14).
        const u = (t - 0.9) / 0.92;
        const n = clamp(Math.floor(u), 0, 7),
          c = u < 0 ? 0 : clamp(u - n, 0, 1);
        const dip = pulse(c, 0, 0.22, 0.26, 0.45),
          out = pulse(c, 0.4, 0.62, 0.74, 1);
        const bowl = v(-0.22, 2.02, -0.52);
        const pose: Pose = {
          look: n ? v(0, 0.7, -1.6) : v(0, 1.7, -2),
          lean: 0.12 + 0.1 * out,
          nod: 0.05,
        };
        pose.left = {
          at: bowl.clone().add(v(-0.14, -0.17, 0.12)),
          face: v(0.3, 1, 0).normalize(),
          point: v(0.25, 0, -1).normalize(),
          curl: 0.5,
        };
        const at = v(0.24, 2.32, -0.5)
          .lerp(v(0, 2.16, -0.45), dip)
          .lerp(v(0.3, 2.2, -1.05), out);
        pose.right = {
          at,
          face: v(-0.35, -0.9 + 0.5 * out, 0).normalize(),
          point: v(-0.2 + 0.2 * out, -0.8 * dip - 0.1, -1).normalize(),
          curl: 0.7 - 0.4 * out,
        };
        man.pose(pose, t);
        s.hold(dish, man, bowl);
        for (let i = 0; i < 8; i++)
          s.effects.toss(
            man.world(v(0.28, 2.15, -1.3)),
            i ? places[i - 1] : cover,
            t,
            0.9 + i * 0.92 + 0.55,
            red,
            5,
            0.09,
            0.014,
          );
        const landed = (i: number) => t - (0.9 + i * 0.92 + 0.55) - 0.38;
        s.stains.onCover(landed(0), cover);
        s.stains.onGround(i => landed(i + 1), places);
        if (c > 0.24 && c < 0.6 && u > 0 && u < 8)
          s.effects.bead(
            man.world(man.person.grip(1, 0.02, 0.27, v(0, 0, 0))),
            0.017,
            red,
          );
        s.haze(v(-34.6, 1.7, 1), 0.3, 1.4);
        return;
      }
      const touch = pulse(t, 0.6, 2, 5, 6.5);
      const hand = (side: number): Hand => ({
        at: v(side * 0.4, 2.05 - 0.27 * touch, -0.6 - 0.24 * touch),
        face: v(-side * 0.5, -0.8, 0).normalize(),
        point: v(0, -0.25, -1).normalize(),
        curl: 0.3,
        weight: 0.4 + 0.6 * touch,
      });
      man.pose(
        {
          left: hand(-1),
          right: hand(1),
          lean: 0.42 * touch,
          look: v(0, 1.8, -2.5),
        },
        t,
      );
      helper?.pose({ look: helper.local(v(-35, 2, 0)), ...foldedHands() }, t);
    },
  };
}
function robing(s: Stage, run: Run): Scene {
  // Out of the regalia for the inner service, and back into it later.
  const back = run.step.visual === "change";
  const man = lead(s, run, doing.robes, "high-priest");
  const at: Spot = back ? [-20.4, 0.1] : [-3.6, 0.3];
  man.walk([at], 0, 1, back ? east - 0.35 : east - 0.5);
  const helper = back
    ? undefined
    : s.actor("priest", "priest", people.son, doing.waits);
  helper?.walk([[-5.5, 2.1]], 0, 1, toward([-5.5, 2.1], at));
  const order = [
    "plate",
    "turban",
    "breastpiece",
    "ephod",
    "robe",
    "sash",
  ] as const;
  return {
    shot: back
      ? inside(
          [-14.8, 3.2, 1.5],
          [-20.4, 2.05, 0],
          [-16, 3, 1.3],
          [-20.4, 2.15, 0],
        )
      : {
          from: [
            [1.5, 3.2, 4.4],
            [-3.7, 2.05, 0.3],
          ],
          to: [
            [0.5, 3, 3.6],
            [-3.7, 2.15, 0.3],
          ],
          fov: 38,
        },
    still: 6,
    update(t) {
      const done = 1.1 * order.length + 0.6;
      man.dress(!back && t > done ? "linen" : "high-priest");
      order.forEach((layer, i) => {
        const k = back
          ? smoothstep(
              t,
              0.5 + (order.length - 1 - i) * 1.05,
              1.6 + (order.length - 1 - i) * 1.05,
            )
          : 1 - smoothstep(t, 0.4 + i * 1.05, 1.5 + i * 1.05);
        man.person.garments.worn[layer] = k;
      });
      const reach = pulse(t, 0.2, 0.9, 5.8, 7);
      const lift = 0.5 + 0.5 * Math.sin(t * 1.5);
      const hand = (side: number): Hand => ({
        at: v(side * lerp(0.3, 0.42, lift), lerp(2.35, 3.2, lift), -0.42),
        face: v(-side * 0.7, 0, 0.7).normalize(),
        point: v(-side * 0.3, 0.9, -0.3).normalize(),
        curl: 0.55,
        weight: reach,
      });
      man.pose({ left: hand(-1), right: hand(1), look: v(0, 3.1, -5) }, t);
      helper?.pose(
        { look: helper.local(v(at[0], 3, at[1])), ...foldedHands(0.7) },
        t,
      );
    },
  };
}
function clothing(s: Stage, run: Run): Scene {
  const moses = lead(s, run, doing.dresses);
  const aaron = s.actor("aaron", "high-priest", people.aaron, doing.clothed);
  const son = s.actor("young", "tunic", people.son, doing.waits);
  const other = s.actor("priest", "tunic", people.son, doing.waits, false);
  aaron.walk([[-4.6, 0.4]], 0, 1, east);
  son.walk([[-5.2, -2]], 0, 1, east - 0.2);
  other.walk([[-5.4, 2.7]], 0, 1, east + 0.25);
  moses.walk([[-3.4, 1.35]], 0, 1, toward([-3.4, 1.35], [-4.6, 0.4]));
  const layers = [
    "sash",
    "robe",
    "ephod",
    "breastpiece",
    "turban",
    "plate",
  ] as const;
  const height = [2.1, 2.9, 2.85, 2.6, 3.5, 3.5];
  return {
    shot: {
      from: [
        [1.6, 3.5, -5.2],
        [-4.4, 2, 0.4],
      ],
      to: [
        [0.9, 3.2, -3.7],
        [-4.3, 2.1, 0.6],
      ],
      fov: 39,
    },
    still: 8,
    update(t) {
      const beat = 1.35;
      const n = clamp(Math.floor((t - 0.5) / beat), 0, 5),
        c = clamp((t - 0.5 - n * beat) / beat, 0, 1);
      layers.forEach((layer, i) => {
        aaron.person.garments.worn[layer] = smoothstep(
          t,
          0.5 + i * beat,
          0.5 + (i + 0.85) * beat,
        );
      });
      const finished = t > 0.5 + 6 * beat;
      if (finished) {
        son.dress("priest");
        other.dress("priest");
      } else {
        son.dress("tunic");
        other.dress("tunic");
      }
      const work = finished
        ? 1 - smoothstep(t, 0.5 + 6 * beat, 1.7 + 6 * beat)
        : smoothstep(t, 0.1, 0.8);
      const target = moses.local(aaron.world(v(0, height[n] - 0.05, -0.2)));
      const hand = (side: number): Hand => ({
        at: v(
          target.x + side * 0.27,
          Math.min(3.36, target.y + 0.45 * (1 - smoothstep(c, 0, 0.8))),
          target.z + 0.42,
        ),
        face: v(-side * 0.9, -0.2, -0.2).normalize(),
        point: v(-side * 0.15, 0, -1).normalize(),
        curl: 0.5,
        weight: work,
      });
      moses.pose(
        { left: hand(-1), right: hand(1), look: target, lean: 0.08 },
        t,
      );
      aaron.pose({ look: blend(v(0, 3.2, -4), v(-1.2, 3.3, -1.2), 0.4) }, t);
      son.pose({ look: son.local(v(-4.6, 3.1, 0.4)), ...foldedHands() }, t);
      other.pose({ look: other.local(v(-4.6, 3.1, 0.4)), ...foldedHands() }, t);
    },
  };
}
function lots(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.lots);
  man.walk([[-4.5, 0]], 0, 1, east);
  const goats = [0, 1].map(i => s.beast("goat", i));
  goats.forEach((g, i) =>
    g.walk([[-1.5, i ? 1.35 : -1.35]], 0, 1, west + (i ? 0.3 : -0.3)),
  );
  const helper = s.actor("young", "priest", people.son, doing.waits);
  helper.walk([[-5.8, -2.3]], 0, 1, toward([-5.8, -2.3], [-2, 0]));
  const dish = s.vessel("silver");
  return {
    shot: {
      from: [
        [3.6, 3.7, 3.4],
        [-3.2, 1.8, -0.1],
      ],
      to: [
        [2.4, 3.5, 2.7],
        [-3.4, 1.95, 0],
      ],
      fov: 41,
    },
    still: 3.6,
    update(t) {
      goats.forEach((g, i) =>
        g.creature.pose({ turn: i ? 0.12 : -0.12 }, t + i * 3),
      );
      const draw = pulse(t, 0.8, 2, 2.6, 3.6);
      const show = pulse(t, 2.7, 3.9, 6.6, 8);
      const bowl = v(-0.12, 2.0, -0.55);
      const pose: Pose = { look: blend(bowl, v(0.6, 1.8, -3), show) };
      carry(pose, bowl, 0.36, 1 - 0.0);
      pose.left!.weight = 1 - show;
      const hand = (side: number, weight: number): Hand => ({
        at: v(side * 0.24, 2.4, -0.5)
          .lerp(v(side * 0.02, 2.18, -0.45), draw)
          .lerp(v(side * 0.72, 2.32, -0.9), show),
        face: v(-side * 0.2, 0.4, -0.8).normalize(),
        point: v(side * 0.2 * show, -0.6 * draw + 0.5 * show, -1).normalize(),
        curl: 0.95,
        weight,
      });
      pose.right = hand(1, 1);
      if (show > 0) pose.left = hand(-1, 1);
      man.pose(pose, t);
      dish.visible = show < 0.05;
      s.hold(dish, man, bowl);
      if (show > 0.05)
        for (const i of [0, 1])
          s.effects.bead(
            man.world(man.person.grip(i, 0.09, 0.2, v(0, 0, 0))),
            0.055,
            i ? 0xe9e2d2 : 0x4b3a2c,
            0.6,
          );
      helper.pose({ look: helper.local(v(-0.8, 1.8, 0)), ...foldedHands() }, t);
    },
  };
}
function comingOut(s: Stage, run: Run): Scene {
  const moses = lead(s, run, doing.enters);
  const aaron = s.actor("aaron", "high-priest", people.aaron, doing.blesses);
  moses.walk(
    [
      [-14, 0.8],
      [-9.6, 1.2],
      [-4.4, 1.7],
    ],
    0,
    1.75,
    east,
  );
  aaron.walk(
    [
      [-15.6, 1.5],
      [-9.8, 1.25],
      [-4.6, -0.7],
    ],
    0.5,
    1.75,
    east,
  );
  const watchers = crowd(
    s,
    [
      [3.6, 3.4],
      [4.2, -3.1],
    ],
    [-4.5, 0.4],
    doing.watches,
  );
  s.open = true;
  const a = aaron.end;
  return {
    shot: {
      from: [
        [4, 3.7, 7.4],
        [-5.8, 2.2, 0.4],
      ],
      to: [
        [2.9, 3.4, 5.6],
        [-5.4, 2.4, 0.5],
      ],
      fov: 41,
    },
    still: a + 1.8,
    update(t) {
      const lift = smoothstep(t, a, a + 1.7);
      const hand = (side: number): Hand => ({
        at: v(side * 0.63, 2.2 + 1.12 * lift, -0.55),
        face: v(0, -0.45, -1).normalize(),
        point: v(side * 0.12, 1, -0.35).normalize(),
        curl: 0.06,
        weight: lift,
      });
      for (const m of [moses, aaron])
        m.pose({ left: hand(-1), right: hand(1), look: v(0, 3.1, -7) }, t);
      watchers.forEach(w =>
        w.pose(
          {
            look: w.local(v(-4.5, 3.4, 0.4)),
            nod: 0.3 * smoothstep(t, a + 1, a + 2.4),
            ...foldedHands(),
          },
          t,
        ),
      );
    },
  };
}

// ------------------------------------------------------------- outside

function sending(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.leads);
  const goat = s.beast("goat");
  const ground = (x: number, z: number) => relief(x, z);
  man.ground = goat.ground = ground;
  man.walk(
    [
      [126, 30],
      [152, 36],
    ],
    -1.4,
    1.75,
  );
  goat.walk(
    [
      [123.6, 30.6],
      [149.6, 36.6],
    ],
    -1.4,
    1.75,
  );
  const base = relief(133, 31);
  return {
    shot: {
      from: [
        [126.5, base + 3.2, 41],
        [130.5, base + 1.9, 31.4],
      ],
      to: [
        [136.5, base + 3.9, 45.5],
        [143.5, base + 2, 34.4],
      ],
      fov: 40,
    },
    still: 4,
    update(t) {
      goat.creature.pose(
        { travelled: goat.step.travelled, speed: goat.step.speed, dip: 0.12 },
        t,
      );
      man.pose(
        { right: fist(1, v(0.36, 1.85, -0.1)), look: v(0.4, 3.1, -8) },
        t,
      );
      s.effects.rope(
        goat.creature.halter(v(0, 0, 0)),
        man.world(man.person.grip(1, 0.05, 0.13, v(0, 0, 0))),
        0.3,
      );
    },
  };
}
function disposing(s: Stage, run: Run): Scene {
  const burn = run.step.actor === "attendant";
  const man = lead(s, run, doing.empties, burn ? undefined : "levite");
  const pan = s.prop("ashpan");
  const heap = s.prop("heap");
  const spot: Spot = [131, 31];
  const place: Spot = [132.7, 31];
  man.ground = (x, z) => relief(x, z);
  heap.position.set(place[0], relief(...place) - 0.02, place[1]);
  man.walk([[123.4, 28.4], spot], 0, 1.85, east);
  const a = man.end,
    base = relief(...spot);
  return {
    shot: {
      from: [
        [136.2, base + 3.3, 38.6],
        [131.4, base + 1.7, 31],
      ],
      to: [
        [135, base + 2.7, 37.2],
        [131.7, base + 1.45, 31],
      ],
      fov: 40,
    },
    still: a + 1.8,
    update(t) {
      const tip = pulse(t - a, 0.4, 1.6, 3.8, 5);
      const at = blend(v(-0.05, 1.93, -1.12), v(-0.05, 1.42, -1.15), tip);
      const pose: Pose = {
        lean: 0.06 + 0.42 * tip,
        look: blend(
          v(0, 2.6, -5),
          v(0, 0.4, -1.6),
          smoothstep(t, a - 1, a + 0.4),
        ),
      };
      const turn = shovel(pose, at, -0.85 * tip);
      man.pose(pose, t);
      holdPan(s, pan, man, at, turn);
      const spilled = smoothstep(t - a, 1.3, 3);
      pan.getObjectByName("bed")!.scale.setScalar(Math.max(0.02, 1 - spilled));
      heap.scale.setScalar(0.35 + 0.75 * spilled);
      const from = man.world(at.clone().add(v(0, 0.02, -0.26)));
      for (let i = 0; i < 6; i++)
        s.effects.toss(
          from,
          v(place[0] - 0.12 + 0.05 * i, heap.position.y + 0.12, place[1]),
          t,
          a + 1.25 + i * 0.27,
          i % 2 ? 0x8d857c : 0x5a524c,
          16,
          0.24,
          0.02,
        );
      if (burn) {
        s.away = v(place[0] + 2.2, heap.position.y + 0.1, place[1] - 1.9);
        s.flame = 0.95;
        s.smoke = 0.9;
      } else
        s.haze(
          v(place[0], heap.position.y + 0.2, place[1]),
          0.5 * pulse(t - a, 1.4, 2.2, 3.6, 6),
          0.9,
        );
    },
  };
}
function descending(s: Stage, run: Run): Scene {
  const man = lead(s, run, doing.outside);
  man.walk([[3.5, -4.5]], 0, 1, toward([3.5, -4.5], [-10, 0]));
  return {
    shot: {
      from: [
        [24, 11, 22],
        [-10, 6.5, 0],
      ],
      to: [
        [20, 8.5, 19],
        [-10, 7.5, 0],
      ],
      fov: 45,
    },
    still: 6,
    update(t) {
      s.cloud = smoothstep(t, 0.4, 4.5);
      const awe = smoothstep(t, 2.4, 4.2);
      man.pose(
        {
          look: man.local(v(-14, 13, 0)),
          kneel: smoothstep(t, 4, 5.4),
          left: {
            at: v(-0.4, 2.4, -0.62),
            face: v(0.3, 0.6, 0.4).normalize(),
            point: v(0, 0.7, -0.7).normalize(),
            curl: 0.15,
            weight: awe,
          },
          right: {
            at: v(0.4, 2.4, -0.62),
            face: v(-0.3, 0.6, 0.4).normalize(),
            point: v(0, 0.7, -0.7).normalize(),
            curl: 0.15,
            weight: awe,
          },
        },
        t,
      );
    },
  };
}

export function compose(s: Stage, run: Run): Scene {
  const { visual, site, actor, id } = run.step;
  const make: Partial<Record<Visual, () => Scene>> = {
    wash: () => washing(s, run),
    fire: () => (id === "glory" ? glory(s, run) : burning(s, run)),
    blood: () => applying(s, run, id === "horns"),
    cleanse: () => applying(s, run, true),
    wine: () => pouring(s, run),
    ash: () => ashes(s, run),
    remove: () => disposing(s, run),
    oil: () => lamps(s, run),
    offer: () => (site === "table" ? tableService(s, run) : lifting(s, run)),
    bless: () => blessing(s, run),
    turn: () => comingOut(s, run),
    linen: () => robing(s, run),
    change: () => robing(s, run),
    lots: () => lots(s, run),
    lay: () => presenting(s, run, "bull", "lay"),
    confess: () => presenting(s, run, "goat", "confess"),
    send: () => sending(s, run),
    cloud: () => descending(s, run),
    payment: () => handing(s, run, "silver", doing.pays),
    entry: () => beforeArk(s, run),
    household: () => beforeArk(s, run),
    people: () => beforeArk(s, run),
    dedicate: () => (site === "ark" ? beforeArk(s, run) : clothing(s, run)),
    smoke: () => (site === "altar" ? coals(s, run) : incense(s, run)),
    meal: () => meal(s, run, site === "camp"),
    bread: () =>
      site === "table"
        ? tableService(s, run)
        : actor === "priest"
          ? meal(s, run, false)
          : handing(s, run, "bread", doing.gives),
    grain: () =>
      site === "altar"
        ? casting(s, run)
        : handing(s, run, "grain", doing.gives),
    goats: () => atAltar(s, run, "goat", 1),
    rams: () => atAltar(s, run, "ram", 2),
  };
  const scene = make[visual];
  if (scene) return scene();
  const kind = visual as Animal;
  return site === "altar"
    ? atAltar(s, run, kind)
    : presenting(
        s,
        run,
        kind,
        kind === "lamb" || kind === "goat" ? "touch" : "bring",
      );
}
export { south };
