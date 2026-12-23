import * as T from "three/webgpu";
import assert from "node:assert/strict";
import { Explorer } from "./.emit/explore.js";
import { roomAt } from "./.emit/rooms.js";

const W = 1440,
  H = 900;
const make = () => new Explorer(new T.PerspectiveCamera(44, W / H, 0.06, 1400));
const settle = e => {
  for (let i = 0; i < 900 && (e.moving || !i); i++) e.update(1 / 30);
  assert(!e.moving, "The camera comes to rest");
};
const at = e => roomAt(e.camera.position);

// Every pair of rooms is joined through the openings in the curtains.
const names = ["courtyard", "holy-place", "most-holy-place"];
for (const from of names)
  for (const to of names) {
    if (from === to) continue;
    const e = make();
    if (from !== "courtyard") e.visit(from);
    settle(e);
    e.visit(to);
    let last = e.camera.position.clone(),
      turn = e.camera.quaternion.clone(),
      inside = at(e),
      seconds = 0;
    const passed = [inside];
    while (e.moving && seconds < 20) {
      e.update(1 / 30);
      seconds += 1 / 30;
      const p = e.camera.position;
      assert(p.distanceTo(last) < 2, `${from} to ${to}: no jump`);
      assert(
        e.camera.quaternion.angleTo(turn) < 0.14,
        `${from} to ${to}: no sudden turn`,
      );
      // The lens never crosses a wall, the roof or a post.
      const now = at(e);
      if (now !== inside) {
        const veil =
          [now, inside].includes("most-holy-place") &&
          [now, inside].includes("holy-place");
        const screen =
          [now, inside].includes("courtyard") &&
          [now, inside].includes("holy-place");
        assert(veil || screen, `${from} to ${to}: ${inside} opens into ${now}`);
        assert(
          Math.abs(p.z - (veil ? 0.35 : 1.25)) < 0.5 && p.y < 4.5,
          `${from} to ${to}: passes at z ${p.z.toFixed(2)}`,
        );
        inside = now;
        passed.push(now);
      }
      last = p.clone();
      turn = e.camera.quaternion.clone();
    }
    assert.equal(at(e), to);
    assert.equal(
      passed.length,
      new Set(passed).size,
      "Each room is crossed once",
    );
    assert(seconds < 12, `${from} to ${to} took ${seconds.toFixed(1)} s`);
  }

// Inside, no gesture leaves the room or enters the furniture.
for (const room of names.slice(1)) {
  const e = make();
  e.visit(room);
  settle(e);
  for (let i = 0; i < 400; i++) {
    e.look(((i * 37) % 90) - 45, ((i * 17) % 30) - 15);
    e.zoom(i % 7 ? -160 : 200, (i * 131) % W, H / 2, W, H);
    e.update(1 / 30);
    assert.equal(at(e), room);
    const { x, z } = e.camera.position;
    assert(Math.hypot(x + 35, z) > 1.9 && Math.hypot(x + 27, z) > 0.9);
  }
}

// Outside, dragging holds the ground and the wheel aims at the pointer.
const e = make();
settle(e);
const ground = (x, y) => {
  const ray = new T.Raycaster();
  ray.setFromCamera(new T.Vector2((2 * x) / W - 1, 1 - (2 * y) / H), e.camera);
  return ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), 0),
    new T.Vector3(),
  );
};
e.zoom(-500);
settle(e);
const grabbed = ground(700, 500);
for (let i = 1; i <= 12; i++) e.pan(700 + i * 10, 500 + i * 5, 10, 5, W, H);
settle(e);
assert(
  ground(820, 560).distanceTo(grabbed) < 3,
  "The ground follows the pointer",
);
const bearing = e.bearing;
e.look(200, 0);
settle(e);
assert.notEqual(e.bearing, bearing);
const distance = e.orbit.distance;
e.zoom(-200, 1000, 300, W, H);
settle(e);
assert(e.orbit.distance < distance);
for (let i = 0; i < 300; i++) {
  e.look(23, i % 2 ? 60 : -58);
  e.zoom(i % 3 ? -200 : 90, (i * 211) % W, (i * 97) % H, W, H);
  e.pan(400, 400, ((i * 31) % 80) - 40, ((i * 13) % 60) - 30, W, H);
  e.update(1 / 30);
  assert(e.camera.position.y > 1.1);
  assert.equal(at(e), "courtyard", "The tent is entered only on purpose");
}
e.visit("courtyard");
settle(e);
assert(e.orbit.distance > 100);
console.log("Camera flights, room limits, dragging and zoom passed");
