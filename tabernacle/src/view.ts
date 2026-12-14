import { loads } from "./loads.js";
import { furniture, flicker } from "./furniture.js";
import { ark } from "./ark.js";
import { Study } from "./study.js";
import { sanctuaryLighting } from "./sanctuary-light.js";
import { markerRooms, isSection, type Place, type Section } from "./rooms.js";
import { Motion } from "./motion.js";
import * as T from "three/webgpu";
import { desert } from "./desert.js";
import { Stage, type FrameBounds } from "./ceremonies/stage.js";
import type { Run } from "./ceremonies/run.js";
import { Movement } from "./movement.js";
import { structures } from "./structures.js";
import { ids, type Id } from "./text.js";

const V = T.Vector3;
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

function embers(scene: T.Scene) {
  const light = new T.PointLight(0xff8c29, 65, 21);
  light.position.set(23, 4.3, 0);
  scene.add(light);
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#ffad39");
  g.addColorStop(0.34, "#ff9b30bb");
  g.addColorStop(0.68, "#ff763e44");
  g.addColorStop(1, "#ff6a2100");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(c);
  const fire = Array.from({ length: 26 }, (_, i) => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    sprite.position.set(
      23 + (Math.cos(i * 4) * i) / 19,
      3,
      (Math.sin(i * 4) * i) / 19,
    );
    scene.add(sprite);
    return sprite;
  });
  return (t: number) => {
    light.intensity = 64 + 9 * Math.sin(t * 13) + 5 * Math.sin(t * 19);
    fire.forEach((s, i) => {
      const f = (i / 26 + t * (0.9 + (i % 5) * 0.13)) % 1;
      s.position.y = 2.8 + f * (1.3 + 0.7 * Math.sin(i * 35));
      s.position.x =
        23 + (Math.cos(i * 4) * i) / 19 + 0.13 * Math.sin(t * 6 + i);
      s.scale.set(0.87 - f * 0.52, 2.2 - f * 0.7, 1);
      s.material.opacity = 0.65 * (1 - f);
    });
  };
}

export class View {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(45, 1, 0.06, 1400);
  movement = new Movement(this.scene, this.camera);
  objects = { ...structures(), ...furniture(), ...ark() };
  private sanctuary = sanctuaryLighting(this.scene, this.objects);
  readonly study: Study;
  section?: Section;
  bright = false;
  lidOpen = false;
  private lid?: T.Group;
  private displayLamp?: T.Group;
  private stage?: Stage;
  private run?: Run;
  play(run?: Run) {
    this.movement.suspend();
    this.run = run;
    if (run) this.stage ??= new Stage(this.scene, this.objects);
    else this.stage?.stop();
  }
  get place(): Place {
    return this.section ?? this.movement.room;
  }
  visit(place: Place) {
    this.movement.stop();
    this.motion.clear();
    if (isSection(place)) {
      this.section = place;
      this.study.open(place);
    } else {
      this.section = undefined;
      this.movement.visit(place);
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
  readonly landscape = desert(this.scene);
  private fire = embers(this.scene);
  private showLoad = loads(this.scene);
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
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");
  selected?: Id;
  night = false;
  constructor(public renderer: T.Renderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    this.scene.environment = this.studio.environment = reflections();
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
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.048;
    this.scene.add(this.sun, this.sky, ...Object.values(this.objects));
    for (const id of ids) this.objects[id].name = id;
    this.study = new Study(this.objects, this.scene.environment);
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
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.setSize(innerWidth, innerHeight, false);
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
  inspect(id?: Id) {
    this.movement.stop();
    this.motion.clear();
    this.display.clear();
    this.selected = id;
    this.lid = undefined;
    this.lidOpen = false;
    if (!id) return;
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
    if (this.run) return this.stage!.look(dx);
    if (!this.selected && this.section) return this.study.drag(dx, dy);
    if (!this.selected) return this.movement.look(dx, dy);
    this.motion.drag(dx, dy);
  }
  zoom(dy: number) {
    if (this.run) return this.stage!.dolly(dy);
    if (!this.selected && this.section) return this.study.zoom(dy);
    if (!this.selected) return this.movement.zoom(dy);
    this.motion.zoom(dy);
  }
  private updateOrbit(dt: number) {
    const { dx, dy, zoom } = this.motion.step(dt);
    this.yaw += dx * 0.005;
    this.pitch = T.MathUtils.clamp(this.pitch + dy * 0.005, -1.52, 1.52);
    this.distance = T.MathUtils.clamp(
      this.distance * Math.exp(0.001 * zoom),
      0.26,
      2,
    );
  }
  // Prefer the nearby furnishing over an object seen through the entrance.
  nearby() {
    if (this.section || this.movement.mode === "fly") return;
    const { x, z } = this.movement.observer;
    if (this.place === "most-holy-place") return "ark-of-the-covenant";
    if (this.place === "holy-place") {
      if (x < -28.4) return "inner-veil";
      if (x < -23) return "incense-altar";
      if (x < -16) return z < 0 ? "bread-table" : "lampstand";
      return;
    }
    if (Math.abs(x + 10) < 5 && Math.abs(z) < 5) return "tent-screen";
    if (Math.abs(x - 50) < 12 && Math.abs(z) < 11) return "east-gate";
    if (Math.hypot(x - 23, z) < 9) return "bronze-altar";
    if (Math.hypot(x - 5, z) < 7) return "bronze-basin";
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
      : [...Object.values(this.objects), this.landscape.tents];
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
        o.parent !== this.study.scene
      )
        o = o.parent;
      return o.name as Id;
    }
  }
  walk(x: number, y: number) {
    if (this.section) return;
    this.ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    );
    const p = this.ray.ray.intersectPlane(this.floor, new V());
    if (p) this.movement.walkTo(p);
  }
  positionPins(pins: Record<Id, HTMLElement>) {
    const visible: T.Vector3[] = [];
    const markers = markerRooms[this.movement.room];
    for (const id of ids) {
      const pin = pins[id];
      if (!markers.includes(id)) {
        pin.hidden = true;
        continue;
      }
      const a = anchors[id];
      const p = a.clone();
      if (this.movement.mode !== "fly" && id === "east-gate") {
        p.y = 4.25;
        p.z = 3;
      }
      p.project(this.camera);
      p.x = (p.x + 1) * 0.5 * innerWidth;
      p.y = (1 - p.y) * 0.5 * innerHeight;
      pin.hidden =
        Math.abs(p.z) > 1 ||
        p.x < 22 ||
        p.x > innerWidth - 22 ||
        p.y < 88 ||
        p.y > innerHeight - 95 ||
        visible.some(v => Math.hypot(v.x - p.x, v.y - p.y) < 46) ||
        (this.movement.mode !== "fly" &&
          a.distanceTo(this.camera.position) > 35);
      if (!pin.hidden) {
        visible.push(p);
        pin.style.transform =
          "translate(" + Math.round(p.x) + "px," + Math.round(p.y) + "px)";
      }
    }
  }
  frame(dt: number, bounds?: FrameBounds) {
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
      this.updateOrbit(dt);
      this.orbit.position.setFromSphericalCoords(
        (this.radius * 4.25 * this.distance) / Math.min(1, this.orbit.aspect),
        Math.PI / 2 - this.pitch,
        Math.PI / 2 - this.yaw,
      );
      this.orbit.lookAt(0, 0, 0);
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
    else this.movement.update(dt);
    const activeCamera = this.run ? this.stage!.camera : this.camera;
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
    this.sanctuary(
      this.elapsed,
      this.bright,
      this.run ? activeCamera.position : this.movement.observer,
      activeCamera.position,
      this.movement.access,
      !!this.run,
    );
    if (this.run ? this.run.indoor : this.place !== "courtyard") {
      this.sky.intensity = this.bright ? 1.35 : 0.2 + 0.31 * day;
      this.scene.environmentIntensity = this.bright ? 0.67 : 0.12 + 0.1 * day;
    }
    this.showLoad(this.run ? undefined : this.movement.access);
    this.fire(this.elapsed);
    this.landscape.update(day, this.elapsed);
    this.renderer.render(this.scene, activeCamera);
  }
}
