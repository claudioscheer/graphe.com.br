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
const start = () => {
  m.reset();
  m.switch("first");
};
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
    m.visit("most-holy-place");
    choose(role, occasion);
    checkSafe();
    for (const place of ["holy-place", "most-holy-place"]) {
      const before = m.feet.clone();
      m.visit(place);
      if (a.denied(place)) {
        assert(m.feet.equals(before));
        assert.equal(m.denial, a.denied(place));
      } else assert.equal(m.room, place);
    }
  }
}
choose("israelite");
start();
m.keys.add("KeyW");
tick(1100);
m.stop();
assert(m.feet.x > 28 && m.feet.x < 28.2);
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
m.translate(0, 1200);
tick();
assert(m.feet.x >= -9.1);
assert.equal(m.denial, "offering");
const last = m.feet.clone();
choose("observer");
assert(m.feet.equals(last));
m.visit("most-holy-place");
choose("priest");
assert(m.relocated);
assert.equal(m.room, "courtyard");
assert(!m.act("wash"));
m.visit("holy-place");
assert.equal(m.denial, "wash");
m.station("basin");
m.switch("fly");
assert(!m.act("wash"));
m.switch("third");
assert(m.act("wash"));
m.visit("holy-place");
assert.equal(m.room, "holy-place");
m.visit("most-holy-place");
assert.equal(m.denial, "veil");
m.walkTo(new Vector3(-28.8, 0, 0));
tick(900);
m.switch("fly");
m.translate(0, 800);
tick();
assert(m.observer.x >= -29.2, "Flight cannot cross the veil");
assert.equal(m.denial, "veil");
m.switch("first");
assert.equal(m.room, "holy-place");
choose("priest", "atonement");
assert.equal(m.denial, "exclusive");
assert.equal(m.room, "courtyard");
choose("high-priest");
m.station("basin");
assert(m.act("wash"));
m.visit("most-holy-place");
assert.equal(m.denial, "veil");
choose("high-priest", "atonement");
assert(!m.access.washed);
assert(!m.act("incense"));
assert(!m.act("dress"));
assert(m.act("bathe"));
assert(m.act("dress"));
assert.equal(m.access.outfit, "linen");
m.visit("most-holy-place");
assert.equal(m.denial, "prepare");
m.station("entrance");
assert(m.act("incense"));
m.visit("most-holy-place");
assert.equal(m.room, "most-holy-place");
choose("high-priest", "ordinary");
assert.equal(m.room, "courtyard");
assert.equal(m.access.outfit, "high-priest");
choose("moses", "assembly");
m.visit("most-holy-place");
assert.equal(m.room, "most-holy-place");
choose("moses", "cloud");
assert(m.relocated);
m.visit("holy-place");
assert.equal(m.denial, "cloudLimit");
choose("moses", "meeting");
m.visit("holy-place");
assert.equal(m.room, "holy-place");
m.visit("most-holy-place");
assert.equal(m.denial, "meetingLimit");
for (const family of families) {
  choose("levite", "wrapping", family);
  assert(!m.act("accept"));
  m.visit("holy-place");
  assert.equal(m.denial, family === "kohath" ? "wait" : "campLimit");
  choose("levite", "loads", family);
  assert.equal(lesson(m.access), family);
  m.station("load");
  assert(m.act("accept"));
  assert(!m.act("accept"));
  m.visit("most-holy-place");
  assert.equal(m.room, "courtyard");
}
console.log(
  "All role and occasion combinations, routes, flight, preparation and assignments passed",
);
