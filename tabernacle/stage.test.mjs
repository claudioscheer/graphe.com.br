import * as T from "three/webgpu";
import assert from "node:assert/strict";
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
} finally {
  for (const [key, value] of previous)
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
}
