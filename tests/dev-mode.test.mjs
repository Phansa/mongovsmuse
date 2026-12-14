// Developer mode: every campaign level opens, and the real saved progress is left alone.
import { test } from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const L = await import("../src/game/levels.js");

test("developer mode opens every level without changing the save", () => {
  store.clear();
  L.unlockLevel(3);
  L.saveStars(L.CAMPAIGN[0].id, 2);
  assert.equal(L.campaignProgress(), 3);
  L.setDevMode(true);
  assert.equal(L.campaignProgress(), L.CAMPAIGN.length + 1, "all levels open");
  L.unlockLevel(L.CAMPAIGN.length + 1); // winning the last level in developer mode
  L.saveStars(L.CAMPAIGN[0].id, 3);
  assert.equal(L.savedProgress(), 3, "real progress untouched");
  assert.equal(L.levelStars()[L.CAMPAIGN[0].id], 2, "stars untouched");
  L.setDevMode(false);
  assert.equal(L.campaignProgress(), 3, "back to normal when turned off");
  L.unlockLevel(4);
  assert.equal(L.campaignProgress(), 4, "normal wins still save");
});
