import * as T from "three/webgpu";
import { Motion } from "../motion.js";
import { floor } from "./plan.js";
import type { Section } from "./places.js";

const V = T.Vector3;
type Cut = { axis: 0 | 1 | 2; at: number; keep: 1 | -1 };
const cuts: Record<Section, Cut> = {
  plan: { axis: 1, at: floor + 4.2, keep: -1 },
  longitudinal: { axis: 2, at: 0.02, keep: -1 },
  transverse: { axis: 0, at: -23.2, keep: -1 },
};

// Drawings of the temple as if sliced open. The scene keeps its own models.
// These are light copies that share their geometry.
export class Drawing {
  readonly scene = new T.Scene();
  readonly camera = new T.OrthographicCamera();
  readonly models: T.Object3D[];
  private readonly motion = new Motion();
  private readonly solids: number[][] = [];
  private caps?: T.Mesh;
  private rulers: [T.Vector3, T.Vector3][] = [];
  private width = 1;
  private height = 1;
  private zoomed = 1;
  constructor(models: T.Object3D[], environment: T.Texture) {
    this.scene.background = new T.Color(0x28241e);
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.75;
    const key = new T.DirectionalLight(0xffeed2, 1.9);
    key.position.set(5, 9, 6);
    this.scene.add(key, new T.HemisphereLight(0xfff1d4, 0xc0a377, 1.5));
    this.models = models.map(model => {
      const copy = model.clone();
      copy.visible = true;
      copy.traverse(o => {
        const list = o.userData.solids as number[] | undefined;
        if (list)
          for (let i = 0; i < list.length; i += 6)
            this.solids.push(list.slice(i, i + 6));
      });
      this.scene.add(copy);
      return copy;
    });
  }
  // Fill whatever the plane cuts, as an architect would.
  private fill({ axis, at }: Cut) {
    const place: number[] = [];
    const [a, b] = [0, 1, 2].filter(i => i !== axis);
    for (const s of this.solids) {
      const span = (i: number) =>
        [
          Math.min(s[2 * i], s[2 * i + 1]),
          Math.max(s[2 * i], s[2 * i + 1]),
        ] as const;
      const [near, far] = span(axis);
      if (near >= at || far <= at) continue;
      const [a0, a1] = span(a),
        [b0, b1] = span(b);
      for (const [p, q] of [
        [a0, b0],
        [a1, b0],
        [a1, b1],
        [a0, b0],
        [a1, b1],
        [a0, b1],
      ]) {
        const v = [0, 0, 0];
        v[axis] = at;
        v[a] = p;
        v[b] = q;
        place.push(...v);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(place, 3));
    this.caps?.geometry.dispose();
    this.caps?.removeFromParent();
    this.caps = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ color: 0x6e4d30, side: T.DoubleSide }),
    );
    this.scene.add(this.caps);
  }
  open(section: Section) {
    const cut = cuts[section];
    this.motion.clear();
    this.zoomed = 1;
    this.fill(cut);
    const c = this.camera;
    c.up.set(0, 1, 0);
    const focus = new V(-23, 15, 0);
    if (section === "plan") {
      c.up.set(0, 0, -1);
      this.width = 114;
      this.height = 58;
      c.position.set(-24, 160, 0);
      focus.set(-24, 0, 0);
    } else if (section === "longitudinal") {
      this.width = 118;
      this.height = 48;
      c.position.set(-23, 18, 160);
      focus.set(-23, 18, 0);
    } else {
      this.width = 62;
      this.height = 48;
      c.position.set(160, 18, 0);
      focus.set(0, 18, 0);
    }
    const from = [c.position.x, c.position.y, c.position.z][cut.axis];
    c.near = Math.abs(from - cut.at) - 0.03;
    c.far = 400;
    const line = (
      x0: number,
      x1: number,
      z: number,
      y = floor + 34.5,
    ): [T.Vector3, T.Vector3] => [new V(x0, y, z), new V(x1, y, z)];
    this.rulers =
      section === "transverse"
        ? [[new V(-23, floor + 36, 10), new V(-23, floor + 36, -10)]]
        : section === "plan"
          ? [line(-60, -40, -29), line(-40, 0, -29), line(5, 15, -29)]
          : [
              line(-60, -40, 0, floor + 37),
              line(-40, 0, 0, floor + 37),
              line(5, 15, 0, floor + 42),
            ];
    c.lookAt(focus);
    this.resize();
    c.updateMatrixWorld();
  }
  positionRulers(container: HTMLElement) {
    this.rulers.forEach(([start, end], i) => {
      const a = start.clone().project(this.camera),
        b = end.clone().project(this.camera);
      const ruler = container.children[i] as HTMLElement;
      ruler.style.left = (a.x + 1) * 50 + "%";
      ruler.style.top = (1 - a.y) * 50 + "%";
      ruler.style.width = (b.x - a.x) * 50 + "%";
    });
  }
  resize() {
    const c = this.camera;
    const frame = Math.max(
      this.width / innerWidth,
      this.height / Math.max(150, innerHeight - 210),
    );
    c.left = (-innerWidth * frame) / 2;
    c.right = -c.left;
    c.top = (innerHeight * frame) / 2;
    c.bottom = -c.top;
    c.zoom = this.zoomed;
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
      this.zoomed = T.MathUtils.clamp(
        this.zoomed * Math.exp(-zoom * 0.0015),
        0.7,
        6,
      );
      this.resize();
    }
    const scale = (this.camera.right * 2) / (innerWidth * this.zoomed);
    this.camera.translateX(-dx * scale);
    this.camera.translateY(dy * scale);
    this.camera.updateMatrixWorld();
  }
}
