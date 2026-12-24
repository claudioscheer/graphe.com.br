import "./stage.test.mjs";
import "./ceremonies.test.mjs";
import "./explore.test.mjs";
import "./vestments.test.mjs";
import { campLayout, sideOf, sides } from "./.emit/camps.js";
import { meters } from "./.emit/text.js";
import assert from "node:assert/strict";

export const sites = campLayout();
assert.equal(new Set(sites.map(site => site.id)).size, 16);
assert.deepEqual(
  sides.map(s => s.tribes.join(" ")),
  [
    "judah issachar zebulun",
    "reuben simeon gad",
    "ephraim manasseh benjamin",
    "dan asher naphtali",
  ],
);
for (const site of sites) {
  const side = sideOf(site.id);
  const outward = site.x * side.x + site.z * side.z;
  assert(outward > (side.x ? 50 : 25));
  assert.equal(site.id === side.near, outward < (side.x ? 90 : 65));
}
assert.equal(meters([100, 50, 5], "en"), "≈ 45 × 22.5 × 2.25 m");
assert.equal(meters([20, 5], "pt"), "≈ 9 × 2,25 m");
assert.equal(meters([5, 5, 3], "es"), "≈ 2,25 × 2,25 × 1,35 m");
// It replaces the same globals as the other stage test, so it runs after it.
await import("./temple.test.mjs");
