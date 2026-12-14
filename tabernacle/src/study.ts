import * as T from "three/webgpu";
import { ids, type Id } from "./text.js";
import { studyPlace, type Section } from "./rooms.js";
import { Motion } from "./motion.js";

// Render sections with copies of the scene nodes, sharing geometry and materials.
// Hiding the roof here never alters collisions or the visitor's actual location.
export class Study {
  readonly scene = new T.Scene();
  readonly camera = new T.OrthographicCamera();
  readonly models: T.Group[] = [];
  private motion = new Motion();
  private coverings: T.Group;
  private rulers: { start: T.Vector3; end: T.Vector3 }[] = [];
  readonly hiddenLayers = new Set<number>();
  toggleLayer(layer: number) {
    if (this.hiddenLayers.has(layer)) this.hiddenLayers.delete(layer);
    else this.hiddenLayers.add(layer);
    for (const part of this.coverings.children) {
      if (part.userData.layer === layer)
        part.visible =
          part.userData.section !== "south" && !this.hiddenLayers.has(layer);
    }
  }
  positionRulers(container: HTMLElement) {
    this.rulers.forEach(({ start, end }, index) => {
      const a = start.clone().project(this.camera),
        b = end.clone().project(this.camera);
      const ruler = container.children[index] as HTMLElement;
      ruler.style.left = (a.x + 1) * 50 + "%";
      ruler.style.top = (1 - a.y) * 50 + "%";
      ruler.style.width = (b.x - a.x) * 50 + "%";
    });
  }
  private width = 0;
  private height = 0;
  private zoomFactor = 1;
  private focus = new T.Vector3();
  constructor(objects: Record<Id, T.Group>, environment: T.Texture) {
    this.scene.background = new T.Color(0x28241e);
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.48;
    const key = new T.DirectionalLight(0xffeed2, 2);
    key.position.set(4, 8, 5);
    this.scene.add(key, new T.HemisphereLight(0xfff1d4, 0xc0a377, 1.6));
    for (const id of ids.filter(studyPlace)) {
      const group = objects[id].clone();
      group.visible = true;
      for (const part of group.children)
        if (part.userData.section) part.visible = true;
      this.scene.add(group);
      this.models.push(group);
    }
    this.coverings = this.models.find(item => item.name === "coverings")!;
    const floor = new T.Mesh(
      new T.BoxGeometry(30.6, 0.18, 10.6),
      new T.MeshStandardMaterial({ color: 0xb18d61 }),
    );
    floor.position.set(-25, -0.1, 0);
    this.scene.add(floor);
  }
  open(section: Section) {
    this.motion.clear();
    this.zoomFactor = 1;
    this.hiddenLayers.clear();
    this.rulers = [];
    const c = this.camera;
    c.up.set(0, 1, 0);
    c.near = 0.1;
    c.far = 140;
    this.width = 36;
    this.height = 16;
    this.focus.set(-25, 5, 0);
    const point = (x: number) => new T.Vector3(x, 12, -6.85);
    if (section === "plan" || section === "longitudinal") {
      this.rulers = [
        { start: point(-40), end: point(-30) },
        { start: point(-30), end: point(-10) },
      ];
    }
    if (section === "plan") {
      c.position.set(-25, 55, 0);
      c.up.set(0, 0, -1);
    } else if (section === "longitudinal") {
      c.position.set(-25, 5, 55);
      // Offset the planes slightly toward the viewer to retain the poles
      // and golden fittings in elevation, instead of slicing them open.
      c.near = 53.6;
    } else if (section === "transverse") {
      c.position.set(35, 5, 0);
      c.near = 53;
      this.width = 17;
      this.rulers = [
        { start: new T.Vector3(-20, 12, 5), end: new T.Vector3(-20, 12, -5) },
      ];
    } else {
      c.position.set(4, 32, 56);
      this.focus.y = 13;
      this.width = 39;
      this.height = 35;
    }
    for (const group of this.models)
      for (const part of group.children) {
        const { section: face, layer } = part.userData;
        part.visible = true;
        if (face === "roof") {
          part.visible = section !== "plan";
          part.position.y = section === "layers" ? 4 + 4.25 * layer : 0;
        }
        if (face === "south") part.visible = section !== "layers";
      }
    this.scene.updateMatrixWorld();
    c.lookAt(this.focus);
    c.updateMatrixWorld();
    this.resize();
  }
  resize() {
    const c = this.camera;
    const frame = Math.max(
      this.width / innerWidth,
      this.height / Math.max(150, innerHeight - 236),
    );
    c.left = (-innerWidth * frame) / 2;
    c.right = -c.left;
    c.top = (innerHeight * frame) / 2;
    c.bottom = -c.top;
    c.zoom = this.zoomFactor;
    c.updateProjectionMatrix();
  }
  zoom(delta: number) {
    this.motion.zoom(delta);
  }
  drag(dx: number, dy: number) {
    this.motion.drag(dx, dy);
  }
  frame(dt: number) {
    const { dx, dy, zoom } = this.motion.step(dt);
    if (zoom) {
      this.zoomFactor = T.MathUtils.clamp(
        this.zoomFactor * Math.exp(-zoom * 0.0015),
        0.7,
        4,
      );
      this.resize();
    }
    const scale = (this.camera.right * 2) / (innerWidth * this.zoomFactor);
    this.camera.translateX(-dx * scale);
    this.camera.translateY(dy * scale);
    this.camera.updateMatrixWorld();
  }
}
