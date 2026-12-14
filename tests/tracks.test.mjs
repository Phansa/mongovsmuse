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

test("First Light in the Grove is an Act I track, in D major, with its own theme and one tempo", async () => {
  const t = T.DEFAULT_TRACKS.find((x) => x.name === "First Light in the Grove");
  assert.ok(t && !t.act2 && !t.editorOnly && !t.victory, "plays in the Act I / main playlist");
  assert.ok(!t.smogcore, "no tempo change");
  assert.ok(!t.motif?.length, "its own theme: no stamped motifs (owner asked it not to quote the main theme)");
  const D = new Set([0, 2, 4, 5, 7, 9, 11]); // D major, relative to D
  const inKey = (midiNote) => D.has((((midiNote - 50) % 12) + 12) % 12);
  for (const [root, shape] of t.prog) for (const n of shape) assert.ok(inKey(root + n), `chord tone ${root + n} is in D major`);
  for (const L of t.lines) for (const [, n] of L.notes) assert.ok(inKey(t.roots[0] + n), `line note ${n} is in D major`);
  for (const v of t.bass) if (v !== null) assert.ok([0, 7, 12].includes(v), "bass sticks to root, fifth and octave");
});

test("Root Note Showdown is a 36-bar Act I track in A major, at one tempo", () => {
  const t = T.DEFAULT_TRACKS.find((x) => x.name === "Root Note Showdown");
  assert.ok(t && !t.act2 && !t.editorOnly && !t.victory, "plays in the Act I / main playlist");
  assert.ok(!t.smogcore, "no tempo change");
  assert.equal(t.bars, 36);
  assert.equal(t.sections.length, t.bars / 4, "one section per 4 bars");
  assert.equal(t.prog.length, t.bars, "one chord per bar");
  assert.equal(t.battle.length, t.bars, "one band role per bar");
  const A = new Set([0, 2, 4, 5, 7, 9, 11]); // A major, relative to A
  const inKey = (n) => A.has((((n - 45) % 12) + 12) % 12);
  for (const [root, shape] of t.prog) for (const n of shape) assert.ok(inKey(root + n), `chord tone ${root + n} is in A major`);
  for (const L of t.lines) {
    for (const [st, n] of L.notes) assert.ok(inKey(45 + n), `line note ${n} is in A major`);
    const end = L.bar * 16 + Math.max(...L.notes.map(([st, , len]) => st + len));
    assert.ok(end <= t.bars * 16, `line at bar ${L.bar + 1} ends inside the song`);
  }
  for (const m of t.motif) assert.ok(m.bar + 2 <= t.bars, "motif fits in the song");
});

test("the boss songs are about 2 minutes, one tempo, and in key", async () => {
  const { MOTIFS, motifPitch } = await import("../src/game/motifs.js");
  for (const [boss, tonic, scale] of [["overseer", 45, [0, 2, 3, 5, 7, 8, 10, 11]], ["oracle", 48, [0, 2, 3, 5, 7, 8, 10, 11]]]) {
    const t = T.DEFAULT_TRACKS.find((x) => x.boss === boss);
    assert.ok(t, `${boss} has a song`);
    const secs = (t.bars * 4 * 60) / t.bpm;
    assert.ok(secs >= 110 && secs <= 130, `${t.name} lasts about 2 minutes (${secs.toFixed(0)}s)`);
    assert.ok(!t.smogcore && !t.editorOnly, "one tempo, and it plays in the game");
    assert.equal(t.sections.length, t.bars / 4, "one section per 4 bars");
    assert.equal(t.prog.length, t.bars, "one chord per bar");
    // natural minor, plus the raised seventh of the dominant chord (harmonic minor)
    const inKey = (m) => scale.includes((((m - tonic) % 12) + 12) % 12);
    for (const [root, shape] of t.prog) for (const n of shape) assert.ok(inKey(root + n), `${t.name}: chord tone ${root + n} in key`);
    for (const L of t.lines) for (const [, n] of L.notes) assert.ok(inKey(t.roots[0] + n), `${t.name}: line note ${n} in key`);
    for (const m of t.motif) {
      assert.ok(m.bar + 1 < t.bars, "motif fits in the song");
      // (Foundry's climb through the tritone is its signature passing note, approved as it is)
      for (const nt of MOTIFS[m.id].notes) if (!(m.id === "foundry" && nt.n === 6)) assert.ok(inKey(t.roots[0] + motifPitch(nt.n, m.minor)), `${t.name}: ${m.id} note in key`);
    }
    assert.ok(t.motif.some((m) => m.id === "muse"), "uses the Muse theme");
  }
  const oracle = T.DEFAULT_TRACKS.find((x) => x.boss === "oracle");
  assert.ok(oracle.motif.some((m) => m.id === "foundry"), "the finale carries Act II's Foundry theme");
  assert.ok(!oracle.motif.some((m) => m.id === "mongo-vs-muse"), "Act II never uses the main leitmotif");
});

test("the Grove's shop song is a short, swung, in-key F major loop that only plays in the Grove", () => {
  const t = T.loadTracks().find((x) => x.grove);
  assert.ok(t, "there is a Grove song");
  assert.ok(!t.smogcore && !t.act2 && !t.boss, "one tempo, not an Act II or boss song");
  const secs = (t.bars * 4 * 60) / t.bpm;
  assert.ok(secs >= 30 && secs <= 60, `30-60 seconds long (${secs.toFixed(1)}s)`);
  assert.equal(t.sections.length, t.bars / 4);
  assert.equal(t.prog.length, t.bars, "one chord per bar");
  const inKey = (n) => [0, 2, 4, 5, 7, 9, 11].includes((((n - 53) % 12) + 12) % 12);
  for (const [root, shape] of t.prog) for (const n of shape) assert.ok(inKey(root + n), `chord tone ${root + n} is in F major`);
  for (const L of t.lines) {
    for (const [, n] of L.notes) assert.ok(inKey(53 + n), `line note ${n} is in F major`);
    const end = L.bar * 16 + Math.max(...L.notes.map(([st, , len]) => st + len));
    assert.ok(end <= t.bars * 16, `line at bar ${L.bar + 1} ends inside the song`);
  }
  assert.ok(t.ribbits.length > 0 && t.ribbits.every(([b, s]) => b < t.bars && s < 16), "Kero's croaks sit inside the song");
});
