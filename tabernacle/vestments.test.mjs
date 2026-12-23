import assert from "node:assert/strict";
import { stones, stoneText } from "./.emit/stones.js";
import { readGarments, studies, topics } from "./.emit/vestments.js";

assert.equal(stones.length, 12);
// The order of birth in Genesis 29–30 and 35.
assert.deepEqual(
  stones.map(s => s.tribe.en),
  "Reuben Simeon Levi Judah Dan Naphtali Gad Asher Issachar Zebulun Joseph Benjamin".split(
    " ",
  ),
);
assert.equal(new Set(stones.map(s => s.hebrew)).size, 12);
for (const lang of ["en", "pt", "es"]) {
  for (const s of stones)
    for (const key of ["stone", "tribe", "meaning", "story", "about"])
      assert(s[key][lang], `${s.reading} ${key} ${lang}`);
  for (const copy of Object.values(stoneText)) assert(copy[lang]);
}
const read = query => readGarments(new URLSearchParams(query));
assert.equal(
  read("garments=high-priest&detail=breastpiece&stone=12").stone,
  11,
);
for (const bad of ["0", "13", "2.5", "x", ""])
  assert.equal(
    read("garments=high-priest&detail=breastpiece&stone=" + bad).stone,
    undefined,
  );
assert.equal(read("garments=high-priest&detail=robe&stone=3").stone, undefined);
assert.equal(read("garments=nobody"), undefined);
for (const [outfit, details] of Object.entries(topics))
  for (const detail of details) assert(studies[detail], `${outfit} ${detail}`);
