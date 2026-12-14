// Saved Song Studio edits vs. songs we update later. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const T = await import("../src/game/tracks.js");

const ashen = () => T.loadTracks().find((t) => t.name === "Ashen Gears");

test("an edit saved before a song was updated doesn't override the new version", () => {
  store["mvm-tracks"] = JSON.stringify({ "Ashen Gears": { name: "Ashen Gears", bpm: 84, motif: [{ id: "mongo-vs-muse", bar: 12, inst: "musicbox" }] } });
  assert.ok(T.staleEdits()["Ashen Gears"], "the old edit should be flagged");
  assert.ok(ashen().motif.every((m) => m.id === "foundry"), "the shipped Foundry-only version should play");
});

test("an edit saved against the current version is used, in the editor and the game", () => {
  const mine = { ...ashen(), bpm: 90 };
  T.saveTrack(mine);
  assert.equal(T.staleEdits()["Ashen Gears"], undefined);
  assert.equal(ashen().bpm, 90);
  assert.equal("_base" in ashen(), false, "the bookkeeping field stays out of the song");
});

test("songs made from scratch are kept", () => {
  T.saveTrack({ ...T.blankTrack("My Track 1") });
  assert.ok(T.loadTracks().some((t) => t.name === "My Track 1"));
});
