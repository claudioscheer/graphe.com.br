import * as T from "three/webgpu";
import type { Access, Family } from "./access.js";
import { loadPosition } from "./access.js";

// A sample of each family's assignment in Numbers 4. The handoff point,
// bundling and arrangement on the ground are illustrative.
export function loads(scene: T.Scene) {
  const groups: Record<Family, T.Group> = {
    kohath: new T.Group(),
    gershon: new T.Group(),
    merari: new T.Group(),
  };
  const wood = new T.MeshStandardMaterial({ color: 0x865139 });
  const gold = new T.MeshStandardMaterial({
    color: 0xe5ac43,
    metalness: 0.65,
    roughness: 0.4,
  });
  const cord = new T.MeshStandardMaterial({ color: 0xc99e64 });
  const linen = new T.MeshStandardMaterial({ color: 0xd9d0b6 });
  const blue = new T.MeshStandardMaterial({
    color: 0x293e85,
    side: T.DoubleSide,
  });
  const hides = new T.MeshStandardMaterial({ color: 0x624536 });
  function part(
    group: T.Group,
    mat: T.Material,
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(g, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  const { kohath, gershon, merari } = groups;
  for (const side of [-1, 1]) {
    part(
      kohath,
      gold,
      new T.CylinderGeometry(0.052, 0.052, 5, 16).rotateX(Math.PI / 2),
      side * 0.88,
      0.43,
      0,
    );
    for (const z of [-1, 1])
      part(
        kohath,
        gold,
        new T.TorusGeometry(0.09, 0.024, 8, 24),
        side * 0.88,
        0.43,
        z,
      );
  }
  part(kohath, hides, new T.BoxGeometry(1.66, 1.72, 2.66), 0, 0.86, 0);
  const cover = new T.BoxGeometry(1.74, 2.64, 2.78, 36, 28, 55);
  const pos = cover.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const t = (1.32 - y) / 2.64;
    const folds =
      0.048 * Math.sin(z * 14 + 3 * t) + 0.018 * Math.sin(22 * z - 4 * t);
    pos.setXYZ(
      i,
      x * (1 + 0.14 * t + folds),
      y +
        1.52 +
        0.16 * (1 - t) * Math.cos(z * 3) +
        0.06 * Math.sin(4 * x + 6 * z),
      z * (1 + 0.07 * t + 0.023 * Math.cos(14 * x + 2 * t)),
    );
  }
  cover.computeVertexNormals();
  part(kohath, blue, cover, 0, 0, 0);
  for (let i = 0; i < 3; i++) {
    const x = [-0.44, 0.44, 0][i],
      y = i === 2 ? 1.22 : 0.43;
    part(
      gershon,
      [linen, hides, blue][i],
      new T.CylinderGeometry(0.41, 0.41, 4.5, 48).rotateX(Math.PI / 2),
      x,
      y,
      0,
    );
    for (const sign of [-1, 1]) {
      for (let n = 0; n < 4; n++)
        part(
          gershon,
          cord,
          new T.TorusGeometry(0.412, 0.017, 6, 36),
          x,
          y,
          sign * (1.39 + 0.028 * n),
        );
      for (let n = 1; n <= 6; n++)
        part(
          gershon,
          cord,
          new T.TorusGeometry(0.06 * n, 0.007, 5, 36),
          x,
          y,
          sign * 2.25,
        );
    }
  }
  for (let i = 0; i < 3; i++) {
    part(merari, gold, new T.BoxGeometry(1.5, 0.21, 10), 0, 0.12 + i * 0.25, 0);
    for (const side of [-1, 1])
      part(
        merari,
        wood,
        new T.BoxGeometry(1.43, 0.045, 0.28),
        0,
        0.24 + i * 0.25,
        side * 3.5,
      );
  }
  for (let i = -3; i <= 3; i++)
    part(
      merari,
      gold,
      new T.CylinderGeometry(0.09, 0.09, 8, 16).rotateX(Math.PI / 2),
      i * 0.19,
      0.84,
      0,
    );
  for (const group of Object.values(groups)) {
    group.position.copy(loadPosition);
    group.visible = false;
    scene.add(group);
  }
  return (a?: Access) => {
    for (const group of Object.values(groups)) group.visible = false;
    if (a?.hasLoad) groups[a.choice.family].visible = true;
  };
}
