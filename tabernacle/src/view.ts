import { Quality, type Preset } from "./quality.js";
import { furniture, flicker } from "./furniture.js";
import { ark } from "./ark.js";
import { Study } from "./study.js";
import { sanctuaryLighting } from "./sanctuary-light.js";
import {
  isSection,
  markerRooms,
  type Place,
  type Room,
  type Section,
} from "./rooms.js";
import { Motion } from "./motion.js";
import * as T from "three/webgpu";
import { desert } from "./desert.js";
import { altarX, woodTop } from "./altar.js";
import { Fire } from "./fire.js";
import { loadFigures } from "./figures.js";
import type { Person } from "./person.js";
import type { Stage, FrameBounds } from "./ceremonies/stage.js";
import type { Run } from "./ceremonies/run.js";
import type { Detail, Outfit } from "./vestments.js";
import { layers, stoneSpot } from "./wardrobe.js";
import { softHighlights } from "./tone.js";
import { Explorer } from "./explore.js";
import type { loadAssets } from "./assets.js";
import { ids, type Id } from "./text.js";

export type Inspection = Id | "garments";
const V = T.Vector3;
const front = -Math.PI / 2;
// Focus height, radius, tilt and turn in the inspection studio.
const portraits: Partial<Record<Detail, [number, number, number, number]>> = {
  plate: [3.47, 0.34, 0.03, 0.16],
  tunic: [1.75, 1.3, 0.05, 0.34],
  cap: [3.52, 0.42, 0.16, 0.5],
  turban: [3.52, 0.42, 0.16, 0.5],
  robe: [1.6, 1.35, 0.06, 0.4],
  ephod: [2.6, 0.72, 0.16, 0.5],
  breastpiece: [2.56, 0.41, 0.02, 0.06],
  hem: [0.62, 0.62, 0.05, 0.26],
  sash: [1.86, 0.68, 0.06, 0.32],
  "linen-sash": [1.86, 0.68, 0.06, 0.32],
};
const anchors: Record<Id, T.Vector3> = {
  "east-gate": new V(50, 6, 0),
  court: new V(-20, 6, 25),
  "bronze-altar": new V(23, 6, 0),
  "bronze-basin": new V(5, 3.7, 0),
  "tent-screen": new V(-10, 8, 0),
  framework: new V(-16, 5, -4.6),
  coverings: new V(-26, 11, 0),
  lampstand: new V(-20, 3.38, 3),
  "bread-table": new V(-20, 1, -3),
  "bread-of-the-presence": new V(-20, 2.56, -3),
  "incense-altar": new V(-27, 2.28, 0),
  "inner-veil": new V(-30, 6, 0),
  "ark-of-the-covenant": new V(-35, 0.8, 0.73),
  "atonement-cover": new V(-35, 2.82, 0),
};
function reflections() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [i, color] of [
    [0, "#8fb5d6"],
    [0.47, "#fffae4"],
    [0.51, "#55463b"],
    [0.6, "#c8a27a"],
    [1, "#c49265"],
  ] as const)
    g.addColorStop(i, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = "#fffce5";
  ctx.fillRect(100, 70, 44, 65);
  const texture = new T.CanvasTexture(c);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

// Reflections inside the tent: gilded walls, lamplight to the south and the
// dyed linen overhead. The gold would otherwise mirror an open sky.
function glow() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const base = g.createLinearGradient(0, 0, 0, 256);
  for (const [i, color] of [
    [0, "#2a1c2c"],
    [0.24, "#3b2430"],
    [0.36, "#6b431a"],
    [0.58, "#8a5a22"],
    [0.68, "#4a2f18"],
    [1, "#5b412a"],
  ] as const)
    base.addColorStop(i, color);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 21) {
    g.fillStyle = x % 2 ? "#ffcf7a22" : "#2a160833";
    g.fillRect(x, 86, 9, 86);
  }
  for (const [x, y, r, color] of [
    [384, 112, 60, "#ffc772"],
    [128, 118, 46, "#d9964266"],
    [256, 100, 40, "#c98a3d66"],
  ] as const) {
    const spot = g.createRadialGradient(x, y, 0, x, y, r);
    spot.addColorStop(0, color);
    spot.addColorStop(1, "#00000000");
    g.fillStyle = spot;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 7; i++) {
    g.fillStyle = "#fff0c8";
    g.fillRect(366 + i * 6, 106, 3, 8);
  }
  const texture = new T.CanvasTexture(c);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const warm = new T.Color(1, 0.88, 0.72);

export class View {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(45, 1, 0.06, 1400);
  readonly explorer = new Explorer(this.camera);
  objects: Record<Id, T.Group>;
  private sanctuary: ReturnType<typeof sanctuaryLighting>;
  private diagrams?: Study;
  get study() {
    return (this.diagrams ??= new Study(this.objects, this.scene.environment!));
  }
  readonly quality = new Quality();
  private lastShadow = "";
  private movingQuality = false;
  private lastRatio = 0;
  private lastWidth = 0;
  private lastHeight = 0;
  get active() {
    return (
      (!this.selected && !this.section && this.explorer.moving) ||
      this.selected === "garments" ||
      this.motion.pending
    );
  }
  get still() {
    return (
      !!this.selected &&
      this.selected !== "lampstand" &&
      this.selected !== "garments" &&
      !this.motion.pending &&
      Math.abs(this.daylight - Number(!this.night)) < 0.001
    );
  }
  setQuality(preset: Preset) {
    this.quality.select(preset);
    this.resize();
  }
  section?: Section;
  bright = false;
  lidOpen = false;
  private lid?: T.Group;
  private displayLamp?: T.Group;
  private stage?: Stage;
  private run?: Run;
  // People, animals and their stage arrive the first time they are needed.
  async prepareStage() {
    if (this.stage) return;
    const [{ Stage }, { tent }, figures] = await Promise.all([
      import("./ceremonies/stage.js"),
      import("./ceremonies/scenes.js"),
      loadFigures(),
    ]);
    this.stage ??= new Stage(this.scene, this.objects, figures, tent);
  }
  get dressed() {
    return !!this.figure;
  }
  async prepareFigure() {
    if (this.figure) return;
    const [{ Person }, figures] = await Promise.all([
      import("./person.js"),
      loadFigures(),
    ]);
    this.figure ??= new Person(figures, "aaron", 0);
    this.junior ??= new Person(figures, "priest", 1);
  }
  play(run?: Run) {
    this.run = run;
    if (!run) this.stage?.stop();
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
  get lens() {
    return this.run ? this.stage!.camera : this.camera;
  }
  get place(): Place {
    return this.section ?? this.explorer.room;
  }
  get room(): Room {
    return this.explorer.room;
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
  toggleCover() {
    if (!this.lid) return;
    this.lidOpen = !this.lidOpen;
    this.lid.visible = !this.lidOpen;
    this.pitch = this.lidOpen ? 1.22 : 0.34;
    this.distance = this.lidOpen ? 0.61 : 0.96;
  }
  private sun = new T.DirectionalLight();
  private sky = new T.HemisphereLight();
  readonly landscape: ReturnType<typeof desert>;
  private fire = new Fire(1.5);
  private ray = new T.Raycaster();
  private floor = new T.Plane(new V(0, 1, 0), 0);
  private skyColor = new T.Color();
  private studio = new T.Scene();
  private orbit = new T.PerspectiveCamera(36, 1, 0.01, 3000);
  private display = new T.Group();
  private studies = new Map<Id, T.Group>();
  private key = new T.DirectionalLight(0xffead1, 2.4);
  private motion = new Motion();
  private yaw = 0;
  private pitch = 0;
  private distance = 1;
  private radius = 1;
  private elapsed = 0;
  private daylight = 1;
  private shade = 0;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  selected?: Inspection;
  private figure?: Person;
  private junior?: Person;
  stone?: number;
  // The view of a garment glides between details.
  private readonly aim = new T.Vector3();
  private readonly aimGoal = new T.Vector3();
  private radiusGoal = 1;
  private yawGoal = 0;
  private pitchGoal = 0;
  private dressing = Infinity;
  private touched = 0;
  outfit: Outfit = "high-priest";
  detail: Detail = "high-priest";
  showGarments(outfit: Outfit, detail: Detail = outfit, stone?: number) {
    const change = this.selected !== "garments" || this.outfit !== outfit;
    this.outfit = outfit;
    this.detail = detail;
    this.stone = detail === "breastpiece" ? stone : undefined;
    if (change) {
      this.inspect("garments");
      return;
    }
    // A closer look at one piece needs him fully dressed.
    if (detail !== outfit) this.dressing = Infinity;
    this.frameDetail();
  }
  // Put on each piece in the order given in Leviticus 8:7–9.
  dressAgain() {
    this.dressing = this.reduced.matches ? Infinity : 0;
    this.detail = this.outfit;
    this.stone = undefined;
    this.frameDetail();
  }
  private get person() {
    return this.outfit === "priest" ? this.junior! : this.figure!;
  }
  private frameDetail(now = false) {
    const [height, radius, tilt, turn] = portraits[this.detail] ?? [
      1.94, 2.06, 0.05, 0.28,
    ];
    this.aimGoal.set(0, height, 0);
    this.radiusGoal = radius;
    this.pitchGoal = tilt;
    this.yawGoal = front + turn;
    if (this.stone !== undefined) {
      const [x, y] = stoneSpot(this.stone);
      this.aimGoal.set(x * 0.72, y, -0.2);
      this.radiusGoal = 0.225;
      this.yawGoal = front - x * 0.9;
      this.pitchGoal = 0.04;
    }
    this.distance = 1;
    this.touched = 0;
    this.yawGoal =
      this.yaw +
      Math.atan2(
        Math.sin(this.yawGoal - this.yaw),
        Math.cos(this.yawGoal - this.yaw),
      );
    if (now || this.reduced.matches) {
      this.aim.copy(this.aimGoal);
      this.radius = this.radiusGoal;
      this.yaw = this.yawGoal;
      this.pitch = this.pitchGoal;
    }
  }
  pickGarment(x: number, y: number): Detail | `stone-${number}` | undefined {
    if (this.selected !== "garments" || !this.figure) return;
    this.ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.orbit,
    );
    this.ray.near = 0;
    const hit = this.ray
      .intersectObject(this.person.body, true)
      .find(({ object }) => {
        for (let node: T.Object3D | null = object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
    if (!hit) return;
    const { name } = hit.object;
    const high = this.outfit === "high-priest";
    if (name.startsWith("stone-")) return name as `stone-${number}`;
    if (name === "breastpiece" || name === "ephod" || name === "hem")
      return name;
    if (name === "plate" || name === "ribbon") return "plate";
    if (name === "turban") return high ? "plate" : "turban";
    if (name === "cap") return "cap";
    if (name === "sash")
      return high ? "ephod" : this.outfit === "priest" ? "sash" : "linen-sash";
    if (name === "legs" || name === "hands" || name.startsWith("face")) return;
    return high ? (hit.point.y < 1 ? "hem" : "robe") : "tunic";
  }
  private wearStudy(dt: number) {
    const { person } = this;
    const time = this.elapsed;
    const walking = this.detail === "hem" || this.detail === "robe";
    this.stride = T.MathUtils.damp(
      this.stride,
      walking && !this.reduced.matches ? 1 : 0,
      2.5,
      dt,
    );
    this.travelled += dt * 1.7 * this.stride;
    this.dressing += dt;
    const regal = this.outfit === "high-priest";
    if (regal) {
      layers.forEach((layer, i) => {
        person.garments.worn[layer] = T.MathUtils.smoothstep(
          this.dressing,
          0.5 + i * 1.15,
          1.6 + i * 1.15,
        );
      });
      for (let i = 0; i < 12; i++) {
        const stone = person.garments.stone(i);
        if (!stone) continue;
        const chosen = this.stone === i;
        // A glint passes along the rows until one stone is chosen.
        const glint =
          this.detail === "breastpiece" && this.stone === undefined
            ? Math.max(0, Math.cos(time * 1.5 - i * 0.52)) ** 24
            : 0;
        const goal = chosen
          ? 0.42 + 0.12 * Math.sin(time * 2.4)
          : 0.05 + 0.4 * glint;
        stone.material.emissiveIntensity = T.MathUtils.damp(
          stone.material.emissiveIntensity,
          goal,
          7,
          dt,
        );
        const k = (stone.userData.lift = T.MathUtils.damp(
          stone.userData.lift ?? 0,
          chosen ? 1 : 0,
          6,
          dt,
        ));
        stone.userData.home ??= stone.position.z;
        stone.position.z = stone.userData.home - 0.035 * k;
        stone.scale.setScalar(1 + 0.24 * k);
      }
    }
    const open =
      this.detail === this.outfit ? 0.5 + 0.5 * Math.sin(time * 0.35) : 0;
    const hand = (side: number) => ({
      at: new V(
        side * (0.52 + 0.1 * open),
        1.92 + 0.1 * open,
        -0.22 - 0.2 * open,
      ),
      face: new V(-side * 0.7, 0.35 + 0.4 * open, 0.2).normalize(),
      point: new V(side * 0.12, -0.7, -0.7).normalize(),
      curl: 0.35,
      weight: 0.75 * (1 - this.stride),
    });
    person.pose(
      { left: hand(-1), right: hand(1) },
      this.travelled,
      1.7 * this.stride,
      dt,
      time,
    );
  }
  private stride = 0;
  private travelled = 0;
  night = false;
  private readonly outdoors: T.Texture;
  private readonly indoors: T.Texture;
  constructor(
    public renderer: T.Renderer,
    assets: Awaited<ReturnType<typeof loadAssets>>,
  ) {
    this.objects = { ...assets.objects, ...furniture(), ...ark() };
    // Show the poles in the isolated transport view. The south pole
    // would pass through the ramp when the altar is in service.
    for (const part of this.objects["bronze-altar"].children)
      if (part.userData.carryingPoles) part.visible = false;
    this.fire.group.position.set(altarX, woodTop - 0.16, 0);
    this.scene.add(this.fire.group);
    this.sanctuary = sanctuaryLighting(this.scene, this.objects);
    this.landscape = desert(this.scene, assets.ground);
    renderer.shadowMap.enabled = true;
    softHighlights(renderer);
    renderer.shadowMap.type = T.PCFShadowMap;
    this.scene.environment =
      this.studio.environment =
      this.outdoors =
        reflections();
    this.indoors = glow();
    this.sun.position.set(60, 60, -45);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -73,
      right: 73,
      top: 66,
      bottom: -66,
      near: 1,
      far: 220,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.autoUpdate = false;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.048;
    this.scene.add(this.sun, this.sky, ...Object.values(this.objects));
    for (const id of ids) this.objects[id].name = id;

    const key = this.key;
    key.position.set(5, 8, -4);
    this.studio.environmentIntensity = 0.52;
    this.studio.add(
      this.display,
      key,
      new T.HemisphereLight(0xfff9e9, 0xac9a8c, 1.7),
    );
    this.studio.background = new T.Color("#28241e");
    this.resize();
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
    if (this.sun.shadow.mapSize.width !== shadow) {
      this.sun.shadow.mapSize.set(shadow, shadow);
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
  inspect(id?: Inspection) {
    this.motion.clear();
    this.display.clear();
    this.selected = id;
    this.lid = undefined;
    this.lidOpen = false;
    if (!id) return;
    if (id === "garments") {
      const { person } = this;
      person.dress(this.outfit);
      person.settle();
      this.display.add(person.body);
      this.dressing =
        this.outfit === "high-priest" &&
        this.detail === this.outfit &&
        !this.reduced.matches
          ? 0
          : Infinity;
      this.stride = 0;
      this.frameDetail(true);
      return;
    }
    let model = this.studies.get(id);
    if (!model) {
      model = new T.Group();
      const parts: Id[] =
        id === "ark-of-the-covenant"
          ? [id, "atonement-cover"]
          : id === "bread-table"
            ? [id, "bread-of-the-presence"]
            : [id];
      for (const part of parts) {
        const copy = this.objects[part].clone();
        copy.visible = true;
        for (const part of [...copy.children]) {
          if (part.userData.section || part.userData.carryingPoles)
            part.visible = true;
          if (part.userData.ramp) copy.remove(part);
        }
        for (const child of copy.children)
          if (child.userData.curtainSide) child.scale.z = 1;
        model.add(copy);
      }
      this.studies.set(id, model);
    }
    if (id === "lampstand")
      this.displayLamp = model.getObjectByName("lampstand") as T.Group;
    if (id === "ark-of-the-covenant") {
      this.lid = model.getObjectByName("atonement-cover") as T.Group;
      this.lid.visible = true;
    }
    const box = new T.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new V()));
    this.display.add(model);
    this.radius = box.getSize(new V()).length() / 2;
    this.distance = 1;
    this.pitch = id === "court" ? 0.93 : id === "east-gate" ? 0.15 : 0.39;
    this.yaw =
      id === "east-gate" || id === "inner-veil" || id === "tent-screen"
        ? 0.18
        : 0.67;
    if (id === "lampstand") {
      this.yaw = -0.6;
      this.pitch = 0.16;
      this.distance = 0.84;
    }
    if (id === "atonement-cover" || id === "ark-of-the-covenant") {
      this.yaw = 1.17;
      this.pitch = 0.23;
    }
    if (id === "coverings" || id === "framework") {
      this.yaw = 1.14;
      this.pitch = 0.47;
    }
  }
  look(dx: number, dy: number) {
    if (this.run) return this.stage!.look(dx, dy);
    if (!this.selected && this.section) return this.study.drag(dx, dy);
    if (!this.selected) return this.explorer.look(dx, dy);
    this.touched = 6;
    this.motion.drag(dx, dy);
  }
  zoom(dy: number, x?: number, y?: number) {
    if (this.run) return this.stage!.dolly(dy);
    if (!this.selected && this.section) return this.study.zoom(dy);
    if (!this.selected)
      return this.explorer.zoom(dy, x, y, innerWidth, innerHeight);
    this.touched = 6;
    this.motion.zoom(dy);
  }
  private updateOrbit(dt: number) {
    const { dx, dy, zoom } = this.motion.step(dt);
    if (this.selected === "garments") {
      // Turn slowly on its own until the visitor takes hold of the view.
      this.touched = Math.max(0, this.touched - dt);
      if (!this.touched && this.detail === this.outfit && !this.reduced.matches)
        this.yawGoal += dt * 0.16;
      this.yawGoal += dx * 0.005;
      this.pitchGoal = T.MathUtils.clamp(
        this.pitchGoal + dy * 0.005,
        -0.5,
        1.3,
      );
      const k = dt
        ? 1 - Math.exp(-(dx || dy || this.touched > 5.5 ? 16 : 4.5) * dt)
        : 1;
      this.yaw += (this.yawGoal - this.yaw) * k;
      this.pitch += (this.pitchGoal - this.pitch) * k;
      this.radius += (this.radiusGoal - this.radius) * k;
      this.aim.lerp(this.aimGoal, k);
    } else {
      this.yaw += dx * 0.005;
      this.pitch = T.MathUtils.clamp(this.pitch + dy * 0.005, -1.52, 1.52);
      this.aim.set(0, 0, 0);
    }
    this.distance = T.MathUtils.clamp(
      this.distance * Math.exp(0.001 * zoom),
      this.selected === "garments"
        ? Math.min(1, Math.max(0.42, 0.79 / (this.radius * 4.25)))
        : 0.26,
      2,
    );
  }
  pick(x: number, y: number) {
    this.ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.section ? this.study.camera : this.camera,
    );
    // The raycaster also intersects invisible nodes. Respect the cut planes and
    // omit hidden roof meshes when the visitor selects furniture from above.
    const models = this.section
      ? this.study.models
      : (Object.values(this.objects).filter(o => o.visible) as T.Object3D[]);
    if (!this.section && this.landscape.tents.parent?.visible)
      models.push(this.landscape.tents);
    this.ray.near = this.section ? this.study.camera.near : 0;
    const hit = this.ray
      .intersectObjects<T.Object3D>(models, true)
      .find(hit => {
        for (let node: T.Object3D | null = hit.object; node; node = node.parent)
          if (!node.visible) return false;
        return true;
      });
    if (hit?.object === this.landscape.tents && hit.instanceId !== undefined)
      return this.landscape.sites[hit.instanceId].id;
    if (hit) {
      let o = hit.object;
      while (
        o.parent &&
        o.parent !== this.scene &&
        o.parent !== this.diagrams?.scene
      )
        o = o.parent;
      return o.name as Id;
    }
  }
  approach(x: number, y: number) {
    if (this.section || this.selected) return;
    this.ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    );
    const p = this.ray.ray.intersectPlane(this.floor, new V());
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
    const visible: T.Vector3[] = [];
    const markers = markerRooms[this.explorer.room];
    for (const id of ids) {
      const pin = pins[id];
      if (!markers.includes(id)) {
        pin.hidden = true;
        continue;
      }
      const a = anchors[id];
      const p = a.clone();
      p.project(this.camera);
      p.x = (p.x + 1) * 0.5 * innerWidth;
      p.y = (1 - p.y) * 0.5 * innerHeight;
      pin.hidden =
        this.explorer.flying ||
        Math.abs(p.z) > 1 ||
        p.x < 22 ||
        p.x > innerWidth - 22 ||
        p.y < 88 ||
        p.y > innerHeight - 95 ||
        visible.some(v => Math.hypot(v.x - p.x, v.y - p.y) < 46);
      if (!pin.hidden) {
        visible.push(p);
        pin.style.transform =
          "translate(" + Math.round(p.x) + "px," + Math.round(p.y) + "px)";
      }
    }
  }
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
    if (this.selected) {
      if (this.selected === "lampstand" && this.displayLamp)
        flicker(this.displayLamp, this.elapsed);
      if (this.selected === "garments") this.wearStudy(dt);
      this.updateOrbit(dt);
      const widthFactor =
        this.selected === "garments" && this.detail === this.outfit ? 0.52 : 1;
      this.orbit.position.setFromSphericalCoords(
        (this.radius * 4.25 * this.distance) /
          Math.min(1, this.orbit.aspect / widthFactor),
        Math.PI / 2 - this.pitch,
        Math.PI / 2 - this.yaw,
      );
      this.orbit.position.add(this.aim);
      this.orbit.lookAt(this.aim);
      this.key.color.setRGB(
        0.53 + day * 0.47,
        0.68 + day * 0.15,
        1 - day * 0.36,
      );
      this.key.intensity = 1.3 + 1.1 * day;
      this.studio.background = this.skyColor.setRGB(
        0.008 + 0.021 * day,
        0.012 + 0.012 * day,
        0.022 - 0.004 * day,
      );
      this.renderer.render(this.studio, this.orbit);
      return;
    }
    if (this.section) {
      this.study.frame(dt);
      this.renderer.render(this.study.scene, this.study.camera);
      return;
    }
    if (this.run) this.stage!.frame(this.run, dt, bounds);
    else this.explorer.update(dt);
    const activeCamera = this.lens;
    const inside = this.run ? this.run.indoor : this.explorer.inside;
    this.sun.color.setRGB(0.32 + 0.68 * day, 0.49 + 0.41 * day, 1 - 0.25 * day);
    this.sun.intensity = 0.52 + 1.78 * day;
    this.sky.color.setRGB(0.29 + 0.57 * day, 0.46 + 0.46 * day, 1);
    this.sky.groundColor.setRGB(
      0.19 + 0.7 * day,
      0.18 + 0.38 * day,
      0.26 + 0.08 * day,
    );
    this.sky.intensity = 0.39 + 1.06 * day;
    this.scene.environmentIntensity = 0.1 + 0.29 * day;
    // Under the coverings only the lamps, the coals and their reflections
    // give light. Ease between the two exposures while passing the curtain.
    this.shade = T.MathUtils.damp(
      this.shade,
      inside ? 1 : 0,
      this.run ? 40 : 3.4,
      dt || 1,
    );
    const shade = this.shade;
    this.scene.environment = shade > 0.5 ? this.indoors : this.outdoors;
    const dim = (outside: number, within: number) =>
      T.MathUtils.lerp(outside, within, shade);
    this.sky.intensity = dim(
      this.sky.intensity,
      this.bright ? 0.95 : this.run ? 0.42 : 0.2,
    );
    if (shade > 0.5) {
      this.sky.color.lerp(warm, shade);
      this.sky.groundColor.lerp(warm, shade * 0.7);
    }
    this.scene.environmentIntensity = dim(
      this.scene.environmentIntensity,
      this.bright ? 1.1 : 0.6,
    );
    this.sanctuary(
      this.elapsed,
      dt,
      this.bright,
      inside,
      this.explorer.flying && !this.run ? activeCamera.position : undefined,
      !!this.run && this.stage!.open,
      !!this.run?.playing,
    );
    // The closed tent hides its furnishings from everywhere in the court.
    const hidden = !this.run && this.explorer.far;
    for (const id of [
      "lampstand",
      "bread-table",
      "incense-altar",
      "ark-of-the-covenant",
      "atonement-cover",
    ] as const)
      this.objects[id].visible = !hidden;
    if (!this.run) this.objects["bread-of-the-presence"].visible = !hidden;
    this.landscape.detail(inside, this.quality.current.rocks);
    this.fire.group.visible = !inside;
    if (!inside) {
      const { stage } = this;
      if (this.run && stage)
        this.fire.update(this.run.elapsed + 7, stage.flame, stage.smoke);
      else this.fire.update(this.elapsed, 0.8, 0.3);
      this.fire.smoke.light.value.setRGB(
        0.08 + 0.46 * day,
        0.08 + 0.39 * day,
        0.1 + 0.33 * day,
      );
    }
    const shadowKey = [
      inside,
      hidden,
      this.run?.step.id,
      this.run?.lesson.id,
      this.quality.current.shadow,
    ].join();
    if (shadowKey !== this.lastShadow || this.run?.playing) {
      this.sun.shadow.needsUpdate = !inside;
      this.lastShadow = shadowKey;
    }
    this.landscape.update(day, this.elapsed);
    this.renderer.render(this.scene, activeCamera);
  }
}
