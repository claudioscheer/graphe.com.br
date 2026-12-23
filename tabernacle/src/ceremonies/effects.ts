import * as T from "three/webgpu";

const V = T.Vector3;
// Falling drops, thin streams, thrown flour and a lead rope. Each is drawn
// from the lesson clock. Clear them at the start of every frame.
export class Effects {
  readonly group = new T.Group();
  private readonly item = new T.Object3D();
  private readonly beads: T.InstancedMesh<
    T.SphereGeometry,
    T.MeshStandardMaterial
  >;
  private readonly flow: T.Mesh<T.TubeGeometry, T.MeshStandardMaterial>;
  private readonly cord: T.Mesh<T.TubeGeometry, T.MeshStandardMaterial>;
  private readonly tint = new T.Color();
  readonly puddle: T.Mesh<T.CircleGeometry, T.MeshStandardMaterial>;
  constructor() {
    this.beads = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshStandardMaterial({ roughness: 0.16 }),
      260,
    );
    for (let i = 0; i < 260; i++) this.beads.setColorAt(i, this.tint);
    this.beads.frustumCulled = false;
    const line = new T.LineCurve3(new V(), new V(0, -1, 0));
    this.flow = new T.Mesh(
      new T.TubeGeometry(line, 18, 0.02, 7),
      new T.MeshStandardMaterial({
        roughness: 0.08,
        transparent: true,
        opacity: 0.86,
      }),
    );
    this.cord = new T.Mesh(
      new T.TubeGeometry(line, 18, 0.02, 6),
      new T.MeshStandardMaterial({ color: 0x8b6a42, roughness: 1 }),
    );
    this.flow.frustumCulled = this.cord.frustumCulled = false;
    this.cord.castShadow = true;
    this.puddle = new T.Mesh(
      new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({
        color: 0x6d4c2c,
        transparent: true,
        opacity: 0.55,
        roughness: 0.35,
        depthWrite: false,
      }),
    );
    this.group.add(this.beads, this.flow, this.cord, this.puddle);
  }
  clear() {
    this.beads.count = 0;
    this.flow.visible = this.cord.visible = this.puddle.visible = false;
  }
  finish() {
    this.beads.visible = this.beads.count > 0;
    this.beads.instanceMatrix.needsUpdate = true;
    if (this.beads.instanceColor) this.beads.instanceColor.needsUpdate = true;
  }
  bead(p: T.Vector3, size: number, color: number, stretch = 1) {
    if (this.beads.count >= 260 || size <= 0) return;
    this.item.position.copy(p);
    this.item.scale.set(size, size * stretch, size);
    this.item.updateMatrix();
    this.beads.setColorAt(this.beads.count, this.tint.setHex(color));
    this.beads.setMatrixAt(this.beads.count++, this.item.matrix);
  }
  // A bowed tube, reusing its vertices.
  private bend(
    mesh: T.Mesh<T.TubeGeometry>,
    curve: T.Curve<T.Vector3>,
    radius: (u: number) => number,
    sides: number,
  ) {
    const p = mesh.geometry.attributes.position,
      n = mesh.geometry.attributes.normal;
    const at = new V(),
      along = new V(),
      a = new V(),
      b = new V(),
      out = new V();
    let i = 0;
    for (let k = 0; k <= 18; k++) {
      curve.getPoint(k / 18, at);
      curve.getTangent(k / 18, along);
      a.set(0.31, 0.17, 0.93).cross(along).normalize();
      b.crossVectors(along, a);
      for (let j = 0; j <= sides; j++, i++) {
        const t = (j / sides) * Math.PI * 2;
        out.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t));
        n.setXYZ(i, out.x, out.y, out.z);
        out.multiplyScalar(radius(k / 18)).add(at);
        p.setXYZ(i, out.x, out.y, out.z);
      }
    }
    p.needsUpdate = n.needsUpdate = true;
    mesh.visible = true;
  }
  stream(
    from: T.Vector3,
    to: T.Vector3,
    forward: T.Vector3,
    color: number,
    amount: number,
    time: number,
  ) {
    if (amount <= 0.02) return;
    const middle = from.clone().add(forward);
    const curve = new T.QuadraticBezierCurve3(from, middle, to);
    this.flow.material.color.setHex(color);
    this.bend(
      this.flow,
      curve,
      u =>
        amount *
        (0.021 - 0.008 * u) *
        (1 + 0.16 * Math.sin(u * 24 - time * 22)),
      7,
    );
    const p = new V();
    for (let i = 0; i < 14; i++) {
      const u = (time * 2.3 + i / 14) % 1,
        a = i * 2.4;
      p.copy(to);
      p.x += Math.cos(a) * 0.17 * u;
      p.z += Math.sin(a) * 0.17 * u;
      p.y += 0.3 * u * (1 - u);
      this.bead(p, 0.0105 * amount * (1 - u), color);
    }
  }
  rope(from: T.Vector3, to: T.Vector3, slack: number) {
    const middle = from.clone().lerp(to, 0.5);
    middle.y -= slack;
    this.bend(
      this.cord,
      new T.QuadraticBezierCurve3(from, middle, to),
      () => 0.016,
      6,
    );
  }
  // Drops thrown along an arc between two times.
  toss(
    from: T.Vector3,
    to: T.Vector3,
    t: number,
    start: number,
    color: number,
    count = 9,
    spread = 0.12,
    size = 0.022,
  ) {
    const p = new V();
    for (let i = 0; i < count; i++) {
      const u = (t - start - i * 0.016) / 0.42;
      if (u <= 0 || u >= 1) continue;
      const s = (k: number) => Math.sin(i * k + start * 7) * spread;
      p.lerpVectors(from, to, u);
      p.x += s(3.1) * u;
      p.y += s(5.7) * u * 0.7 + 1.5 * u * (1 - u) * 0.55;
      p.z += s(9.3) * u;
      this.bead(p, size * (1 - 0.05 * i), color, 1.35);
    }
  }
}
