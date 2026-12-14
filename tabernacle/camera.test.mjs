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
assert(
  frame.x > end.x && frame.x < start.x,
  "The first frame should apply only part of the drag",
);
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
