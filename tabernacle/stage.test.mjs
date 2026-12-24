import * as T from "three/webgpu";
import assert from "node:assert/strict";
import { createCanvas } from "@napi-rs/canvas";
import { altarX, ramp, rampHeight } from "./.emit/altar.js";
import { bakeFigures } from "./bake.mjs";

// Play every step with the real figures and cameras, without a renderer.
const previous = new Map(
  ["matchMedia", "document", "innerWidth", "innerHeight", "fetch"].map(k => [
    k,
    globalThis[k],
  ]),
);
try {
  const bytes = await bakeFigures();
  let reduced = false;
  globalThis.matchMedia = () => ({
    get matches() {
      return reduced;
    },
  });
  globalThis.document = { createElement: () => createCanvas(300, 150) };
  globalThis.fetch = async () => new Response(bytes);
  globalThis.__SCENE__ = { figures: "figures.bin" };
  const [
    { Stage },
    { tent },
    { Run },
    { lessons },
    { loadFigures },
    { ark },
    { furniture },
  ] = await Promise.all([
    import("./.emit/ceremonies/stage.js"),
    import("./.emit/ceremonies/scenes.js"),
    import("./.emit/ceremonies/run.js"),
    import("./.emit/ceremonies/lessons.js"),
    import("./.emit/figures.js"),
    import("./.emit/ark.js"),
    import("./.emit/furniture.js"),
  ]);
  const figures = await loadFigures();
  for (const [name, g] of Object.entries(figures)) {
    const { position, normal } = g.attributes;
    for (const a of [position, normal])
      assert(a.array.every(Number.isFinite), name);
  }
  const objects = { ...furniture(), ...ark() };
  const stage = new Stage(new T.Scene(), objects, figures, tent);
  const performers = () => stage.active;
  const foot = new T.Vector3();
  const place = new T.Vector3();
  let steps = 0;
  for (const [width, height, top, bottom] of [
    [1440, 900, 76, 672],
    [390, 844, 110, 587],
  ]) {
    globalThis.innerWidth = width;
    globalThis.innerHeight = height;
    for (const lesson of lessons)
      for (const [index, step] of lesson.steps.entries()) {
        const name = `${lesson.id}/${step.id} at ${width}x${height}`;
        const run = new Run(lesson, index);
        let seen = 0;
        for (let i = 0; i <= 40; i++) {
          run.elapsed = (i / 40) * run.duration;
          stage.frame(run, run.duration / 40, { top, bottom });
          assert(stage.camera.position.toArray().every(Number.isFinite), name);
          for (const { person } of performers()) {
            // Feet and hands stay with the body, and nobody sinks away.
            for (const side of ["L", "R"]) {
              person.bones["ankle" + side].getWorldPosition(foot);
              assert(foot.toArray().every(Number.isFinite), name);
              const floor = person.body.position.y;
              assert(
                foot.y > floor - 0.12 && foot.y < floor + 1.6,
                `${name}: foot at ${foot.y - floor}`,
              );
            }
          }
          const labels = stage.labels();
          assert(labels.length, name + " names someone");
          for (const { who, doing } of labels)
            for (const lang of ["en", "pt", "es"])
              assert(who[lang] && doing[lang], name);
          if (
            labels.some(({ at }) => {
              place.copy(at).project(stage.camera);
              return (
                Math.abs(place.x) < 1 && Math.abs(place.y) < 1.05 && place.z < 1
              );
            })
          )
            seen++;
        }
        assert(seen > 20, `${name}: someone named is in view (${seen}/41)`);
        // A visitor may turn and move closer without losing the scene.
        stage.look(120, 30);
        stage.dolly(-200);
        stage.frame(run, 0.03, { top, bottom });
        assert(stage.camera.position.toArray().every(Number.isFinite));
        steps++;
      }
  }
  stage.stop();
  assert(!stage.root.visible && stage.bread.visible);
  console.log(steps + " staged steps passed at two screen sizes");

  // Walking onto the altar follows the slope of the ramp.
  assert.equal(Math.hypot(ramp.run, ramp.height), 10);
  const lesson = lessons.find(l => l.id === "burnt");
  const burn = new Run(
    lesson,
    lesson.steps.findIndex(s => s.id === "burn"),
  );
  stage.frame(burn, 0);
  const priest = performers()[0];
  assert(Math.abs(priest.body.position.x - altarX) < 1.6);
  assert(
    Math.abs(priest.body.position.y - rampHeight(priest.body.position.z)) <
      0.01,
  );

  // A pause freezes the picture. A replay repeats it.
  const snapshot = () => priest.person.wrists.flatMap(w => w.toArray());
  burn.elapsed = 3;
  stage.frame(burn, 0);
  const first = snapshot();
  burn.playing = false;
  stage.frame(burn, 0.5);
  assert.deepEqual(snapshot(), first);
  burn.elapsed = 6;
  stage.frame(burn, 0);
  assert.notDeepEqual(snapshot(), first);
  burn.elapsed = 3;
  stage.frame(burn, 0);
  assert.deepEqual(snapshot(), first);

  // Clothes change in full view on the Day of Atonement and at ordination.
  const worn = p => p.person.garments.worn;
  const annual = lessons.find(l => l.id === "atonement");
  const at = (l, id, seconds) => {
    const run = new Run(
      l,
      l.steps.findIndex(s => s.id === id),
    );
    run.elapsed = seconds;
    stage.frame(run, 0);
    return performers();
  };
  assert(worn(at(annual, "prepare", 0)[0]).breastpiece > 0.99);
  const change = at(annual, "change", 0)[0];
  assert(worn(change).breastpiece < 0.01);
  assert(worn(at(annual, "change", 9)[0]).breastpiece > 0.99);
  const ordination = lessons.find(l => l.id === "ordination");
  const aaron = seconds =>
    at(ordination, "clothe", seconds).find(p => p.who.en.startsWith("Aaron, "));
  assert(worn(aaron(0)).robe < 0.01);
  assert(worn(aaron(9.5)).robe > 0.99);

  // Reduced motion holds one clear moment.
  reduced = true;
  const still = new Run(annual, 0);
  stage.frame(still, 0.1);
  const held = performers()[0].person.wrists[0].clone();
  still.elapsed = 4;
  stage.frame(still, 0.1);
  assert(performers()[0].person.wrists[0].distanceTo(held) < 1e-6);
  console.log("Ramp, pause, replay, garment changes and reduced motion passed");
} finally {
  delete globalThis.__SCENE__;
  for (const [key, value] of previous)
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
}
