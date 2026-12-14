import { altarX, ramp, rampHeight } from "../altar.js";
import { ascending, Offerings } from "./offerings.js";
import * as T from "three/webgpu";
import { relief } from "../desert.js";
import { traveler } from "../movement.js";
import { Gestures } from "./gestures.js";
import { prostration } from "./prostration.js";
import { animal, vessel, plume } from "./models.js";
import type { Animal, Site, Visual } from "./lessons.js";
import type { Run } from "./run.js";
import type { Id } from "../text.js";
const { smoothstep, clamp } = T.MathUtils;
const west = Math.PI / 2;
// Each shot is relative to the actor's feet. The local approach is along -Z.
// Camera positions, distances and timings are illustrative.
type Shot = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
const shots: Record<Site | "glory" | "ascent" | "clothe", Shot> = {
  entrance: [-4, 0, west, 6.3, 4.15, 6.5, -0.75, 1.74, -0.91],
  basin: [6.72, 0, west, 6, 4.65, 2.85, 0, 1.79, -0.94],
  altar: [26.65, 0, west, 8, 5.1, 6.4, -0.24, 1.98, -2.36],
  ascent: [altarX, ramp.top + 0.57, 0, 10.95, 7.6, 0.6, 0, 3.5, -1.23],
  clothe: [-4, 0, west, 3.9, 4.1, 8.6, 0.45, 1.86, -1.52],
  glory: [27.25, 0, west, 10.45, 7.45, 7.15, 0.66, 1.65, -1.25],
  camp: [89, 0, -west, 5.5, 3.66, 6, 0.5, 1.78, -0.45],
  outside: [131, 31, -west, 6.8, 2.75, 7.2, -0.64, 1.62, -1.75],
  lamp: [-20, 1.42, Math.PI, 4.05, 3.45, 4.76, 0, 1.95, -0.74],
  table: [-20, -1.25, 0, 3.63, 3.62, 5.36, 0, 1.72, -0.72],
  incense: [-25.35, 0, west, 3.95, 3.83, 3.23, 0, 1.87, -0.76],
  veil: [-23, 0, west, 3.6, 3.7, 4.2, -0.71, 1.7, -0.33],
  ark: [-32.04, 0, west, 4, 3.56, 1.38, 0, 1.83, -1.45],
  gate: [9, -7, west, 21, 19, 22, 0, 4, -26],
};
function shot(run: Run) {
  if (run.step.id === "clothe") return shots.clothe;
  return shots[
    ascending(run)
      ? "ascent"
      : run.step.id === "glory"
        ? "glory"
        : run.step.site
  ];
}
const props: Partial<Record<Visual, Parameters<typeof vessel>[0]>> = {
  payment: "silver",
  offer: "grain",
  grain: "grain",
  meal: "bread",
  bread: "bread",
  blood: "blood",
  household: "blood",
  people: "blood",
  cleanse: "blood",
  smoke: "coal",
  entry: "coal",
  oil: "wine",
  wine: "wine",
  ash: "ash",
  remove: "ash",
  wash: "water",
  dedicate: "wine",
  lots: "silver",
};
const beasts: Partial<Record<Visual, Animal>> = {
  bull: "bull",
  lay: "bull",
  goat: "goat",
  calf: "calf",
  lamb: "lamb",
  ram: "ram",
  lots: "goat",
  confess: "goat",
  send: "goat",
  goats: "goat",
  rams: "ram",
};
export type FrameBounds = { top: number; bottom: number };
export class Stage {
  readonly camera = new T.PerspectiveCamera(44, 1, 0.05, 1400);
  readonly root = new T.Group();
  private actor = traveler(true);
  flame = 1;
  private offerings = new Offerings();
  private gestures = new Gestures();
  private assistants = [traveler(true), traveler(true), traveler(true)];
  private bows = this.assistants.map(prostration);
  private marker = new T.Mesh(
    new T.RingGeometry(0.59, 0.72, 64).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0xffdf83, side: T.DoubleSide }),
  );
  private flock = new Map<string, ReturnType<typeof animal>>();
  private vessels = new Map<string, T.Mesh>();
  private cloud = plume();
  private focus = new T.Vector3();
  private last?: Run["step"];
  private lastRun?: Run;
  private yaw = 0;
  private zoom = 1;
  private time = 0;
  private pour: T.Mesh;
  private lastPosition = 0;
  private dressed = false;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  constructor(
    scene: T.Scene,
    private objects: Record<Id, T.Group>,
  ) {
    this.root.visible = false;
    this.marker.position.y = 0.032;
    this.pour = new T.Mesh(
      new T.CylinderGeometry(0.024, 0.035, 1, 10),
      new T.MeshStandardMaterial({
        color: 0x86becb,
        transparent: true,
        opacity: 0.75,
      }),
    );
    this.root.add(
      this.marker,
      this.actor.body,
      ...this.assistants.map(pair => pair.body),
      this.cloud.group,
      this.pour,
      this.gestures.group,
      this.offerings.group,
    );
    scene.add(this.root);
  }
  stop() {
    this.root.visible = false;
    this.objects["bread-of-the-presence"].visible = true;
    this.lastRun = undefined;
  }
  look(dx: number) {
    this.yaw = clamp(this.yaw + dx * 0.002, -0.45, 0.45);
  }
  dolly(dy: number) {
    this.zoom = clamp(this.zoom * Math.exp(0.0008 * dy), 0.68, 1.17);
  }
  private setup(run: Run) {
    const { site, actor, visual } = run.step;
    if (this.last?.id === "glory") for (const bow of this.bows) bow(0);
    this.last = run.step;
    this.lastRun = run;
    this.zoom = 1;
    this.yaw = 0;
    this.time = 0;
    this.lastPosition = run.waiting ? run.stride : 0;
    const [x, z, angle] = shot(run);
    const clearance = site === "altar" && beasts[visual] ? 2.4 : 0;
    this.root.position.set(
      x + clearance,
      site === "outside" ? relief(x, z) : 0,
      z,
    );
    this.root.rotation.y = angle;
    this.root.visible = true;
    const climb = ascending(run);
    this.marker.position.x = run.step.id === "clothe" ? -1.78 : 0;
    this.marker.position.y = 0.032 + (climb ? rampHeight(z) : 0);
    this.marker.rotation.x = climb ? Math.atan(ramp.height / ramp.run) : 0;
    if (site === "altar") this.offerings.place(this.root);
    this.dressed = false;
    const dress =
      actor === "attendant"
        ? "israelite"
        : visual === "change"
          ? "linen"
          : visual === "linen"
            ? "high-priest"
            : run.linen
              ? "linen"
              : visual === "remove"
                ? "levite"
                : actor;
    this.actor.dress(dress);
    for (const item of this.vessels.values()) item.visible = false;
    for (const item of this.flock.values()) item.root.visible = false;
    const kind = beasts[visual];
    if (kind) {
      const count = visual === "lots" || visual === "rams" ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const key = kind + i;
        if (!this.flock.has(key)) {
          const model = animal(kind);
          this.root.add(model.root);
          this.flock.set(key, model);
        }
        const { root } = this.flock.get(key)!;
        root.visible = true;
        const turn = site === "entrance" ? (visual === "lay" ? 0.48 : 0.69) : 0;
        root.rotation.y = visual === "send" ? 0 : -west - turn;
        root.position.set(
          visual === "send"
            ? -1.5
            : visual === "bull" && site === "entrance"
              ? -3.38
              : visual === "lots"
                ? -2.36 - i * 0.65
                : -(kind === "bull" ? 2.15 : 1.38),
          0,
          visual === "send"
            ? 0
            : -1.08 - i * 1.48 - Math.sin(turn) * 1.94 * root.scale.x,
        );
      }
    }
    const vesselType = climb ? undefined : props[visual];
    if (vesselType) {
      if (!this.vessels.has(vesselType)) {
        const item = vessel(vesselType);
        this.vessels.set(vesselType, item);
        this.root.add(item);
      }
      this.vessels.get(vesselType)!.visible = true;
    }
    const crowd = run.lesson.id === "ordination" || run.lesson.id === "eighth";
    this.assistants.forEach((person, i) => {
      if (run.step.id === "clothe") {
        person.body.visible = true;
        person.body.position.set(
          i === 0 ? 0 : i === 1 ? -1.82 : 1.82,
          0,
          -2.25,
        );
        person.body.rotation.set(0, Math.PI + person.body.position.x * 0.16, 0);
        return;
      }
      if (run.step.id === "glory") {
        // Arrange the witnesses in an arc facing the altar. Leave space
        // ahead of every person for the bow and the projecting poles.
        const angle = 0.17 + i * 0.3;
        person.dress("israelite");
        person.body.visible = true;
        person.body.rotation.set(0, angle, 0);
        person.body.position.set(
          7.6 * Math.sin(angle),
          0,
          7.6 * Math.cos(angle) + 23 - x,
        );
        return;
      }
      const welcome =
        (site === "entrance" && actor === "israelite") || site === "camp";
      person.body.visible =
        (crowd && (!run.indoor || i === 0)) || (welcome && i === 0);
      person.dress(
        i === 0 && actor === "moses"
          ? "high-priest"
          : site === "camp"
            ? "israelite"
            : run.lesson.id === "eighth" && i > 0
              ? "israelite"
              : "priest",
      );
      person.body.position.set(
        run.indoor ? -1.66 : welcome ? 1.53 : 1.7 + i * 1.16,
        0,
        run.indoor
          ? -0.08
          : welcome && kind
            ? -2.67
            : welcome
              ? -1.39
              : 0.1 - i * 0.58,
      );
      person.body.rotation.set(0, run.indoor ? 0 : welcome ? 2.22 : 0.7, 0);
    });
  }
  frame(run: Run, dt: number, bounds?: FrameBounds) {
    if (this.last !== run.step || this.lastRun !== run) this.setup(run);
    const { visual, site } = run.step;
    const reduced = this.reduced.matches;
    const delta = run.playing ? dt : 0;
    if (!reduced) this.time += delta;
    const t = this.time;
    const action = run.waiting
      ? 0
      : reduced
        ? 1
        : smoothstep(run.elapsed, 0.14, 2.7);
    const changed = action >= 0.5;
    if (
      (visual === "linen" || visual === "change") &&
      this.dressed !== changed
    ) {
      this.dressed = changed;
      this.actor.dress(
        (visual === "linen") === this.dressed ? "linen" : "high-priest",
      );
    }
    // Leviticus 8:7–13. Show the tunics first, then Aaron’s regalia
    // and the caps and sashes of his sons. Derive the changes from the
    // lesson clock so seeking and participation share the same poses.
    if (run.step.id === "clothe") {
      const seconds = run.waiting ? 0 : reduced ? run.duration : run.elapsed;
      this.assistants.forEach((helper, i) => {
        helper.dress(
          seconds < (i === 0 ? 1.8 : 3.9)
            ? "tunic"
            : i === 0
              ? "high-priest"
              : "priest",
        );
      });
    }
    const send = visual === "send";
    const path = send ? -5 * smoothstep(run.elapsed, 0, run.duration) : 0;
    const climb = ascending(run);
    const approaching = !run.waiting && !run.confirmed && !reduced && !send;
    const z = run.waiting
      ? (1 - run.approach) * run.stride
      : approaching
        ? climb
          ? run.stride * (1 - smoothstep(run.elapsed, 0, 1.58))
          : 0.65 * (1 - smoothstep(run.elapsed, 0, 1.14))
        : path;
    this.actor.body.position.x = run.step.id === "clothe" ? -1.78 : 0;
    this.actor.body.position.z = z;
    if (site === "outside")
      this.actor.body.position.y =
        relief(this.root.position.x - z, this.root.position.z) -
        this.root.position.y;
    else
      this.actor.body.position.y = climb
        ? rampHeight(this.root.position.z + z)
        : 0;
    this.marker.visible = run.waiting;
    const walk = Math.abs(z - this.lastPosition);
    this.lastPosition = z;
    const blessing = visual === "bless" || visual === "turn";
    const hold = climb ? undefined : props[visual];
    const lay =
      visual === "lay" ||
      (site === "entrance" &&
        run.step.actor === "israelite" &&
        (visual === "lamb" || visual === "goat"));
    const sprinkling =
      visual === "cleanse" || visual === "household" || visual === "people";
    const reach = blessing
      ? 2.28
      : lay && visual === "lay"
        ? 1.78
        : visual === "confess" || lay
          ? 0.85
          : visual === "oil"
            ? 1.54
            : hold
              ? 1.14
              : 0;
    const arms = hold ? 0.55 + 0.45 * action : action;
    this.actor.body.rotation.y =
      run.step.id === "clothe"
        ? -0.66
        : visual === "bless"
          ? Math.PI * action
          : site === "entrance" && (visual === "bull" || visual === "lots")
            ? 0.55 * action
            : 0;
    this.actor.animate(
      walk,
      delta,
      reach * arms,
      blessing ? action * 0.94 : hold || reach ? -0.24 * arms : 0,
      lay ? 0 : reach * arms,
    );
    if (climb) {
      for (const { foot } of this.actor.joints.limbs) {
        foot.position.y -= (foot.position.z * ramp.height) / ramp.run;
        foot.rotation.x += this.marker.rotation.x;
      }
    }
    this.flame = this.offerings.frame(run, this.actor, reduced);
    for (const helper of this.assistants)
      if (helper.body.visible)
        helper.animate(0, delta, blessing ? action * 1.5 : 0);
    if (run.step.id === "glory") {
      this.bows.forEach((bow, i) =>
        bow(run.waiting ? 0 : reduced ? 2.65 : run.elapsed - 1.25 - i * 0.16),
      );
    }
    for (const beast of this.flock.values())
      if (beast.root.visible) {
        beast.animate(t, send && run.playing);
        if (send) {
          beast.root.position.z = z - 0.45;
          beast.root.position.y =
            relief(
              this.root.position.x - z + 0.45,
              this.root.position.z - 1.5,
            ) - this.root.position.y;
        } else beast.root.position.y = 0;
      }
    const pouring = visual === "wine" || run.step.id === "horns";
    const tilt = pouring || visual === "blood";
    const angle = tilt ? action * (1 - smoothstep(run.elapsed, 4, 5)) : 0;
    this.pour.visible = false;
    this.gestures.group.visible = false;
    if (hold && (visual === "wash" || sprinkling)) {
      this.gestures.frame(this.actor, this.vessels.get(hold)!, run, reduced);
    } else if (hold) {
      const item = this.vessels.get(hold)!;
      const height = 2.89 - 1.13 * Math.cos(reach * arms);
      const depth = -0.135 - 1.17 * Math.sin(reach * arms);
      item.position
        .set(0, height, depth)
        .applyAxisAngle(T.Object3D.DEFAULT_UP, this.actor.body.rotation.y);
      item.position.z += z;
      item.position.x += this.actor.body.position.x;
      item.rotation.x = -1.04 * angle;
      if (pouring && angle > 0.7) {
        this.pour.visible = true;
        this.pour.position.set(
          0,
          height - (visual === "wine" ? 0.72 : 1.22),
          z + depth - (visual === "wine" ? 0.6 : 0.27),
        );
        this.pour.scale.y = visual === "wine" ? 2.1 : 1.94;
        const mat = this.pour.material as T.MeshStandardMaterial;
        mat.color.setHex(0x852d21);
      }
    }
    const cloud = visual === "cloud",
      smoke =
        cloud ||
        ["entry", "smoke", "household", "people"].includes(visual) ||
        ((visual === "fire" || climb) && this.flame > 0.6);
    this.cloud.group.visible = smoke && (!cloud || action > 0.25);
    if (smoke) {
      if (cloud) this.cloud.group.position.set(-7, 10.8, -34);
      else if (site === "altar")
        this.cloud.group.position.copy(this.offerings.group.position).y = 3.3;
      else
        this.cloud.group.position.set(0, 2.17, site === "ark" ? -2.48 : -1.43);
      this.cloud.update(t, cloud);
    }
    this.objects["bread-of-the-presence"].visible = !(
      site === "table" &&
      visual === "bread" &&
      action < 0.67
    );
    this.placeCamera(run, bounds);
  }
  private placeCamera(run: Run, bounds?: FrameBounds) {
    const glory = run.step.id === "glory";
    const [, , , cx, cy, cz, tx, ty, tz] = shot(run);
    const c = this.camera;

    const angle = run.indoor ? clamp(this.yaw, -0.09, 0.09) : this.yaw;
    const zoom = run.indoor ? Math.min(1, this.zoom) : this.zoom;
    // Show the animal in profile and keep the washing hands clear of the sleeves.
    const profile = beasts[run.step.visual] && run.step.site === "entrance";
    const side = profile ? -2.55 : beasts[run.step.visual] ? -cx : cx;
    const depth = profile
      ? 7.85
      : run.step.site === "basin"
        ? -1.55
        : run.step.site === "ark"
          ? 0.28
          : cz;
    const offset = new T.Vector3(side, 0, depth).applyAxisAngle(
      T.Object3D.DEFAULT_UP,
      angle,
    );
    c.position.set(offset.x * zoom, cy * zoom, offset.z * zoom);
    if (run.indoor) {
      c.position.x = clamp(c.position.x, -4.1, 4.1);
      c.position.z = Math.min(c.position.z, cz);
    }
    if (run.step.visual === "send")
      c.position.z += this.actor.body.position.z * 0.64;
    const target = this.focus.set(
      tx,
      ty + (run.indoor ? 0.15 : 0),
      tz + (run.waiting ? 0.65 * (1 - run.approach) : 0),
    );
    if (run.step.visual === "send") target.z += this.actor.body.position.z;
    this.root.updateMatrixWorld();
    this.root.localToWorld(c.position);
    this.root.localToWorld(target);
    c.lookAt(target);
    const fov = run.indoor ? 59 : run.step.site === "gate" ? 54 : 44;
    // Compose inside the unobstructed part of the screen. Render beyond
    // it so that the scenery still fills the space behind the controls.
    const { top, bottom } = bounds ?? { top: 0, bottom: innerHeight };
    const height = Math.max(1, bottom - top);
    const aspect = innerWidth / height;
    c.fov = clamp(fov / Math.min(1, aspect * (glory ? 0.85 : 0.95)), fov, 111);
    c.setViewOffset(innerWidth, height, 0, -top, innerWidth, innerHeight);
    c.updateMatrixWorld();
  }
}
