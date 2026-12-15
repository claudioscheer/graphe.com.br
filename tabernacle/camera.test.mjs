import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three/webgpu";
import { Movement } from "./.emit/movement.js";
import { FrameClock, Quality } from "./.emit/quality.js";
import { curtainOpening } from "./.emit/sanctuary-light.js";

assert.equal(curtainOpening(3, 0), 0);
assert.equal(curtainOpening(0, 3), 0);
assert.equal(curtainOpening(0.85, 0.43), 1);
assert.equal(curtainOpening(-0.85, -0.91), 1);
assert(curtainOpening(1.8, 0) > 0 && curtainOpening(1.8, 0) < 1);

const camera = new PerspectiveCamera(45, 1.6, 0.06, 1400);
const m = new Movement(new Scene(), camera);
function advance(seconds) {
  for (let i = 0; i < seconds * 30; i++) m.update(1 / 30);
}
const screen = v => v.clone().project(camera);
const feet = m.feet.clone();
for (const place of ["courtyard", "holy-place", "most-holy-place"]) {
  m.visit(place);
  advance(1);
  assert.equal(m.room, place);
  assert.equal(m.cutaway, place !== "courtyard");
  const focus = m.observer.clone();
  m.pan(720, 540, -80, 40, 1600, 1000);
  advance(0.1);
  const p = screen(focus);
  assert(
    Math.abs(p.x + 0.1) < 1e-5 && Math.abs(p.y + 0.08) < 1e-5,
    "Drag follows the pointer in " + place,
  );
  advance(1);
  assert(screen(focus).distanceTo(p) < 1e-6);
  const start = camera.position.distanceTo(m.observer);
  m.zoom(-150, 720, 540, 1600, 1000);
  advance(1);
  assert(camera.position.distanceTo(m.observer) < start);
  assert(
    Math.hypot(screen(focus).x - p.x, screen(focus).y - p.y) < 0.001,
    "Cursor stays anchored during zoom",
  );
  const before = m.observer.clone();
  // Start away from the rear stop when testing reversible movement.
  m.keys.add("KeyS");
  advance(0.5);
  m.keys.clear();
  assert(m.observer.distanceTo(before) > 2);
  m.keys.add("KeyW");
  advance(0.5);
  m.keys.clear();
  assert(m.observer.distanceTo(before) < 1e-5);
  const bearing = camera.rotation.y;
  m.look(100, 12);
  advance(0.1);
  assert.notEqual(camera.rotation.y, bearing);
  assert(m.feet.equals(feet));
}
// Reproduce advancing diagonally through the veil, then scrolling into
// the back corner. Test both orders, since a pointer zoom moves the focus.
for (const zoomFirst of [false, true]) {
  m.visit("holy-place");
  advance(1);
  if (zoomFirst) {
    m.keys.add("KeyE");
    advance(1);
    m.keys.clear();
    assert(camera.position.distanceTo(m.observer) < 8);
  }
  m.keys.add("KeyW");
  for (let i = 0; i < 150; i++) {
    m.update(1 / 30);
    assert(m.cutaway);
    if (Math.abs(camera.position.x + 30) < 2) assert(!m.showCurtain(-30));
  }
  m.keys.clear();
  assert.equal(m.room, "most-holy-place");
  for (let i = 0; i < 6; i++) m.zoom(-200, 800, 500, 1600, 1000);
  advance(1);
  const ark = screen(new Vector3(-35, 2.5, 0));
  assert(Math.abs(ark.x) < 1 && Math.abs(ark.y) < 1, "Keep the Ark in view");
  const stop = m.observer.clone();
  m.zoom(-200, 1100, 250, 1600, 1000);
  advance(1);
  assert(m.observer.distanceTo(stop) < 1e-6, "No drift at maximum zoom");
  m.look(0, -500);
  advance(0.2);
  assert(camera.position.y >= 5.49);
  m.pan(800, 900, 0, 800, 1600, 1000);
  advance(0.2);
  assert.equal(m.room, "most-holy-place");
  m.keys.add("KeyQ");
  advance(2);
  m.keys.clear();
  assert(!m.cutaway && m.far, "Zooming out releases the room limits");
  assert(m.feet.equals(feet));
}
// A close view can look out of the tent while the lens is still underneath it.
m.visit("most-holy-place");
advance(1);
m.look(Math.PI / 0.004, 0);
m.observer.set(-6, 1.5, 0);
m.update(0);
assert(!m.framingTent && m.cutaway);
console.log(
  "Rear stop, veil clearance, zoom limits and exterior return passed",
);
m.visit("courtyard");
advance(1);
m.walkTo(new Vector3(-14, 0, 0));
m.pan(450, 390, 40, 70, 980, 620);
m.look(10, 8);
m.keys.add("KeyW");
advance(0.5);
m.keys.clear();
assert(m.walking && m.feet.x < 57);
advance(13);
assert(
  m.feet.distanceTo(new Vector3(-14, 0, 0)) < 0.01,
  "Walk via court gate, altar, basin and entrance",
);
m.walkTo(new Vector3(-30, 0, 3));
advance(6);
assert(m.feet.x < -31, "Snap to veil opening");
m.walkTo(new Vector3(-6, 0, 0));
advance(8);
assert(m.feet.distanceTo(new Vector3(-6, 0, 0)) < 0.01);
console.log("Single camera, pointer anchoring and independent routes passed");
for (const hz of [60, 90, 120, 144]) {
  for (const rate of [15, 30]) {
    const clock = new FrameClock();
    let rendered = 0;
    for (let i = 0; i < hz * 5; i++)
      if (clock.next((1000 * i) / hz, rate) !== undefined) rendered++;
    assert(Math.abs(rendered - rate * 5) <= 1);
    assert.equal(clock.next(9000, 0), undefined);
    assert.equal(clock.next(9100, 30), 0);
  }
}
const quality = new Quality();
const balanced = quality.current;
for (let i = 0; i < 45; i++) quality.sample(51);
assert(quality.current.scale < balanced.scale);
for (let i = 0; i < 270; i++) quality.sample(33);
assert.equal(quality.current, balanced);
quality.select("high");
for (let i = 0; i < 100; i++) quality.sample(50);
assert(quality.current.scale > balanced.scale);
console.log("Frame budgets, automatic scaling and manual override passed");
