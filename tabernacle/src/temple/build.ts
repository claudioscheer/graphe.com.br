import * as T from "three/webgpu";
import { Model } from "../structures.js";

export type Point = [number, number, number];
export type Span = [from: number, to: number];
type Finish = T.MeshStandardMaterial;
export type Side = "north" | "south" | "east" | "west" | "up" | "down";

// Lay the surface of a wall over any shape, from the side that each part
// faces, so that courses and carvings run through from piece to piece.
export function project(g: T.BufferGeometry, m: Finish, base = 0) {
  const [w, h] = (m.userData.tile as [number, number] | undefined) ?? [6, 6];
  const { position: p, normal: n } = g.attributes;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)),
      ny = Math.abs(n.getY(i)),
      nz = Math.abs(n.getZ(i));
    const flat = ny > nx && ny > nz;
    uv[2 * i] = (nx > nz && !flat ? p.getZ(i) : p.getX(i)) / w;
    uv[2 * i + 1] = (flat ? p.getZ(i) : p.getY(i) - base) / h;
  }
  g.setAttribute("uv", new T.BufferAttribute(uv, 2));
  return g;
}

export class Build extends Model {
  // Height at which a surface starts to repeat.
  base = 0;
  // Solid parts, kept so that a section can fill what it cuts.
  private readonly solids: number[] = [];
  block(m: Finish, [x0, x1]: Span, [y0, y1]: Span, [z0, z1]: Span) {
    const w = Math.abs(x1 - x0),
      h = Math.abs(y1 - y0),
      d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return;
    if (!m.metalness)
      this.solids.push(
        ...[x0, x1, y0, y1, z0, z1].map(n => Math.round(n * 100) / 100),
      );
    const g = new T.BoxGeometry(w, h, d);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.add(m, project(g, m, this.base), [0, 0, 0]);
  }
  // A flat panel that shows its whole pattern once, from two of its corners.
  // It faces the way it is moved from the origin of the third argument.
  panel(m: Finish, a: Point, b: Point, out: Point) {
    const g = new T.BufferGeometry();
    const flat = [
      [a[0], a[1], a[2]],
      [b[0], a[1], b[2]],
      [b[0], b[1], b[2]],
      [a[0], b[1], a[2]],
    ];
    // Wind the corners so that the face looks outward.
    const cross = (b[2] - a[2]) * -out[0] + (b[0] - a[0]) * out[2];
    const order = cross > 0 ? flat : [flat[1], flat[0], flat[3], flat[2]];
    g.setAttribute("position", new T.Float32BufferAttribute(order.flat(), 3));
    g.setAttribute(
      "normal",
      new T.Float32BufferAttribute([...out, ...out, ...out, ...out], 3),
    );
    g.setAttribute(
      "uv",
      new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.add(m, g, [0, 0, 0]);
  }
  shape(m: Finish, g: T.BufferGeometry, at: Point = [0, 0, 0]) {
    g.translate(...at);
    this.add(m, project(g, m, this.base), [0, 0, 0]);
  }
  turned(m: Finish, profile: [number, number][], at: Point, sides = 48) {
    const g = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      sides,
    );
    this.shape(m, g, at);
  }
  ring(m: Finish, radius: number, tube: number, at: Point, sides = 64) {
    this.shape(
      m,
      new T.TorusGeometry(radius, tube, 8, sides).rotateX(Math.PI / 2),
      at,
    );
  }
  // A frame around an opening: two posts and a lintel, set back in steps.
  // `at` maps distances across, up and into the wall to a place.
  frame(
    m: Finish,
    at: (across: number, up: number, deep: number) => Point,
    half: number,
    [bottom, top]: Span,
    [near, far]: Span,
    thick: number,
    sill = false,
  ) {
    const put = (a: Span, b: Span) => {
      const p = at(a[0], b[0], near),
        q = at(a[1], b[1], far);
      this.block(m, [p[0], q[0]], [p[1], q[1]], [p[2], q[2]]);
    };
    put([-half - thick, -half], [bottom, top + thick]);
    put([half, half + thick], [bottom, top + thick]);
    put([-half, half], [top, top + thick]);
    if (sill) put([-half - thick, half + thick], [bottom - thick, bottom]);
  }
  done(section?: string) {
    const group = this.finish(0);
    if (section) group.userData = { section, solids: this.solids };
    return group;
  }
}
