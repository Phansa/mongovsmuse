// Act III's songs: one per level, cyberpunk only, one tempo, in key. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";

const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
const T = await import("../src/game/tracks.js");
const { MOTIFS, motifPitch } = await import("../src/game/motifs.js");
const { CAMPAIGN } = await import("../src/game/levels.js");

const ACT3 = T.DEFAULT_TRACKS.filter((t) => t.act3);
// natural minor plus the raised seventh (harmonic minor), relative to the key
const MINOR = [0, 2, 3, 5, 7, 8, 10, 11];

test("levels 11-13 each have their own song (later Act III levels play the Act III playlist)", () => {
  const levels = CAMPAIGN.filter((l) => l.act === 3).map((l) => l.id);
  for (const id of ["smartgarden", "terms", "hallucination"]) {
    assert.ok(levels.includes(id), `${id} is an Act III level`);
    assert.equal(ACT3.filter((t) => t.level === id).length, 1, `level ${id} has one song`);
  }
  for (const t of ACT3) assert.ok(levels.includes(t.level), `${t.name} belongs to an Act III level`);
});

test("Act III songs are cyberpunk only: no Act II steam, no main leitmotif or Foundry", () => {
  for (const t of ACT3) {
    assert.ok(!t.act2 && !t.steam && !t.grit && !t.boss && !t.editorOnly, `${t.name} plays only in Act III`);
    assert.ok(t.sections.every((s) => s === "neon"), `${t.name} uses the neon band`);
    for (const m of t.motif || []) assert.ok(["hive", "muse"].includes(m.id), `${t.name}: ${m.id} is not an Act III motif`);
    assert.ok(t.motif.some((m) => m.id === "hive"), `${t.name} carries the Hive`);
  }
});

test("Act III songs keep one tempo, a quiet low end, and every bar has a role", () => {
  for (const t of ACT3) {
    assert.ok(!t.smogcore && !t.halfTime, `${t.name}: one tempo`);
    assert.equal(t.sections.length, t.bars / 4);
    assert.equal(t.prog.length, t.bars, "one chord per bar");
    assert.equal(t.neon.length, t.bars, "one role per bar");
    assert.ok(t.mix.bass <= 0.35 && t.mix.kick <= 0.6, `${t.name}: bass and kick stay low`);
    assert.notEqual(t.neon[0], "core", `${t.name} doesn't open with breakcore`);
    const firstCore = t.neon.findIndex((r) => r === "core" || r === "hive");
    if (firstCore >= 0) assert.ok(firstCore >= 8, `${t.name} builds to its breakcore`);
  }
});

test("Act III songs stay in key", () => {
  for (const t of ACT3) {
    const tonic = t.roots[0];
    const inKey = (m) => MINOR.includes((((m - tonic) % 12) + 12) % 12);
    for (const [root, shape] of t.prog) for (const n of shape) assert.ok(inKey(root + n), `${t.name}: chord tone ${root + n}`);
    for (const L of t.lines) {
      for (const [, n] of L.notes) assert.ok(inKey((L.key ?? tonic) + n), `${t.name}: line at bar ${L.bar + 1}, note ${n}`);
      const end = L.bar * 16 + Math.max(...L.notes.map(([st, , len]) => st + len));
      assert.ok(end <= t.bars * 16, `${t.name}: line at bar ${L.bar + 1} ends inside the song`);
    }
    for (const m of t.motif) {
      assert.ok(m.bar + 2 <= t.bars, "motif fits in the song");
      for (const nt of MOTIFS[m.id].notes) assert.ok(inKey((m.key ?? tonic) + motifPitch(nt.n, m.minor)), `${t.name}: ${m.id} note ${nt.n}`);
    }
  }
});

test("the Hive motif is Act III's own and never used elsewhere", () => {
  assert.ok(MOTIFS.hive && Object.isFrozen(MOTIFS.hive));
  for (const t of T.DEFAULT_TRACKS.filter((x) => !x.act3)) assert.ok(!(t.motif || []).some((m) => m.id === "hive"), `${t.name} doesn't use the Hive`);
});
