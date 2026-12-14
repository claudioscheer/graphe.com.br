import assert from "node:assert/strict";
import { PerspectiveCamera, Scene, Vector3 } from "three/webgpu";
import {
  Access,
  initial,
  roles,
  families,
  occasions,
  readChoice,
  writeChoice,
} from "./.emit/access.js";
import { Movement } from "./.emit/movement.js";
import { guidance, lesson } from "./.emit/role-text.js";
const camera = new PerspectiveCamera(45, 1.6, 0.06, 1400);
const m = new Movement(new Scene(), camera);
const tick = (n = 1) => {
  for (let i = 0; i < n; i++) m.update(1 / 60);
};
const travel = (x, z) => {
  m.walkTo(new Vector3(x, 0, z));
  tick(1800);
};
const choose = (role, occasion = "ordinary", family = "kohath") =>
  m.choose({ role, occasion, family });
const checkSafe = () =>
  assert(
    !m.access.restrictions().some(r => r.box.containsPoint(m.feet)),
    JSON.stringify(m.access.choice),
  );
for (const role of roles) {
  for (const occasion of occasions) {
    const choice = { ...initial, role, occasion };
    const params = new URLSearchParams();
    writeChoice(params, choice);
    assert.deepEqual(readChoice(params), choice);
    const a = new Access(choice);
    for (const lang of ["en", "pt", "es"]) {
      for (const key of [lesson(a), ...a.restrictions().map(l => l.reason)]) {
        assert(guidance(key, lang).text);
        assert(guidance(key, lang).reference);
      }
    }
    choose("observer");
    travel(-32, 0);
    choose(role, occasion);
    checkSafe();
    for (const place of ["holy-place", "most-holy-place"]) {
      const before = m.feet.clone();
      m.visit(place);
      tick(60);
      assert(m.feet.equals(before));
      assert.equal(m.room, place);
      assert.equal(m.restricted, a.denied(place));
      if (a.denied(place)) {
        travel(place === "holy-place" ? -14 : -32, 0);
        assert(m.feet.equals(before));
        assert.equal(m.denial, a.denied(place));
        m.visit(place);
      }
    }
  }
}
choose("observer");
travel(60, 0);
choose("israelite");
travel(27, 0);
assert.equal(m.feet.x, 60);
assert.equal(m.denial, "priestOnly");
travel(-6, 1.25);
assert(
  m.feet.distanceTo(new Vector3(-6, 0, 1.25)) < 0.01,
  "Route must skirt priest-only service zones",
);
assert(m.act("present"));
assert(!m.act("wash"));
const spot = m.feet.clone();
travel(-14, 1);
assert(m.feet.equals(spot));
assert.equal(m.denial, "offering");
const last = m.feet.clone();
choose("observer");
assert(m.feet.equals(last));
travel(-32, 0);
choose("priest");
assert(m.relocated);
assert(!m.act("wash"));
m.visit("holy-place");
tick(60);
assert.equal(m.restricted, "wash");
m.station("basin");
tick(60);
assert(m.act("wash"));
travel(-28.8, 0);
assert(m.feet.x === -28.8);
m.visit("most-holy-place");
tick(60);
assert.equal(m.restricted, "veil");
travel(-32, 0);
assert(m.feet.x === -28.8);
choose("priest", "atonement");
assert.equal(m.denial, "exclusive");
checkSafe();
choose("high-priest");
m.station("basin");
assert(m.act("wash"));
m.visit("most-holy-place");
assert.equal(m.restricted, "veil");
choose("high-priest", "atonement");
assert(!m.access.washed);
assert(!m.act("incense"));
assert(!m.act("dress"));
assert(m.act("bathe"));
assert(m.act("dress"));
assert.equal(m.access.outfit, "linen");
m.visit("most-holy-place");
assert.equal(m.restricted, "prepare");
m.station("entrance");
assert(m.act("incense"));
m.visit("most-holy-place");
tick(60);
travel(-32, 0);
assert.equal(m.feet.x, -32);
assert.equal(m.room, "most-holy-place");
choose("high-priest", "ordinary");
checkSafe();
assert.equal(m.access.outfit, "high-priest");
choose("moses", "assembly");
m.visit("most-holy-place");
tick(60);
travel(-32, 0);
assert.equal(m.feet.x, -32);
assert.equal(m.room, "most-holy-place");
choose("moses", "cloud");
assert(m.relocated);
m.visit("holy-place");
assert.equal(m.restricted, "cloudLimit");
choose("moses", "meeting");
m.visit("holy-place");
assert.equal(m.room, "holy-place");
m.visit("most-holy-place");
assert.equal(m.restricted, "meetingLimit");
for (const family of families) {
  choose("levite", "wrapping", family);
  assert(!m.act("accept"));
  m.visit("holy-place");
  assert.equal(m.restricted, family === "kohath" ? "wait" : "campLimit");
  choose("levite", "loads", family);
  assert.equal(lesson(m.access), family);
  m.station("load");
  assert(m.act("accept"));
  assert(!m.act("accept"));
  m.visit("most-holy-place");
  checkSafe();
}
console.log(
  "All role and occasion combinations, routes, independent observation, preparation and assignments passed",
);
