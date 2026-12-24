import * as T from "three/webgpu";
import { altarX, woodTop } from "../altar.js";
import { Creature } from "../creature.js";
import type { Figures } from "../figures.js";
import { Fire, Smoke } from "../fire.js";
import { Person, type Pose } from "../person.js";
import type { Face } from "../rig.js";
import type { Dress } from "../wardrobe.js";
import { Effects } from "./effects.js";
import { Stains } from "./blood.js";
import type {
  Animal,
  Beat,
  Copy,
  Lesson,
  Step as Tabernacle,
} from "./lessons.js";
import { ewer, firepan, loaf, spread, vessel } from "./models.js";
import type { Run } from "./run.js";
import type { Scene } from "./scenes.js";
import { Track, type Spot, type Step } from "./track.js";

const { smoothstep, clamp } = T.MathUtils;
const V = T.Vector3;
export type FrameBounds = { top: number; bottom: number };
const still: Step = { x: 0, z: 0, heading: 0, travelled: 0, speed: 0 };

// Something that walks along a track over the ground.
abstract class Walker {
  step = still;
  ground: (x: number, z: number) => number = () => 0;
  protected track = new Track([[0, 0]]);
  abstract readonly body: T.Object3D;
  walk(points: Spot[], start = 0, pace = 2, face?: number) {
    this.track = new Track(points, start, pace, face);
    this.move(0);
  }
  get end() {
    return this.track.end;
  }
  move(t: number) {
    const { x, z, heading } = (this.step = this.track.at(t));
    this.body.position.set(x, this.ground(x, z), z);
    this.body.rotation.y = heading;
    this.body.updateMatrixWorld(true);
  }
  local(p: T.Vector3) {
    return this.body.worldToLocal(p);
  }
  world(p: T.Vector3) {
    return this.body.localToWorld(p);
  }
}
export class Performer extends Walker {
  who!: Copy;
  doing!: Copy;
  labeled = true;
  dt = 0;
  constructor(readonly person: Person) {
    super();
  }
  get body() {
    return this.person.body;
  }
  dress(outfit: Dress) {
    this.person.dress(outfit);
  }
  pose(pose: Pose, t: number) {
    this.person.pose(pose, this.step.travelled, this.step.speed, this.dt, t);
  }
}
class Animated extends Walker {
  constructor(readonly creature: Creature) {
    super();
  }
  get body() {
    return this.creature.body;
  }
  get height() {
    return this.creature.height;
  }
}
// What differs between one place of worship and another.
export type Setting<S extends Beat = Tabernacle> = {
  compose(stage: Stage<S>, run: Run<S>): Scene;
  cloud: { at: [number, number, number]; scale: [number, number, number] };
  // Walls that hold the camera while a scene takes place indoors.
  // Height of the ground. The court of the Tabernacle is flat.
  ground?(x: number, z: number): number;
  room(run: Run<S>): {
    west: number;
    east: number;
    side: number;
    low: number;
    high: number;
  };
};
type Prop = "ewer" | "censer" | "ashpan" | "heap" | "spread";

export class Stage<S extends Beat = Tabernacle> {
  readonly camera = new T.PerspectiveCamera(44, 1, 0.05, 1400);
  readonly root = new T.Group();
  readonly effects = new Effects();
  readonly stains = new Stains();
  // Fire on the great altar, its smoke, a fire elsewhere and a descending cloud.
  flame = 0.75;
  smoke = 0.3;
  away?: T.Vector3;
  cloud = 0;
  open = false;
  private readonly cast = new Map<string, Performer>();
  private readonly herd = new Map<string, Animated>();
  private readonly store = new Map<string, T.Object3D>();
  private readonly cuts: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] =
    [];
  private used = 0;
  private active: Performer[] = [];
  private animals: Animated[] = [];
  private readonly fumes = new Smoke(
    20,
    { height: 3.4, start: 0.24, end: 1.7, drift: 0.16, rate: 0.16 },
    0xd9cfc0,
  );
  private readonly cover = new Smoke(
    34,
    { height: 9, start: 13, end: 17, drift: 3, rate: 0.022 },
    0xf2ead9,
  );
  private readonly pyre = new Fire(0.8);
  private scene?: Scene;
  private last?: S;
  private lastRun?: Run<S>;
  private readonly focus = new V();
  private readonly held = new V();
  private readonly heldFocus = new V();
  // Counts jumps between distant places, so the page can soften them.
  jumps = 0;
  private easing = 1;
  private yaw = 0;
  private lift = 0;
  private zoom = 1;
  private readonly reduced = matchMedia("(prefers-reduced-motion: reduce)");
  constructor(
    scene: T.Scene,
    private readonly objects: { "bread-of-the-presence"?: T.Object3D },
    private readonly figures: Figures,
    private readonly setting: Setting<S>,
  ) {
    this.root.visible = false;
    this.root.add(
      this.effects.group,
      this.stains.group,
      this.fumes.group,
      this.cover.group,
      this.pyre.group,
    );
    scene.add(this.root);
  }
  get bread() {
    return this.objects["bread-of-the-presence"]!;
  }
  stop() {
    this.root.visible = false;
    if ("bread-of-the-presence" in this.objects) this.bread.visible = true;
    this.last = this.lastRun = undefined;
    this.flame = 0.75;
    this.smoke = 0.3;
  }

  // ---- Building blocks for the scenes
  actor(face: Face, dress: Dress, who: Copy, doing: Copy, labeled = true) {
    // Every person on stage at once has a separate face or build.
    let key: string = face;
    const busy = (k: string) => this.active.includes(this.cast.get(k)!);
    if (busy(key)) {
      face =
        (["elder", "young", "priest", "moses", "aaron"] as const).find(
          f => !busy(f),
        ) ?? face;
      key = face;
      for (let n = 2; busy(key); n++) key = face + n;
    }
    let a = this.cast.get(key);
    if (!a) {
      a = new Performer(new Person(this.figures, face, this.cast.size));
      this.cast.set(key, a);
      this.root.add(a.body);
    }
    a.ground = this.setting.ground ?? (() => 0);
    a.dress(dress);
    for (const layer of Object.keys(a.person.garments.worn))
      a.person.garments.worn[layer as keyof typeof a.person.garments.worn] = 1;
    a.person.settle();
    Object.assign(a, { who, doing, labeled });
    a.body.visible = true;
    this.active.push(a);
    return a;
  }
  beast(kind: Animal, i = 0) {
    const key = kind + i;
    let a = this.herd.get(key);
    if (!a) {
      a = new Animated(new Creature(this.figures, kind, i));
      this.herd.set(key, a);
      this.root.add(a.body);
    }
    a.ground = this.setting.ground ?? (() => 0);
    a.body.visible = true;
    this.animals.push(a);
    return a;
  }
  stored(key: string, make: () => T.Object3D) {
    let item = this.store.get(key);
    if (!item) {
      item = make();
      this.store.set(key, item);
      this.root.add(item);
    }
    item.visible = true;
    item.rotation.set(0, 0, 0);
    item.scale.setScalar(1);
    return item;
  }
  vessel(kind: Parameters<typeof vessel>[0]) {
    return this.stored("vessel-" + kind, () => vessel(kind));
  }
  loaf(i: number, radius: number) {
    return this.stored("loaf-" + radius + i, () => loaf(i * 2.7, radius));
  }
  prop(kind: Prop, finish = "") {
    return this.stored(kind + finish, () => {
      switch (kind) {
        case "ewer":
          return ewer(finish ? 0xe5ab4e : undefined);
        case "censer":
          return firepan(true, 0xc98a3f);
        case "ashpan":
          return firepan(false);
        case "spread":
          return spread();
        case "heap":
          return heap();
      }
    });
  }
  cut(kind: "haunch" | "ribs" | "fat") {
    let item = this.cuts.find((m, i) => i >= this.used && m.name === kind);
    if (!item) {
      item = new T.Mesh(
        this.figures["cut-" + kind],
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46 }),
      );
      item.name = kind;
      item.castShadow = item.receiveShadow = true;
      this.root.add(item);
      this.cuts.push(item);
    }
    // Keep the meshes in use at the front of the list.
    const at = this.cuts.indexOf(item);
    [this.cuts[at], this.cuts[this.used]] = [this.cuts[this.used], item];
    this.used++;
    item.visible = true;
    item.rotation.set(0, 0, 0);
    this.char(item, 0);
    return item;
  }
  // Brown, blacken and shrink a portion, with a glow at the height of the fire.
  char(item: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>, k: number) {
    const m = item.material;
    const brown = smoothstep(k, 0, 0.45),
      black = smoothstep(k, 0.35, 1);
    m.color.setRGB(
      1 - 0.35 * brown - 0.56 * black,
      1 - 0.5 * brown - 0.42 * black,
      1 - 0.52 * brown - 0.41 * black,
    );
    m.roughness = 0.46 + 0.5 * k;
    m.emissive.setHex(0xff4a10);
    m.emissiveIntensity = 0.13 * smoothstep(k, 0.3, 0.7) * (1 - 0.5 * black);
    item.scale.set(1 - 0.24 * black, 1 - 0.44 * black, 1 - 0.24 * black);
  }
  // Carry an item at a point in the space of a person.
  hold(item: T.Object3D, by: Performer, at: T.Vector3) {
    item.position.copy(by.world(at.clone()));
    item.rotation.order = "YXZ";
    item.rotation.y = by.step.heading;
  }
  haze(at: T.Vector3, strength: number, spread = 1) {
    this.fumes.group.position.copy(at);
    this.fumes.group.scale.set(spread, 1, spread);
    this.fogged = strength;
  }
  private fogged = 0;

  look(dx: number, dy = 0) {
    this.yaw = clamp(this.yaw - dx * 0.0032, -0.9, 0.9);
    this.lift = clamp(this.lift + dy * 0.0024, -0.16, 0.5);
  }
  dolly(dy: number) {
    this.zoom = clamp(this.zoom * Math.exp(0.0011 * dy), 0.55, 1.5);
  }
  // People on stage with their part in the scene, for the labels.
  labels() {
    return this.active
      .filter(a => a.labeled)
      .map(a => ({
        who: a.who,
        doing: a.doing,
        at: a.person.bones.head
          .getWorldPosition(new V())
          .add(new V(0, 0.86, 0)),
      }));
  }
  private setup(run: Run<S>) {
    const near = this.lastRun === run && this.last?.site === run.step.site;
    this.last = run.step;
    this.lastRun = run;
    for (const a of this.cast.values()) a.body.visible = false;
    for (const a of this.herd.values()) a.body.visible = false;
    for (const item of this.store.values()) item.visible = false;
    for (const item of this.cuts) item.visible = false;
    this.active = [];
    this.animals = [];
    this.used = 0;
    this.cloud = 0;
    this.open = false;
    if ("bread-of-the-presence" in this.objects) this.bread.visible = true;
    this.root.visible = true;
    // Glide between nearby views. Distant places start on a fresh shot.
    this.held.copy(this.camera.position);
    this.heldFocus.copy(this.focus);
    this.scene = this.setting.compose(this, run);
    const [x, y, z] = this.scene.shot.from[0];
    this.easing = near && this.held.distanceTo(new V(x, y, z)) < 16 ? 0 : 1;
    if (this.easing) this.jumps++;
    this.yaw = this.lift = 0;
    this.zoom = 1;
  }
  frame(run: Run<S>, dt: number, bounds?: FrameBounds) {
    if (this.last !== run.step || this.lastRun !== run) this.setup(run);
    const scene = this.scene!;
    const reduced = this.reduced.matches;
    const step = run.playing ? dt : 0;
    const t = reduced ? (scene.still ?? 4) : run.elapsed;
    this.flame = scene.fire ?? 0.75;
    this.smoke = this.flame * 0.36;
    this.away = undefined;
    this.fogged = 0;
    this.effects.clear();
    this.stains.clear();
    if ("visual" in run.step)
      this.stains.earlier(
        run.lesson as unknown as Lesson,
        run.index,
        run.step.site,
      );
    for (const a of this.active) {
      a.move(t);
      a.dt = reduced ? 0 : step;
    }
    for (const a of this.animals) a.move(t);
    scene.update(t);
    this.effects.finish();
    this.stains.finish();
    if (run.indoor) this.fumes.light.value.setRGB(0.42, 0.34, 0.26);
    else this.fumes.light.value.setRGB(0.62, 0.56, 0.48);
    this.fumes.update(t + 9, this.fogged * (run.indoor ? 0.62 : 1));
    const { at, scale } = this.setting.cloud;
    this.cover.group.position.set(...at);
    this.cover.group.scale.set(...scale);
    this.cover.update(t + 40, this.cloud * 1.5);
    this.pyre.group.visible = !!this.away;
    if (this.away) {
      this.pyre.group.position.copy(this.away as T.Vector3);
      this.pyre.update(t, 0.95, 0.75);
    }
    this.easing = Math.min(1, this.easing + (reduced ? 1 : dt / 1.7));
    this.place(run, scene, t, bounds);
  }
  private place(run: Run<S>, { shot }: Scene, t: number, bounds?: FrameBounds) {
    const c = this.camera;
    const move = this.reduced.matches
      ? 1
      : smoothstep(t / run.duration, 0, 0.92);
    const end = shot.to ?? shot.from;
    const target = this.focus
      .fromArray(shot.from[1])
      .lerp(new V().fromArray(end[1]), move);
    const eye = new V()
      .fromArray(shot.from[0])
      .lerp(new V().fromArray(end[0]), move);
    if (this.easing < 1) {
      const k = smoothstep(this.easing, 0, 1);
      eye.lerpVectors(this.held, eye.clone(), k);
      target.lerpVectors(this.heldFocus, target.clone(), k);
    }
    // Orbit the subject, keeping the lens over the ground and in the room.
    const arm = eye.sub(target);
    const s = new T.Spherical().setFromVector3(arm);
    s.theta += this.yaw;
    s.phi = clamp(s.phi - this.lift, 0.35, 1.5);
    s.radius *= this.zoom;
    eye.setFromSpherical(s).add(target);
    if (run.indoor) {
      const { west, east, side, low, high } = this.setting.room(run);
      eye.set(
        clamp(eye.x, west, east),
        clamp(eye.y, low, high),
        clamp(eye.z, -side, side),
      );
    }
    c.position.copy(eye);
    c.up.set(0, 1, 0);
    c.lookAt(target);
    // Compose inside the unobstructed part of the screen. Render beyond
    // it so that the scenery still fills the space behind the controls.
    const { top, bottom } = bounds ?? { top: 0, bottom: innerHeight };
    const height = Math.max(1, bottom - top);
    const aspect = innerWidth / height;
    const fov = shot.fov ?? 42;
    const wide = 1.45;
    c.fov = clamp(
      T.MathUtils.radToDeg(
        2 *
          Math.atan(
            Math.tan(T.MathUtils.degToRad(fov / 2)) *
              Math.max(1, wide / aspect),
          ),
      ),
      fov,
      100,
    );
    c.setViewOffset(innerWidth, height, 0, -top, innerWidth, innerHeight);
    c.updateMatrixWorld();
  }
}

function heap() {
  const g = new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const n =
      Math.sin(x * 9 + 2 * z) * Math.sin(z * 11) +
      0.5 * Math.sin(x * 23 + y * 9);
    p.setXYZ(
      i,
      x * (0.72 + 0.05 * n),
      y ** 1.25 * 0.36 + 0.012 * n,
      z * (0.62 + 0.05 * n),
    );
    c.setHex(0x8a837b).multiplyScalar(0.72 + 0.2 * n + 0.2 * y);
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export const altarFire = new V(altarX, woodTop - 0.12, 0);
