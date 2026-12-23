import * as T from "three/webgpu";
import { ark } from "../ark.js";
import type { Beat } from "../ceremonies/lessons.js";
import type { Run } from "../ceremonies/run.js";
import type { FrameBounds, Stage } from "../ceremonies/stage.js";
import { Explorer } from "../explore.js";
import { loadFigures } from "../figures.js";
import { Fire, Smoke } from "../fire.js";
import { flicker, furniture } from "../furniture.js";
import { Motion } from "../motion.js";
import { Quality, type Preset } from "../quality.js";
import type { Room } from "../rooms.js";
import { softHighlights } from "../tone.js";
import {
  Crowd,
  loadCrowd,
  robes,
  scarves,
  type Member,
  type Models,
} from "./crowd.js";
import { land, sunlight } from "./land.js";
import { houseLight, skies } from "./light.js";
import {
  altar,
  ark as chest,
  floor,
  ground,
  hall,
  incense,
  lamps,
  pillar,
  sea,
  shrine,
  stage as scaffold,
  tables,
} from "./plan.js";
import { isSection, markerRooms, type Place, type Section } from "./places.js";
import { Drawing } from "./section.js";
import { site } from "./site.js";
import { ids, type Id } from "./text.js";

const V = T.Vector3;
type Baked = Record<string, T.Object3D>;
const anchors: Record<Id, [number, number, number]> = {
  house: [-32, 40, 0],
  pillars: [pillar.x, floor + 20.5, pillar.z],
  "side-rooms": [-36, 12, 22.6],
  altar: [altar.x, 13, 0],
  sea: [sea.x, 9.4, sea.z],
  stands: [-12, 7, 34],
  platform: [scaffold.x, 4.2, 0],
  courts: [104, 11, 9],
  palace: [-12, 28, 128],
  carvings: [-24, floor + 14, -9.8],
  lampstands: [-20, floor + 5.4, 7.6],
  tables: [-23.5, floor + 3.8, -7.9],
  "incense-altar": [incense.x, floor + 3.8, 0],
  doors: [hall.west + 0.4, floor + 9.2, 0],
  windows: [-20, floor + 24, -9.8],
  cherubim: [-50.6, floor + 9.4, 5],
  ark: [chest.x + 1.2, floor + 1.4, 0],
  veil: [shrine.east - 1.7, floor + 7, -5.4],
};

export class View {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(45, 1, 0.08, 2600);
  readonly explorer = new Explorer(this.camera, site);
  readonly quality = new Quality();
  readonly objects = {} as Record<Id, T.Group>;
  section?: Section;
  selected?: Id;
  night = false;
  bright = false;
  // Brightness that fills the house, and the cloud, in the ceremony.
  glory = 0;
  private readonly house: ReturnType<typeof houseLight>;
  private readonly land: ReturnType<typeof land>;
  private readonly fire = new Fire(2);
  private readonly plume = new Smoke(
    10,
    { height: 4.5, start: 0.3, end: 1.6, drift: 0.2, rate: 0.13 },
    0xd8cbb4,
  );
  private readonly sun = new T.DirectionalLight();
  private readonly sky = new T.HemisphereLight();
  private readonly airs = {
    outdoors: skies.outdoors(),
    hall: skies.hall(),
    shrine: skies.shrine(),
  };
  private drawing?: Drawing;
  private readonly upper: T.Object3D[];
  private readonly indoors: T.Object3D[];
  private readonly studio = new T.Scene();
  private readonly orbit = new T.PerspectiveCamera(36, 1, 0.02, 3000);
  private readonly display = new T.Group();
  private readonly studies = new Map<Id, T.Object3D>();
  private readonly key = new T.DirectionalLight(0xffead1, 2.4);
  private readonly motion = new Motion();
  private readonly ray = new T.Raycaster();
  private readonly plane = new T.Plane(new V(0, 1, 0), 0);
  private readonly reduced = matchMedia("(prefers-reduced-motion: reduce)");
  private yaw = 0;
  private pitch = 0;
  private distance = 1;
  private radius = 1;
  private elapsed = 0;
  private daylight = 1;
  private shade = 0;
  private lastShadow = "";
  private movingQuality = false;
  private lastRatio = 0;
  private lastWidth = 0;
  private lastHeight = 0;
  private stage?: Stage<Beat>;
  private run?: Run<Beat>;
  private visitors: Crowd[] = [];
  constructor(
    readonly renderer: T.Renderer,
    private readonly baked: Baked,
    private readonly source: { figures: string; crowd: string },
  ) {
    const { scene } = this;
    const group = (...parts: T.Object3D[]) => {
      const g = new T.Group();
      g.add(...parts);
      return g;
    };
    const fittings = furniture();
    const rest = (item: T.Object3D) => {
      item.position.set(0, 0, 0);
      return item;
    };
    // The furnishings follow those of the Tabernacle on a larger scale.
    const lamp = rest(fittings.lampstand);
    lamp.rotation.set(0, 0, 0);
    const lampstands = group(
      ...lamps.map(({ x, z }) => {
        const copy = lamp.clone();
        copy.position.set(x, floor, z);
        copy.scale.setScalar(1.55);
        copy.rotation.y = z > 0 ? -0.35 : Math.PI + 0.35;
        return copy;
      }),
    );
    const board = group(
      rest(fittings["bread-table"]),
      rest(fittings["bread-of-the-presence"]),
    );
    const golden = group(
      ...tables.map(({ x, z }) => {
        const copy = board.clone();
        copy.position.set(x, floor, z);
        copy.scale.setScalar(1.45);
        return copy;
      }),
    );
    const censer = rest(fittings["incense-altar"]);
    censer.position.set(incense.x, floor, incense.z);
    censer.scale.setScalar(1.6);
    const holy = Object.values(ark());
    const coffer = group(...holy.map(rest));
    // Its poles reached toward the hall, so it stood lengthwise (1 Kings 8:8).
    coffer.position.set(chest.x + 0.5, floor, chest.z);
    this.addOxen();
    const carvings = new T.Group();
    Object.assign(this.objects, {
      house: group(baked.house, baked.porch, baked.ceiling),
      "side-rooms": group(baked["side-rooms"]),
      pillars: group(baked.jachin, baked.boaz),
      altar: group(baked.altar),
      sea: group(baked.sea),
      stands: group(baked.stands),
      platform: group(baked.platform),
      courts: group(baked["inner-court"], baked["great-court"]),
      palace: group(baked.palace),
      carvings,
      windows: new T.Group(),
      lampstands,
      tables: golden,
      "incense-altar": group(censer),
      doors: group(baked.doors),
      veil: group(baked.veil),
      cherubim: group(baked.cherubim),
      ark: group(coffer),
    });
    for (const id of ids) {
      this.objects[id].name = id;
      scene.add(this.objects[id]);
    }
    this.indoors = [
      lampstands,
      golden,
      censer,
      baked.doors,
      baked.veil,
      baked.cherubim,
      coffer,
    ];
    this.upper = [baked.ceiling];
    this.fire.group.position.set(altar.x, altar.top + 1.4, 0);
    this.fire.group.scale.setScalar(2.2);
    this.plume.group.position.set(incense.x, floor + 3.3, 0);
    scene.add(this.fire.group, this.plume.group);
    this.house = houseLight(
      scene,
      lampstands.children,
      baked.doors as T.Group,
      baked.veil as T.Group,
    );
    let paving: T.MeshStandardMaterial | undefined;
    baked.house.traverse(o => {
      const m = (o as T.Mesh).material as T.MeshStandardMaterial | undefined;
      if (m && m.roughness === 0.8 && m.normalMap) paving = m;
    });
    this.land = land(scene, paving!);
    softHighlights(renderer);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    scene.environment = this.studio.environment = this.airs.outdoors;
    const { sun } = this;
    sun.position.copy(sunlight).multiplyScalar(2.6);
    sun.target.position.set(12, 0, 6);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -112,
      right: 112,
      top: 92,
      bottom: -92,
      near: 20,
      far: 460,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.autoUpdate = false;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.09;
    scene.add(sun, sun.target, this.sky);
    this.key.position.set(5, 8, 4);
    this.studio.environmentIntensity = 0.85;
    this.studio.add(
      this.display,
      this.key,
      new T.HemisphereLight(0xfff9e9, 0xac9a8c, 1.5),
    );
    this.studio.background = new T.Color("#28241e");
    this.resize();
  }
  // Twelve oxen, three toward each quarter, hold the sea with their hind
  // parts inward (1 Kings 7:25).
  private addOxen() {
    const { geometry, material } = this.baked.ox as T.Mesh;
    const herd = new T.InstancedMesh(geometry, material, 12);
    const o = new T.Object3D();
    for (let i = 0; i < 12; i++) {
      const side = Math.floor(i / 3),
        k = (i % 3) - 1;
      const a = (side * Math.PI) / 2;
      const out = 2.45 - 0.35 * Math.abs(k);
      o.position.set(
        sea.x + Math.sin(a) * -out + Math.cos(a) * k * 1.95,
        0,
        sea.z - Math.cos(a) * out - Math.sin(a) * k * 1.95,
      );
      o.rotation.y = a - k * 0.3;
      o.updateMatrix();
      herd.setMatrixAt(i, o.matrix);
    }
    herd.castShadow = herd.receiveShadow = true;
    const water = new T.Mesh(
      new T.CircleGeometry(4.36, 72).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({
        color: 0x2c5a66,
        roughness: 0.06,
        metalness: 0.35,
      }),
    );
    water.position.set(sea.x, 7.75, sea.z);
    this.baked.sea.add(herd, water);
  }

  // ---- People
  get dressed() {
    return this.visitors.length > 0;
  }
  // A few priests at their work give the building its scale.
  async prepareVisitors() {
    if (this.visitors.length) return;
    const models = await loadCrowd(this.source.crowd);
    if (this.visitors.length) return;
    this.visitors = populate(models);
    for (const crowd of this.visitors) this.scene.add(crowd.mesh);
    this.lastShadow = "";
  }
  async prepareStage() {
    if (this.stage) return;
    const [{ dedicationStage }, figures, models] = await Promise.all([
      import("./dedication.js"),
      loadFigures(this.source.figures),
      loadCrowd(this.source.crowd),
    ]);
    this.stage ??= dedicationStage(this, figures, models);
  }
  play(run?: Run<Beat>) {
    this.run = run;
    if (run) return;
    this.stage?.stop();
    this.glory = 0;
    this.objects.ark.visible = true;
  }
  labels() {
    return (this.run ? this.stage!.labels() : []).flatMap(
      ({ at, ...label }) => {
        const spot = this.spot(at);
        return spot ? [{ ...label, ...spot }] : [];
      },
    );
  }
  get jumps() {
    return this.stage?.jumps ?? 0;
  }

  // ---- Where the visitor is
  get active() {
    return (
      (!this.selected && !this.section && this.explorer.moving) ||
      this.motion.pending
    );
  }
  get still() {
    return (
      !!this.selected &&
      this.selected !== "lampstands" &&
      !this.motion.pending &&
      Math.abs(this.daylight - Number(!this.night)) < 0.001
    );
  }
  get lens() {
    return this.run ? this.stage!.camera : this.camera;
  }
  get place(): Place {
    return this.section ?? this.explorer.room;
  }
  get room(): Room {
    return this.explorer.room;
  }
  get study() {
    return (this.drawing ??= new Drawing(
      ids
        .filter(id => id !== "courts" && id !== "palace" && id !== "platform")
        .map(id => this.objects[id]),
      this.airs.outdoors,
    ));
  }
  setQuality(preset: Preset) {
    this.quality.select(preset);
    this.resize();
  }
  visit(place: Place) {
    this.motion.clear();
    if (isSection(place)) {
      this.section = place;
      this.study.open(place);
    } else {
      this.section = undefined;
      this.explorer.visit(place);
    }
  }
  resize() {
    if (this.section) this.study.resize();
    const { scale, shadow } = this.quality.current;
    const stationary =
      this.quality.preset === "automatic" && !this.movingQuality;
    const target =
      this.selected || this.section ? 1.5 : stationary ? 1.1 : scale;
    const ratio = Math.min(
      devicePixelRatio,
      target,
      Math.sqrt(3200000 / (innerWidth * innerHeight)),
    );
    if (this.lastRatio !== ratio) {
      this.renderer.setPixelRatio(ratio);
      this.lastRatio = ratio;
    }
    if (innerWidth !== this.lastWidth || innerHeight !== this.lastHeight) {
      this.renderer.setSize(innerWidth, innerHeight, false);
      this.lastWidth = innerWidth;
      this.lastHeight = innerHeight;
    }
    const map = shadow * 2;
    if (this.sun.shadow.mapSize.width !== map) {
      this.sun.shadow.mapSize.set(map, map);
      this.lastShadow = "";
    }
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    const panel = document.querySelector("aside")!.getBoundingClientRect();
    const w =
      innerWidth - (panel.height >= innerHeight * 0.8 ? panel.width : 0);
    const h =
      innerHeight - (panel.width >= innerWidth * 0.99 ? panel.height : 0);
    this.orbit.aspect = w / h;
    this.orbit.setViewOffset(
      w,
      h,
      0,
      h === innerHeight ? 0 : 22,
      innerWidth,
      innerHeight,
    );
  }

  // ---- A closer look at one thing
  private model(id: Id) {
    const { objects, baked } = this;
    if (id === "house")
      return [
        baked.house,
        baked["side-rooms"],
        baked.porch,
        baked.ceiling,
        baked.jachin,
        baked.boaz,
      ];
    if (id === "pillars") return [baked.jachin];
    if (id === "stands") return [baked.stands.children[0]];
    if (id === "lampstands" || id === "tables")
      return [objects[id].children[0]];
    if (id === "courts") return [baked["inner-court"], baked["great-court"]];
    if (id === "carvings" || id === "windows") return [this.bay(id)];
    return [objects[id]];
  }
  // One bay of the long wall, with its window or its carvings.
  private bay(id: "carvings" | "windows") {
    const wall = new T.Group();
    this.baked.house.traverse(o => {
      const mesh = o as T.Mesh;
      if (!mesh.isMesh || mesh.parent!.userData.section !== "north") return;
      wall.add(mesh.clone());
    });
    const bay = new T.Group();
    const [low, high] =
      id === "carvings" ? [floor, floor + 11] : [floor + 18.5, floor + 30];
    const limits: [T.Vector3, number][] = [
      [new V(1, 0, 0), 27.5],
      [new V(-1, 0, 0), -12.5],
      [new V(0, 1, 0), -low],
      [new V(0, -1, 0), high],
    ];
    const clip = new T.ClippingGroup();
    clip.clippingPlanes = limits.map(([n, d]) => new T.Plane(n, d));
    clip.add(wall);
    bay.add(clip);
    bay.userData.box = new T.Box3(
      new V(-27.5, low, -10.5),
      new V(-12.5, high, -9.8),
    );
    return bay;
  }
  inspect(id?: Id) {
    this.motion.clear();
    this.display.clear();
    this.selected = id;
    if (!id) return;
    let study = this.studies.get(id);
    if (!study) {
      study = new T.Group();
      for (const part of this.model(id)) {
        const copy = part.clone();
        copy.visible = true;
        for (const child of copy.children)
          if (child.userData.curtainSide) child.scale.z = 1;
        study.add(copy);
        if (part.userData.box) study.userData.box = part.userData.box;
      }
      this.studies.set(id, study);
    }
    study.position.set(0, 0, 0);
    study.updateMatrixWorld(true);
    const box: T.Box3 = study.userData.box ?? new T.Box3().setFromObject(study);
    study.position.sub(box.getCenter(new V()));
    this.display.add(study);
    this.radius = box.getSize(new V()).length() / 2;
    this.distance = 0.86;
    this.pitch = 0.3;
    this.yaw = 0.62;
    const facing: Partial<
      Record<Id, [yaw: number, pitch: number, distance: number]>
    > = {
      pillars: [0.5, 0.04, 0.9],
      carvings: [Math.PI / 2, 0, 0.78],
      windows: [Math.PI / 2, -0.06, 0.8],
      doors: [0.12, 0.05, 0.8],
      veil: [0.1, 0.02, 0.8],
      cherubim: [0.1, 0.06, 0.74],
      ark: [0.75, 0.2, 0.86],
      lampstands: [Math.PI / 2 - 0.4, 0.12, 0.84],
      courts: [0.7, 0.75, 0.8],
      house: [0.62, 0.3, 0.8],
    };
    const [yaw, pitch, distance] = facing[id] ?? [
      this.yaw,
      this.pitch,
      this.distance,
    ];
    Object.assign(this, { yaw, pitch, distance });
  }
  look(dx: number, dy: number) {
    if (this.run) return this.stage!.look(dx, dy);
    if (!this.selected && this.section) return this.study.drag(dx, dy);
    if (!this.selected) return this.explorer.look(dx, dy);
    this.motion.drag(dx, dy);
  }
  zoom(dy: number, x?: number, y?: number) {
    if (this.run) return this.stage!.dolly(dy);
    if (!this.selected && this.section) return this.study.zoom(dy);
    if (!this.selected)
      return this.explorer.zoom(dy, x, y, innerWidth, innerHeight);
    this.motion.zoom(dy);
  }
  private aim(x: number, y: number) {
    this.ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.section ? this.study.camera : this.camera,
    );
    this.ray.near = this.section ? this.study.camera.near : 0;
  }
  pick(x: number, y: number): Id | undefined {
    this.aim(x, y);
    const models = this.section
      ? this.study.models
      : ids.map(id => this.objects[id]).filter(o => o.visible);
    const hit = this.ray
      .intersectObjects<T.Object3D>(models, true)
      .find(({ object }) => {
        for (let o: T.Object3D | null = object; o; o = o.parent)
          if (!o.visible) return false;
        return true;
      });
    if (!hit) return;
    let o = hit.object;
    while (o.parent && !ids.includes(o.name as Id)) o = o.parent;
    const id = o.name as Id;
    if (id !== "house" || this.section || this.explorer.room === "courtyard")
      return id;
    // From within, the walls are the carvings and the windows above them.
    return hit.point.y > floor + 20.4 && Math.abs(hit.point.z) > 9
      ? "windows"
      : "carvings";
  }
  approach(x: number, y: number) {
    if (this.section || this.selected) return;
    this.aim(x, y);
    const p = this.ray.ray.intersectPlane(this.plane, new V());
    if (p) this.explorer.approach(p);
  }
  // Screen position of a point, or nothing when it is out of view.
  spot(p: T.Vector3) {
    p.project(this.lens);
    if (Math.abs(p.z) > 1) return;
    return {
      x: (p.x + 1) * 0.5 * innerWidth,
      y: (1 - p.y) * 0.5 * innerHeight,
    };
  }
  positionPins(pins: Record<Id, HTMLElement>) {
    const visible: { x: number; y: number }[] = [];
    const markers = markerRooms[this.explorer.room];
    for (const id of ids) {
      const pin = pins[id];
      const at = markers.includes(id) && this.spot(new V(...anchors[id]));
      pin.hidden =
        !at ||
        this.explorer.flying ||
        at.x < 22 ||
        at.x > innerWidth - 22 ||
        at.y < 88 ||
        at.y > innerHeight - 95 ||
        visible.some(v => Math.hypot(v.x - at.x, v.y - at.y) < 46);
      if (at && !pin.hidden) {
        visible.push(at);
        pin.style.transform =
          "translate(" + Math.round(at.x) + "px," + Math.round(at.y) + "px)";
      }
    }
  }

  // ---- Every frame
  frame(dt: number, bounds?: FrameBounds, active = false) {
    if (this.movingQuality !== active) {
      this.movingQuality = active;
      if (
        this.quality.preset === "automatic" &&
        !this.selected &&
        !this.section
      )
        this.resize();
    }
    const day = (this.daylight = T.MathUtils.lerp(
      this.daylight,
      this.night ? 0 : 1,
      this.reduced.matches ? 1 : Math.min(1, dt * 6),
    ));
    if (!this.reduced.matches && (!this.run || this.run.playing))
      this.elapsed += dt;
    if (this.selected) return this.showStudy(dt, day);
    if (this.section) {
      this.study.frame(dt);
      this.renderer.render(this.study.scene, this.study.camera);
      return;
    }
    const { scene, sun, sky } = this;
    if (this.run) this.stage!.frame(this.run, dt, bounds);
    else this.explorer.update(dt);
    const lens = this.lens;
    const inside = site.inside(lens.position);
    const dark = inside && lens.position.x < shrine.east;
    this.shade = T.MathUtils.damp(
      this.shade,
      inside ? 1 : 0,
      this.run ? 40 : 3.2,
      dt || 1,
    );
    const { shade } = this;
    const dim = (outside: number, within: number) =>
      T.MathUtils.lerp(outside, within, shade);
    sun.color.setRGB(0.36 + 0.64 * day, 0.5 + 0.41 * day, 1 - 0.27 * day);
    sun.intensity = 0.5 + 2.9 * day;
    sky.color.setRGB(0.29 + 0.55 * day, 0.46 + 0.45 * day, 1);
    sky.groundColor.setRGB(
      0.19 + 0.68 * day,
      0.18 + 0.44 * day,
      0.26 + 0.1 * day,
    );
    sky.intensity = dim(0.34 + 0.3 * day, this.bright ? 0.8 : 0.1);
    if (shade > 0.5) {
      sky.color.lerp(warm, shade);
      sky.groundColor.lerp(warm, shade * 0.8);
    }
    scene.environment = !inside
      ? this.airs.outdoors
      : dark
        ? this.airs.shrine
        : this.airs.hall;
    scene.environmentIntensity = dim(
      0.12 + 0.38 * day,
      (this.bright ? 1.25 : dark ? 0.62 : 0.5 + 0.08 * day) + 0.8 * this.glory,
    );
    const open = !!this.run && this.stage!.open;
    this.house(this.elapsed, dt, {
      inside,
      dark,
      bright: this.bright,
      day,
      glory: this.glory,
      traveller: this.explorer.flying && !this.run ? lens.position : undefined,
      open,
    });
    // From the courts, the closed house hides what stands inside it.
    const within = inside || open || lens.position.z ** 2 < 900;
    for (const item of this.indoors) item.visible = within;
    this.plume.update(this.elapsed, inside ? 0.34 : 0);
    this.land.group.visible = !inside || lens.position.x > -8;
    const { stage } = this;
    this.fire.group.visible = !inside;
    if (!inside) {
      this.fire.update(
        this.run ? this.run.elapsed + 7 : this.elapsed,
        this.run ? stage!.flame : 0.85,
        this.run ? stage!.smoke : 0.34,
      );
      this.fire.smoke.light.value.setRGB(
        0.08 + 0.5 * day,
        0.08 + 0.44 * day,
        0.1 + 0.38 * day,
      );
    }
    for (const crowd of this.visitors)
      crowd.mesh.visible = !this.run && !inside;
    const walking = !this.run && this.visitors.length && !inside;
    if (walking) this.visitors.forEach(c => stroll(c, this.elapsed));
    const shadowKey = [
      within,
      inside && !this.run,
      !!this.run,
      this.run?.step.id,
      this.quality.current.shadow,
      this.visitors.length,
      walking ? Math.floor(this.elapsed * 7) : 0,
    ].join();
    if (shadowKey !== this.lastShadow || this.run?.playing) {
      sun.shadow.needsUpdate = true;
      this.lastShadow = shadowKey;
    }
    this.land.update(day, this.elapsed);
    this.renderer.render(scene, lens);
  }
  private showStudy(dt: number, day: number) {
    if (this.selected === "lampstands")
      this.display.traverse(o => {
        if (o.children.some(c => c.name === "flame"))
          flicker(o as T.Group, this.elapsed);
      });
    const { dx, dy, zoom } = this.motion.step(dt);
    this.yaw += dx * 0.005;
    this.pitch = T.MathUtils.clamp(this.pitch + dy * 0.005, -1.5, 1.5);
    this.distance = T.MathUtils.clamp(
      this.distance * Math.exp(0.001 * zoom),
      0.2,
      2,
    );
    const { orbit } = this;
    orbit.position.setFromSphericalCoords(
      (this.radius * 3.6 * this.distance) / Math.min(1, orbit.aspect),
      Math.PI / 2 - this.pitch,
      Math.PI / 2 - this.yaw,
    );
    orbit.near = Math.max(0.02, orbit.position.length() - this.radius * 2.2);
    orbit.far = orbit.position.length() + this.radius * 3;
    orbit.updateProjectionMatrix();
    orbit.lookAt(0, 0, 0);
    const golden = [
      "carvings",
      "windows",
      "doors",
      "veil",
      "cherubim",
      "ark",
      "lampstands",
      "tables",
      "incense-altar",
    ].includes(this.selected!);
    this.studio.environment = golden ? this.airs.hall : this.airs.outdoors;
    this.key.position
      .copy(orbit.position)
      .normalize()
      .add(new V(0.5, 0.9, 0.3));
    this.key.intensity = 1.2 + 1.2 * day;
    this.renderer.render(this.studio, orbit);
  }
}
const warm = new T.Color(1, 0.84, 0.62);

// Paths of the priests at work around the court, and people at the gate.
type Path = {
  from: [number, number];
  to: [number, number];
  pace: number;
  shift: number;
};
const paths: Path[] = [
  { from: [30, -8], to: [46, -30], pace: 1.5, shift: 0 },
  { from: [6, 30], to: [28, 26], pace: 1.4, shift: 9 },
  { from: [-52, 39.5], to: [2, 39.5], pace: 1.6, shift: 4 },
  { from: [80, 14], to: [60, 44], pace: 1.5, shift: 21 },
  { from: [98, 5], to: [92, -30], pace: 1.4, shift: 13 },
  { from: [-40, -40], to: [6, -40], pace: 1.5, shift: 30 },
];
function populate(models: Models) {
  const dress = (i: number) => ({
    robe: robes[(i * 5) % robes.length],
    head: scarves[(i * 3) % scarves.length],
    size: 0.95 + 0.09 * ((i * 7) % 5) * 0.25,
  });
  const at = (x: number, z: number, heading: number, more = {}): Member => ({
    x,
    z,
    heading,
    y: ground(x, z),
    ...more,
  });
  const priests: Member[] = [
    ...paths.map(p => at(p.from[0], p.from[1], 0)),
    at(24.6, -3, -1.3),
    at(25.4, 4, -1.7),
    at(13, 6.4, -1.5),
    at(altar.x - 7.2, 3, -1.6),
    at(altar.x + 3, 7.2, 0.2),
    at(29, 23.4, 3.6),
    at(31.6, 21.6, 0.7),
  ];
  const people: Member[] = [];
  const groups = [
    [112, 7],
    [120, -12],
    [116, 26],
    [128, 4],
    [132, 40],
    [118, -44],
    [95, 40],
    [92, -42],
    [134, -20],
  ];
  groups.forEach(([x, z], g) => {
    const n = 3 + (g % 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + g;
      people.push(
        at(
          x + 1.6 * Math.cos(a),
          z + 1.6 * Math.sin(a),
          Math.PI / 2 - a,
          dress(g * 5 + i),
        ),
      );
    }
  });
  return [
    new Crowd(models.priest, priests),
    new Crowd(
      models.man,
      people.filter((_, i) => i % 3),
    ),
    new Crowd(
      models.youth,
      people.filter((_, i) => i % 3 === 0),
    ),
  ];
}
function stroll(crowd: Crowd, time: number) {
  const walkers = crowd.members.length === paths.length + 7 ? paths : [];
  walkers.forEach((p, i) => {
    const dx = p.to[0] - p.from[0],
      dz = p.to[1] - p.from[1];
    const length = Math.hypot(dx, dz);
    // Walk over, wait, turn round and come back.
    const leg = length / p.pace,
      rest = 5;
    const t = (time + p.shift) % (2 * (leg + rest));
    const back = t > leg + rest;
    const u = Math.min(1, (back ? t - leg - rest : t) / leg);
    const k = back ? 1 - u : u;
    const heading = Math.atan2(-dx, -dz) + (back ? Math.PI : 0);
    const turned =
      u < 1
        ? heading
        : heading +
          Math.PI *
            T.MathUtils.smoothstep(
              (back ? t - leg - rest : t) - leg,
              rest - 1.4,
              rest,
            );
    const x = p.from[0] + dx * k,
      z = p.from[1] + dz * k;
    crowd.put(i, x, z, turned, ground(x, z));
  });
  crowd.every(i => {
    const p = walkers[i];
    if (!p) return ["calm", 0];
    const leg = Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1]) / p.pace;
    const t = (time + p.shift) % (leg + 5);
    return t < leg ? ["walk", (t * p.pace) / 2.1] : ["calm", 0];
  });
}
