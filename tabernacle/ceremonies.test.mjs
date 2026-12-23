import assert from "node:assert/strict";
import { lessons } from "./.emit/ceremonies/lessons.js";
import { Run } from "./.emit/ceremonies/run.js";

assert.equal(new Set(lessons.map(l => l.id)).size, 13);
let count = 0;
for (const lesson of lessons) {
  const { steps } = lesson;
  assert.equal(new Set(steps.map(s => s.id)).size, steps.length);
  count += steps.length;
  for (const lang of ["pt", "es", "en"]) {
    assert(lesson.title[lang] && lesson.note[lang]);
    for (const s of steps) assert(s.caption[lang] && s.passage);
  }
  const run = new Run(lesson);
  for (const [index, step] of steps.entries()) {
    assert.equal(run.index, index);
    assert.equal(run.step, step);
    run.toggle();
    run.tick(30);
    assert.equal(run.elapsed, 0, "A paused lesson stands still");
    run.toggle();
    // Narration may hold a step a little longer than its gestures.
    run.tick(run.duration, true);
    assert.equal(run.index, index);
    run.tick(4.1, true);
  }
  assert(run.ended && !run.playing);
  run.toggle();
  assert(run.playing && !run.ended && run.index === 0);
  run.seek(99);
  assert.equal(run.index, steps.length - 1);
}
const annual = new Run(lessons.find(l => l.id === "atonement"));
assert.deepEqual(
  annual.lesson.steps.filter(s => s.site === "ark").map(s => s.id),
  ["incense", "household", "return"],
);
annual.seek(annual.lesson.steps.findIndex(s => s.id === "change"));
assert(!annual.linen);
annual.seek(annual.index - 1);
assert(annual.linen);
console.log(
  count + " ceremony steps in three languages, replay and timing passed",
);
