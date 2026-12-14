import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three/webgpu";
import { Movement } from "./.emit/movement.js";
const camera = new PerspectiveCamera(45, 1.6, 0.06, 1400);
const movement = new Movement(new Scene(), camera);
const project = () => new Vector3(0, 0, 0).project(camera);
const start = project();
movement.look(-80, 0);
movement.update(1 / 60);
const frame = project();
for (let i = 0; i < 60; i++) movement.update(1 / 60);
const end = project();
console.log("Left drag, projected X", start.x, frame.x, end.x);
assert(end.x < start.x, "The scene should follow a left drag");
assert.equal(frame.x, end.x, "No camera drift after the last drag sample");
movement.reset();
movement.walkTo(new Vector3(15, 0, 10));
assert.equal(
  movement.mode,
  "fly",
  "An aerial ground click should keep the current camera",
);
const aerialPosition = camera.position.clone();
for (let i = 0; i < 60; i++) movement.update(1 / 60);
assert(camera.position.equals(aerialPosition));
movement.switch("first");
assert(camera.position.x < 60, "Aerial ground click moves the visitor");
movement.reset();
const initial = project();
movement.look(80, -60);
for (let i = 0; i < 30; i++) movement.update(1 / 30);
assert(
  project().x > initial.x && project().y > initial.y,
  "Dragging up and right moves the scene up and right",
);
const result = project();
movement.reset();
for (let i = 0; i < 8; i++) movement.look(10, -7.5);
for (let i = 0; i < 120; i++) movement.update(1 / 120);
assert(
  project().distanceTo(result) < 0.0001,
  "Drag distance does not depend on refresh rate or event batching",
);
movement.reset();
movement.zoom(-120);
movement.update(1 / 60);
const zoomed = camera.position.clone();
movement.update(1 / 60);
assert(
  zoomed.distanceTo(camera.position) > 0,
  "Scroll input is spread over frames",
);
console.log("Aerial drag, click and wheel checks passed");

movement.visit("holy-place");
const initialHeading = camera.rotation.clone();
const entrance = camera.position.clone();
movement.walkTo(new Vector3(-12, 0, -2));
for (let i = 0; i < 60; i++) movement.update(1 / 60);
assert(camera.position.z < -1.9);
assert(
  camera.rotation.equals(initialHeading),
  "A ground click should not pull the view sideways",
);
movement.visit("holy-place");
movement.translate(0, 100);
movement.update(1 / 60);
assert(camera.position.x < entrance.x - 1);
assert(camera.rotation.equals(initialHeading));
const stopped = camera.position.clone();
movement.update(1 / 60);
assert(camera.position.equals(stopped), "Drag should end without coasting");
movement.translate(0, -100);
movement.update(1 / 60);
assert(camera.position.distanceTo(entrance) < 0.001);
movement.translate(0, 1200);
movement.update(1 / 60);
assert(
  camera.position.x >= -25.65 && camera.position.x < -25,
  "Pointer travel respects altar collision",
);
movement.reset();
const yaw = camera.rotation.clone();
const origin = camera.position.clone();
movement.translate(75, 85);
movement.update(1 / 60);
assert(camera.rotation.equals(yaw));
assert.equal(camera.position.y, origin.y);
assert(camera.position.distanceTo(origin) > 1);

movement.visit("holy-place");
movement.switch("third");
const previous = camera.position.clone();
let biggest = 0;
for (let frame = 0; frame < 120; frame++) {
  movement.translate(0, 2);
  movement.update(1 / 60);
  biggest = Math.max(biggest, previous.distanceTo(camera.position));
  previous.copy(camera.position);
}
assert(
  biggest < 0.2,
  "Third-person camera jumped " + biggest + " cubits as the screen cleared",
);

// Scrolling out indoors should reveal more floor without moving the visitor.
function scroll(delta) {
  movement.zoom(delta);
  for (let i = 0; i < 45; i++) movement.update(1 / 60);
}
for (const room of ["holy-place", "most-holy-place"]) {
  for (const mode of ["first", "third"]) {
    movement.visit(room);
    movement.switch(mode);
    const feet = movement.observer.clone();
    const eye = camera.position.clone();
    const pitch = camera.rotation.x;
    const lens = camera.fov;
    scroll(120);
    assert(
      camera.position.y > eye.y + 0.3,
      room + " scroll-out should lift the " + mode + " camera",
    );
    assert(camera.fov > lens);
    assert(camera.rotation.x < pitch);
    assert(camera.position.x > eye.x || mode === "third");
    assert(movement.observer.equals(feet));
    scroll(-120);
    assert(camera.position.distanceTo(eye) < 1e-5);
    assert(Math.abs(camera.rotation.x - pitch) < 1e-5);
    assert(Math.abs(camera.fov - lens) < 1e-5);
    for (let i = 0; i < 6; i++) scroll(120);
    assert(camera.position.y < 9.35);
    assert(
      room === "holy-place"
        ? camera.position.x < -10.85
        : camera.position.x < -30.78,
    );
    assert(Math.abs(camera.position.z) < 4.08);
  }
}
