// Songs of any length (track.bars), in sections of 4 bars. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { spliceBars, setLength, barsOf, MAX_BARS } from "../src/game/songLength.js";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const T = await import("../src/game/tracks.js");
const rns = () => T.DEFAULT_TRACKS.find((t) => t.name === "Root Note Showdown");
const web = () => T.DEFAULT_TRACKS.find((t) => t.name === "Web Scale");

test("a 16-bar song can grow to any whole number of sections, and back", () => {
  for (const n of [20, 36, 100, MAX_BARS]) {
    const t = setLength(web(), n);
    assert.equal(barsOf(t), n);
    assert.equal(t.sections.length, n / 4);
    const back = setLength(t, 16);
    assert.equal(back.bars, undefined, "16 bars is the default, so the field goes");
    assert.deepEqual(back.sections, web().sections);
  }
  assert.equal(barsOf(setLength(web(), 2)), 4, "never shorter than one section");
  assert.equal(barsOf(setLength(web(), 999)), MAX_BARS);
  assert.equal(barsOf(setLength(web(), 22)), 24, "rounded to whole sections");
});

test("inserting bars in the middle moves everything after them along", () => {
  const t = rns(), u = spliceBars(t, 16, 0, 8);
  assert.equal(u.bars, 44);
  assert.equal(u.prog.length, 44); assert.equal(u.battle.length, 44); assert.equal(u.sections.length, 11);
  assert.deepEqual(u.prog.slice(16, 20), t.prog.slice(12, 16), "new bars copy the section before them");
  assert.deepEqual(u.prog.slice(24), t.prog.slice(16), "the rest of the song is unchanged, just later");
  assert.deepEqual(u.lines.map((l) => l.bar), t.lines.map((l) => (l.bar >= 16 ? l.bar + 8 : l.bar)));
  assert.equal(u.motif[0].bar, 12, "things before the insert stay put");
  assert.equal(t.bars, 36, "the original song isn't touched");
});

test("removing bars takes what was on them and pulls the rest back", () => {
  const t = rns(), u = spliceBars(t, 12, 4, 0); // the duet + leitmotif bars
  assert.equal(u.bars, 32);
  assert.equal(u.motif.length, 0, "the leitmotif on those bars goes with them");
  assert.equal(u.lines.length, t.lines.filter((l) => l.bar < 12 || l.bar >= 16).length, "the bar-15 riff went with its bars");
  assert.deepEqual(u.lines.map((l) => l.bar), t.lines.filter((l) => l.bar < 12 || l.bar >= 16).map((l) => (l.bar >= 16 ? l.bar - 4 : l.bar)));
  assert.deepEqual(u.prog.slice(12), t.prog.slice(16));
});

test("the engine's loop maths follow the song's length, not a fixed 16 bars", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("../src/game/audio.js", import.meta.url), "utf8");
  // only the sunrise section's own 16-bar arc may count in 16s
  const left = src.split("\n").filter((l) => /% 16\b/.test(l) && !l.includes("(barNo % songBars(T)) % 16"));
  assert.deepEqual(left, []);
});
