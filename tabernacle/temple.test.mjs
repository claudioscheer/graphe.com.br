import * as T from "three/webgpu";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { createCanvas } from "@napi-rs/canvas";
import { bakeFigures } from "./bake.mjs";
import { obstacles } from "./obstacles.mjs";
import {
  background,
  catalog,
  cite,
  ids,
  routes,
  ui,
} from "./.emit/temple/text.js";
import { dedication } from "./.emit/temple/lesson.js";
import { markerRooms } from "./.emit/temple/places.js";
import { Run } from "./.emit/ceremonies/run.js";

// Every text exists in three languages. Every place keeps the Bible, the
// historical information and our own choices apart.
const languages = Object.keys(routes);
const complete = (text, name) => {
  for (const lang of languages) assert(text?.[lang]?.trim(), name + " " + lang);
};
for (const [key, text] of Object.entries(ui)) complete(text, key);
for (const id of ids) {
  const { name, bible, history, choice, ref } = catalog[id];
  for (const text of [name, bible, history, choice]) complete(text, id);
  assert(cite(ref, "pt") !== ref, id + " cites a book");
}
for (const { title, text } of background) {
  complete(title, "background");
  complete(text, "background");
}
assert.deepEqual(Object.values(markerRooms).flat().sort(), [...ids].sort());
for (const { id, heading, caption, passage } of dedication.steps) {
  complete(heading, id);
  complete(caption, id);
  assert(cite(passage, "es") !== passage, id);
}
complete(dedication.note, "note");

const kept = new Map(
  ["matchMedia", "document", "innerWidth", "innerHeight", "fetch"].map(k => [
    k,
    globalThis[k],
  ]),
);
try {
  const dir = "dist/assets/tabernacle/";
  const files = await readdir(dir);
  const pack = async name => {
    const file = files.find(f => f.startsWith(name + "-") && /bin$/.test(f));
    assert(file, "Build the site first");
    return readFile(dir + file);
  };
  const packs = {
    figures: await bakeFigures(),
    crowd: await pack("crowd"),
    temple: await pack("temple"),
  };
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.document = { createElement: () => createCanvas(300, 150) };
  globalThis.fetch = async name => new Response(packs[name]);
  const [
    { dedicationStage },
    { loadFigures },
    { loadCrowd },
    { ark },
    { ground, sea },
    { populate, stroll },
  ] = await Promise.all([
    import("./.emit/temple/dedication.js"),
    import("./.emit/figures.js"),
    import("./.emit/temple/crowd.js"),
    import("./.emit/ark.js"),
    import("./.emit/temple/plan.js"),
    import("./.emit/temple/visitors.js"),
  ]);
  const holy = new T.Group().add(new T.Group().add(...Object.values(ark())));
  const view = { scene: new T.Scene(), objects: { ark: holy }, glory: 0 };
  const models = await loadCrowd("crowd");
  const stage = dedicationStage(view, await loadFigures("figures"), models);
  // Cloth and the oxen under the Sea are not in the map of solid things.
  const solid = await obstacles("temple", ["ceiling", "doors", "veil"]);
  const inside = (x, z, girth) =>
    solid(x, z, ground(x, z), girth) ??
    (Math.hypot(x - sea.x, z - sea.z) < 7 ? "sea" : undefined);
  // Reads where a crowd stands: x, z and heading.
  const spots = mesh => {
    const { spot } = mesh.geometry.attributes;
    return Array.from({ length: spot.count }, (_, i) => [
      spot.getX(i),
      spot.getZ(i),
      spot.getW(i),
    ]);
  };
  // The people of every day go around the objects and around each other.
  const crowds = populate(models);
  const bumps = new Set();
  for (let time = 0; time < 240; time += 0.5) {
    for (const crowd of crowds) stroll(crowd, time);
    const people = crowds.flatMap(crowd => spots(crowd.mesh));
    for (const [a, [x, z]] of people.entries()) {
      const hit = inside(x, z);
      if (hit) bumps.add(`${x.toFixed(1)}, ${z.toFixed(1)} in ${hit}`);
      for (const [u, w] of people.slice(a + 1))
        if (Math.hypot(x - u, z - w) < 0.7)
          bumps.add(`people meet at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.deepEqual([...bumps], []);
  const at = new T.Vector3();
  const near = [];
  let steps = 0;
  for (const [width, height, top, bottom] of [
    [1440, 900, 76, 672],
    [390, 844, 110, 587],
  ]) {
    globalThis.innerWidth = width;
    globalThis.innerHeight = height;
    for (const [index, step] of dedication.steps.entries()) {
      const name = `${step.id} at ${width}x${height}`;
      const run = new Run(dedication, index);
      let seen = 0;
      const frames = 20;
      for (let i = 0; i <= frames; i++) {
        run.elapsed = (i / frames) * run.duration;
        stage.frame(run, run.duration / frames, { top, bottom });
        assert(stage.camera.position.toArray().every(Number.isFinite), name);
        const people = stage.active.map(({ body, person }) => {
          for (const side of ["L", "R"]) {
            person.bones["ankle" + side].getWorldPosition(at);
            const rise = at.y - ground(body.position.x, body.position.z);
            assert(rise > -0.12 && rise < 1.6, `${name}: foot at ${rise}`);
          }
          return [body.position.x, body.position.z, 0.62];
        });
        for (const [x, z] of people) {
          const hit = inside(x, z);
          if (hit) near.push(`${name}: person in ${hit}`);
        }
        // Nobody stands inside another person or an animal.
        for (const { creature, step } of stage.animals) {
          const { x, z } = creature.body.position;
          for (const along of [-2.4, -1.2, 0, 1.2]) {
            const hit = inside(
              x + Math.sin(step.heading) * along,
              z + Math.cos(step.heading) * along,
              0.5,
            );
            if (hit) near.push(`${name}: ${creature.kind} in ${hit}`);
          }
          for (const [px, pz] of people)
            if (Math.hypot(px - x, pz - z) < 0.95)
              near.push(`${name}: person in ${creature.kind}`);
        }
        for (const child of stage.root.children) {
          if (!child.visible || !child.geometry?.attributes.spot) continue;
          for (const [x, z] of spots(child)) {
            const hit = inside(x, z);
            if (hit) near.push(`${name}: crowd in ${hit}`);
            people.push([x, z, 0.62]);
          }
        }
        for (let a = 0; a < people.length; a++)
          for (let b = a + 1; b < people.length; b++) {
            const [x, z, r] = people[a],
              [u, w] = people[b];
            if (Math.hypot(x - u, z - w) < r)
              near.push(`${name}: ${x.toFixed(1)}, ${z.toFixed(1)}`);
          }
        const labels = stage.labels();
        assert(labels.length, name + " names someone");
        for (const { who, doing } of labels) {
          complete(who, name);
          complete(doing, name);
        }
        if (
          labels.some(({ at }) => {
            at.project(stage.camera);
            return Math.abs(at.x) < 1 && Math.abs(at.y) < 1.05 && at.z < 1;
          })
        )
          seen++;
      }
      assert(seen > frames / 2, `${name}: someone named is in view (${seen})`);
      steps++;
    }
  }
  assert.deepEqual([...new Set(near)], []);
  stage.stop();
  assert(!stage.root.visible);
  console.log(`${ids.length} places and ${steps} staged steps passed`);
} finally {
  for (const [key, value] of kept)
    if (value === undefined) delete globalThis[key];
    else globalThis[key] = value;
}
