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
  const roles = new Set(steps.map(s => s.actor));
  for (const role of [undefined, ...roles]) {
    const run = new Run(lesson, role);
    for (const [index, step] of steps.entries()) {
      assert.equal(run.index, index);
      assert.equal(run.step, step);
      run.toggle();
      run.tick(30);
      assert.equal(run.elapsed, 0);
      run.toggle();
      if (step.actor === role) {
        assert(run.waiting);
        run.advance();
        run.tick(30);
        assert.equal(run.index, index);
        run.tick(3, 1);
        assert(run.ready);
        run.tick(0.1, -1);
        assert(!run.ready);
        run.act();
        run.tick(2);
        assert(run.ready);
        run.act();
        assert(!run.waiting);
      }
      run.tick(run.duration, 0, true);
      assert.equal(run.index, index);
      run.tick(4.1, 0, true);
    }
    assert(run.ended && !run.playing);
    run.toggle();
    assert(run.playing && !run.ended && run.index === 0 && !run.confirmed);
  }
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
  count +
    " ceremony steps in three languages, all assignments, replay and timing passed",
);
