import * as T from "three/webgpu";
import assert from "node:assert/strict";
import { altarX, ramp, rampHeight, woodTop } from "./.emit/altar.js";
import { Stage } from "./.emit/ceremonies/stage.js";
import { Run } from "./.emit/ceremonies/run.js";
import { lessons } from "./.emit/ceremonies/lessons.js";

// Exercise real meshes and camera matrices without starting a GPU renderer.
// The incense sprite is the only part that needs a canvas.
const previous = new Map(
  ["matchMedia", "document", "innerWidth", "innerHeight"].map(k => [
    k,
    globalThis[k],
  ]),
);
try {
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({
        createRadialGradient: () => ({ addColorStop() {} }),
        fillRect() {},
      }),
    }),
  };
  const bread = new T.Group();
  const stage = new Stage(new T.Scene(), { "bread-of-the-presence": bread });
  // Width, height and the measured edges of the controls above/below the shot.
  for (const [width, height, top, bottom] of [
    [390, 844, 110, 587],
    [1440, 900, 76, 672],
    [980, 620, 140, 392],
    [667, 375, 50, 233],
    [320, 568, 110, 280],
  ]) {
    globalThis.innerWidth = width;
    globalThis.innerHeight = height;
    for (const lesson of lessons) {
      for (const [n, s] of lesson.steps.entries()) {
        const run = new Run(lesson, s.actor, n);
        const name = lesson.id + "/" + s.id + " at " + width + "x" + height;
        const pose = () => {
          stage.frame(run, 0.016, { top, bottom });
          const point = stage.actor.body
            .localToWorld(new T.Vector3(0, 2, 0))
            .project(stage.camera);
          assert(
            Math.abs(point.x) < 1 &&
              Math.abs(point.y) < 1 &&
              Math.abs(point.z) < 1,
            name,
          );
          assert.equal(stage.marker.visible, run.waiting, name);
        };
        pose();
        const mark = stage.marker
          .getWorldPosition(new T.Vector3())
          .project(stage.camera);
        const y = ((1 - mark.y) * height) / 2;
        assert(
          Math.abs(mark.x) < 1 && y > top && y < bottom,
          name +
            " marker at " +
            y +
            " needs to be between " +
            top +
            " and " +
            bottom,
        );
        run.act();
        run.tick(2);
        pose();
        run.act();
        run.tick(3);
        pose();
        stage.look(100);
        stage.dolly(-220);
        pose();
        stage.stop();
        assert(bread.visible && !stage.root.visible, name);
      }
    }
  }
  console.log(
    "Ceremony markers, approach, action, zoom and exit passed at five screen sizes",
  );
  const wearing = ({ body }) => {
    const names = [];
    body.traverseVisible(o => {
      if (o.isMesh && o.name) names.push(o.name);
    });
    return names.sort();
  };
  const regalia = [
    "sash",
    "ephod",
    "breastpiece",
    "plate",
    "ribbon",
    "hem",
  ].sort();
  const ordination = new Run(lessons.find(l => l.id === "ordination"));
  for (const seconds of [0, 2.5, 5, 0]) {
    ordination.elapsed = seconds;
    stage.frame(ordination, 0);
    assert.deepEqual(
      wearing(stage.assistants[0]),
      seconds < 1.8 ? [] : regalia,
    );
    assert.deepEqual(
      wearing(stage.assistants[1]),
      seconds < 3.9 ? [] : ["cap", "sash"],
    );
  }
  const annual = new Run(lessons.find(l => l.id === "atonement"));
  for (const [id, seconds, expected] of [
    ["prepare", 0, regalia],
    ["prepare", 4, ["sash"]],
    ["household", 0, ["sash"]],
    ["change", 0, ["sash"]],
    ["change", 4, regalia],
    ["rams", 0, regalia],
  ]) {
    annual.seek(annual.lesson.steps.findIndex(s => s.id === id));
    annual.elapsed = seconds;
    stage.frame(annual, 0);
    assert.deepEqual(wearing(stage.actor), expected, id);
  }
  assert.equal(
    stage.actor.body.getObjectByName("hem").morphTargetInfluences,
    stage.actor.joints.robe.morphTargetInfluences,
  );
  console.log("Ordination, linen changes and moving robe trim passed");
  const { drops, rings, water } = stage.gestures;
  const matrix = new T.Matrix4();
  for (const [lessonId, stepId] of [
    ["burnt", "wash"],
    ["atonement", "household"],
    ["atonement", "return"],
  ]) {
    const lesson = lessons.find(l => l.id === lessonId);
    const index = lesson.steps.findIndex(s => s.id === stepId);
    const run = new Run(lesson, undefined, index);
    const wash = stepId === "wash";
    let releases = 0,
      flowing = false;
    for (let i = 0; i <= 240; i++) {
      run.elapsed = i / 30;
      stage.frame(run, 1 / 30);
      if (!flowing && drops.visible) releases++;
      flowing = drops.visible;
      assert.equal(water.visible, wash);
      assert.equal(rings[0].visible, wash && flowing);
      assert(drops.count <= drops.instanceMatrix.count);
      for (let j = 0; j < drops.count; j++) {
        drops.getMatrixAt(j, matrix);
        const [, y, z] = new T.Vector3()
          .setFromMatrixPosition(matrix)
          .toArray();
        if (wash) {
          assert(y >= 1.95, "Water ends at the basin surface");
          if (y < 2.06) assert(Math.abs(z + 1.72) < 0.9);
        } else if (releases === 1) {
          assert(y >= 1.57, "The first application stops at the cover");
        } else {
          assert(z > -1.71, "Seven subsequent arcs stay in front of the Ark");
        }
      }
    }
    assert.equal(releases, wash ? 2 : 8);
    assert(!flowing);
    run.elapsed = wash ? 2.65 : 1.94;
    run.playing = false;
    stage.frame(run, 0);
    const freeze = drops.instanceMatrix.array.slice();
    run.tick(0.4);
    stage.frame(run, 0.4);
    assert.deepEqual(drops.instanceMatrix.array, freeze);
    stage.reduced.matches = true;
    stage.frame(run, 0);
    assert(drops.visible);
    const still = drops.instanceMatrix.array.slice();
    run.elapsed += 2;
    stage.frame(run, 0);
    assert.deepEqual(drops.instanceMatrix.array, still);
    stage.reduced.matches = false;
  }
  console.log(
    "Hand washing, basin contact, Ark applications, pause and reduced motion passed",
  );
  const world = obj => obj.getWorldPosition(new T.Vector3());
  const { group, pieces } = stage.offerings;
  assert.equal(Math.hypot(ramp.run, ramp.height), 10);
  for (const [id, step, portion] of [
    ["burnt", "burn", pieces.meat],
    ["grain", "memorial", pieces.grain],
    ["sin", "forgiven", pieces.fat],
  ]) {
    const lesson = lessons.find(l => l.id === id);
    const index = lesson.steps.findIndex(s => s.id === step);
    const run = new Run(lesson, lesson.steps[index].actor, index);
    stage.frame(run, 0);
    const start = world(stage.actor.body);
    assert.equal(start.x, altarX);
    assert.equal(start.y, rampHeight(start.z));
    assert(group.visible && portion.visible);
    assert(world(portion).y > ramp.height);
    run.act();
    run.tick(2);
    stage.frame(run, 1 / 30);
    const end = world(stage.actor.body);
    assert(end.z < start.z && end.y > start.y);
    assert.equal(end.y, rampHeight(end.z));
    assert.equal(world(stage.marker).y, end.y + 0.032);
    run.act();
    run.elapsed = 2.4;
    stage.frame(run, 1 / 30);
    assert(world(portion).z < 2.5 && world(portion).y > ramp.height);
    run.elapsed = 3;
    stage.frame(run, 1 / 30);
    const onWood = world(portion);
    assert(Math.abs(onWood.y - woodTop) < 1e-6 && Math.abs(onWood.z) < 1.3);
    assert.equal(onWood.x, altarX);
    run.elapsed = run.duration;
    stage.frame(run, 1 / 30);
    assert(!group.visible);
  }
  console.log(
    "Ramp approach, hand release, placement on wood and consumption passed",
  );
  const eighth = lessons.find(lesson => lesson.id === "eighth");
  const glory = eighth.steps.findIndex(step => step.id === "glory");
  const run = new Run(eighth, undefined, glory);
  const bounds = node => new T.Box3().setFromObject(node, true);
  stage.frame(run, 0);
  const checkGlory = () => {
    assert.equal(world(stage.actor.body).y, 0);
    assert([...stage.vessels.values()].every(v => !v.visible));
    assert(group.visible && stage.offerings.pile.visible);
    assert(world(group).distanceTo(new T.Vector3(altarX, woodTop, 0)) < 1e-6);
  };
  checkGlory();
  assert(stage.flame < 1);
  const first = stage.assistants[0].joints;
  const standing = first.robe.geometry.attributes.position.array.slice();
  const face = joints =>
    joints.torso.localToWorld(new T.Vector3(0, 3.6, -0.27));
  for (let frame = 0; frame <= 150; frame++) {
    run.elapsed = frame / 30;
    stage.frame(run, 1 / 30);
    if (frame === 50) assert(stage.flame > 1);
    if (frame === 75)
      assert(face(first).y < face(stage.assistants[2].joints).y);
    if (frame % 5 !== 0) continue;
    for (const { body, joints } of stage.assistants) {
      body.traverseVisible(mesh => {
        if (!mesh.isMesh) return;
        const box = bounds(mesh);
        assert(
          box.min.y >= -0.002,
          "No part of the body should sink into the ground",
        );
        assert(
          box.min.x > 27 || box.max.z < -3.05,
          "Clear of the altar and carrying poles",
        );
      });
      if (frame === 150) {
        const facing = new T.Vector3(0, 0, -1).transformDirection(
          joints.torso.matrixWorld,
        );
        assert(
          facing.y < -0.95 && face(joints).y < 0.1,
          "Face down at ground level",
        );
        for (const { palm } of joints.limbs) assert(bounds(palm).min.y < 0.02);
      }
    }
  }
  assert(!group.visible);
  run.seek(glory);
  stage.frame(run, 0);
  checkGlory();
  run.seek(glory - 1);
  stage.frame(run, 0);
  assert(!group.visible && stage.flame === 1);
  assert(face(first).y > 3.5);
  assert.deepEqual(first.robe.geometry.attributes.position.array, standing);
  stage.reduced.matches = true;
  run.seek(glory);
  stage.frame(run, 0);
  assert(face(first).y < 0.1);
  console.log(
    "Prostration, ground contact, altar clearance and pose reset passed",
  );
} finally {
  for (const [key, value] of previous)
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
}
