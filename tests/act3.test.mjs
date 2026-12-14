// Act III "Always Connected": levels 11-13, played hands-off with Magenta the gardener. Run with: npm test
// Captcha Cactus stalls bots, Prompt Injectors forge orders unless a Checksum Clover is near,
// the Coalition's suggestions time out into "accepted", hallucinations can be dispelled or lit up,
// Dots split, and Magenta with a fair player (rejects bad suggestions, taps hallucinations,
// undoes forged orders) wins every level.
import { test } from "node:test";
import assert from "node:assert/strict";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");
const G = await import("../src/game/gardener.js");
const { PLANTS, MUSES } = await import("../src/game/config.js");
const DT = 1 / 30;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function sandbox(type, lane, plants, extra = {}) {
  const st = E.createState({ spawns: [{ t: 0, type }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, plants, act3: true, ...extra });
  E.update(st, DT);
  const m = st.muses[0];
  m.lane = lane; m.y = E.cellCenter(lane, 0).y;
  return { st, m };
}
const run = (st, secs, each = () => {}) => { for (let t = 0; t < secs && st.status === "playing"; t += DT) { each(); E.update(st, DT); } };
const idx = (id) => L.CAMPAIGN.findIndex((l) => l.id === id);

test("Act III has three Magenta levels after Act II, ending on the reveal", () => {
  const ids = ["smartgarden", "terms", "hallucination"];
  for (const id of ids) {
    const lv = L.campaignLevel(idx(id));
    assert.ok(lv.act3 && lv.magenta, `${id} is an Act III Magenta level`);
    for (const p of lv.plants) assert.ok(PLANTS[p], `${id} plant ${p} exists`);
    for (const s of lv.spawns) assert.ok(MUSES[s.type], `${id} enemy ${s.type} exists`);
  }
  assert.ok(idx("smartgarden") > idx("oracle"), "Act III comes after the Oracle");
  assert.equal(L.CAMPAIGN[idx("hallucination")].outro, "reveal");
});

test("a Captcha Cactus stalls a bot while it solves, then the bot eats on", () => {
  const { st, m } = sandbox("scraper", 2, ["captcha"]);
  E.plant(st, "captcha", 2, 3);
  const p = st.grid[2][3];
  let stalled = false;
  run(st, 30, () => { if (m.solving > 0) stalled = true; });
  assert.ok(stalled, "the bot stopped to solve the puzzle");
  assert.ok(p.hp < PLANTS.captcha.hp || !st.grid[2][3], "then it got to chewing");
  assert.ok(MUSES.scraper.bot && !MUSES.duet.bot, "scrapers are bots, the Duet is not");
});

test("a Prompt Injector forges an order, but not next to a Checksum Clover", () => {
  {
    const { st } = sandbox("injector", 1, ["leaf"]);
    E.plant(st, "leaf", 1, 2);
    run(st, 40, () => { st.events.length = 0; });
    assert.ok(st.forged.length >= 1, "a forged order reached Magenta");
  }
  {
    const { st } = sandbox("injector", 1, ["leaf", "clover"]);
    E.plant(st, "leaf", 1, 2); E.plant(st, "clover", 2, 2);
    let bounced = false;
    run(st, 40, () => { if (st.events.includes("checksum")) bounced = true; st.events.length = 0; });
    assert.equal(st.forged.length, 0, "no forged order got through");
    assert.ok(bounced, "the Clover bounced it");
  }
});

test("an unanswered suggestion is accepted when its timer runs out", () => {
  const st = E.createState(L.campaignLevel(idx("terms")));
  let auto = false;
  run(st, 60, () => { if (st.events.includes("autoAccept")) auto = true; st.events.length = 0; });
  assert.ok(auto, "Magenta accepted on her own");
  const st2 = E.createState(L.campaignLevel(idx("terms")));
  run(st2, 40, () => { if (st2.suggestion) E.answerSuggestion(st2, false); st2.events.length = 0; });
  assert.ok((st2.stats.rejected || 0) >= 1, "a suggestion can be rejected");
});

test("hallucinations can't be hurt, but a tap or Lantern Lichen dispels them", () => {
  const st = E.createState({ spawns: [{ t: 1e6, type: "scraper" }], checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, plants: ["leaf", "lichen"], act3: true });
  const m = E.spawnPhantom(st, 2);
  const hp = m.hp;
  run(st, 1);
  assert.ok(E.dispelAt(st, m.x, m.y), "a tap dispels it");
  assert.ok(m.gone && m.hp === hp, "it faded, untouched");
  const m2 = E.spawnPhantom(st, 4);
  E.plant(st, "lichen", 3, 0);
  m2.x = 900; // already on the board
  run(st, 0.5);
  assert.ok(m2.gone, "the Lichen's light shows it isn't real");
  assert.equal(E.musesLeft(st), 1, "hallucinations never count as enemies left (only the one real bot still to come)");
});

test("Dots split into three when they drop", () => {
  const { st, m } = sandbox("dots", 2, []);
  m.hp = 0;
  run(st, DT * 2);
  assert.equal(st.muses.filter((q) => q.type === "dot").length, 3);
});

// A fair game: Magenta plants on her own; the player rejects bad suggestions, taps hallucinations
// and undoes forged orders, as the UI lets them.
function fairPlay(id, seed) {
  const realRandom = Math.random;
  Math.random = seeded(seed);
  try {
    const st = E.createState(L.campaignLevel(idx(id))); st.gardener = true;
    let orders = { ...G.DEFAULT_ORDERS };
    while (st.status === "playing" && st.time < 500) {
      G.gardenerTick(st, orders, DT); E.update(st, DT);
      st.forged.length = 0; // undone
      if (st.suggestion && st.time - st.suggestion.at > 2) E.answerSuggestion(st, st.suggestion.good);
      for (const m of st.muses) if (m.phantom && !m.gone && m.x < 700) E.dispelAt(st, m.x, m.y);
      st.events.length = 0;
    }
    return st.status;
  } finally { Math.random = realRandom; }
}
for (const id of ["smartgarden", "terms", "hallucination"]) {
  test(`Magenta and a fair player win ${id}`, () => {
    const wins = [1, 2, 3].filter((s) => fairPlay(id, s) === "won").length;
    assert.ok(wins >= 2, `won ${wins}/3 seeded games`);
  });
}

// ---- Level 14 "Consensus": Air-Gap Hedges, hand planting, the meeting ----
test("an Air-Gap Hedge only goes in a first column, and its lane is yours alone", () => {
  const st = E.createState(L.campaignLevel(idx("consensus"))); st.gardener = true;
  assert.ok(!E.plant(st, "airgap", 2, 3), "not past the first column");
  assert.ok(E.plant(st, "airgap", 2, 0) && E.airGapped(st, 2));
  assert.ok(E.handPlantOk(st, "brace", 2, 4) && !E.handPlantOk(st, "brace", 1, 4), "by hand only in the air-gapped lane");
  st.dew = 5000;
  run(st, 30, () => { G.gardenerTick(st, G.DEFAULT_ORDERS, DT); st.events.length = 0; });
  assert.ok(st.grid[2].every((p) => !p || p.type === "airgap"), "Magenta never plants there");
  assert.ok(st.grid.every((row) => !row[0] || row[0].type === "airgap"), "and keeps first columns free for hedges");
});

test("no forged order gets through from an air-gapped lane", () => {
  const { st } = sandbox("injector", 1, ["leaf", "airgap"], { handPlant: true });
  E.plant(st, "airgap", 1, 0); E.plant(st, "leaf", 1, 2);
  run(st, 40, () => { st.events.length = 0; });
  assert.equal(st.forged.length, 0);
});

test("halfway through level 14 Magenta takes a meeting and plants nothing", () => {
  const st = E.createState(L.campaignLevel(idx("consensus"))); st.gardener = true;
  assert.ok(st.meeting && st.meeting.length > 0, "level 14 has a meeting");
  st.meeting = { t: 8, length: 8, phase: "pending" }; // earlier than in the level, so no game can be lost before it
  const mt = st.meeting;
  run(st, mt.t + 0.5, () => { G.gardenerTick(st, G.DEFAULT_ORDERS, DT); st.events.length = 0; });
  assert.ok(E.meetingOn(st));
  const before = st.stats.planted; st.dew = 5000;
  run(st, mt.length - 1, () => { G.gardenerTick(st, G.DEFAULT_ORDERS, DT); st.events.length = 0; });
  assert.equal(st.stats.planted, before, "nothing planted during the meeting");
  run(st, 2, () => { G.gardenerTick(st, G.DEFAULT_ORDERS, DT); st.events.length = 0; });
  assert.ok(!E.meetingOn(st), "and then it's back");
});

// the player air-gaps the top and bottom lanes and runs them by hand
function handPlay(st, gaps) {
  const ok = (t, r, c) => E.handPlantOk(st, t, r, c) && E.plant(st, t, r, c);
  for (const r of gaps) if (!E.airGapped(st, r)) { ok("airgap", r, 0); return; }
  for (const r of gaps) {
    const row = st.grid[r], foes = st.muses.filter((m) => m.lane === r && !m.phantom && E.targetable(m));
    const has = (t) => row.filter((p) => p?.type === t).length;
    if (!has("leaf") && ok("leaf", r, 1)) return;
    if (foes.length >= 2 && E.cooldownLeft(st, "nettle") <= 0) { for (let c = 2; c < 6; c++) if (ok("nettle", r, c)) return; }
    if (has("brace") < 3) { for (let c = 2; c < 6; c++) if (ok("brace", r, c)) return; }
    if (foes.length && !has("captcha")) { if (ok("captcha", r, 6)) return; }
  }
}
test("Magenta and a fair player who runs two lanes by hand win consensus", () => {
  let wins = 0;
  for (const seed of [1, 2, 3]) {
    const realRandom = Math.random; Math.random = seeded(seed);
    try {
      const st = E.createState(L.campaignLevel(idx("consensus"))); st.gardener = true;
      let next = 0;
      while (st.status === "playing" && st.time < 500) {
        G.gardenerTick(st, G.DEFAULT_ORDERS, DT); E.update(st, DT);
        st.forged.length = 0;
        if (st.suggestion && st.time - st.suggestion.at > 2) E.answerSuggestion(st, st.suggestion.good);
        for (const m of st.muses) if (m.phantom && !m.gone && m.x < 700) E.dispelAt(st, m.x, m.y);
        if (st.time > next) { next = st.time + 1.5; handPlay(st, [0, 4]); }
        st.events.length = 0;
      }
      if (st.status === "won") wins++;
    } finally { Math.random = realRandom; }
  }
  assert.ok(wins >= 2, `won ${wins}/3 seeded games`);
});

// ---- Level 15 "The Singularity": Reboot Rose, Spawnlings, the finishing move ----
test("a Reboot Rose frees captured Muses to fight for the Grove and wakes up taken-over plants", () => {
  const { st, m } = sandbox("amuse", 2, ["reboot", "brace"], { handPlant: true, sync: 0.9 });
  m.x = E.cellCenter(2, 4).x + 20;
  E.plant(st, "brace", 1, 3); st.grid[1][3].hijacked = 10;
  assert.ok(E.handPlantOk(st, "reboot", 2, 4), "a Reboot Rose can be planted by hand anywhere");
  E.plant(st, "reboot", 2, 4);
  const syncBefore = E.syncLevel(st);
  run(st, 1.5);
  assert.ok(st.allies.some((a) => a.type === "muse"), "the Muse now fights for the Grove");
  assert.ok(!st.muses.includes(m), "and has left the hive's side");
  assert.equal(st.grid[1][3].hijacked, 0, "the taken-over Brace Sprout works again");
  assert.ok(E.syncLevel(st) < syncBefore, "and Sync came down");
});

test("every Spawnling dropped lowers Sync", () => {
  const { st, m } = sandbox("spawnling", 2, [], { sync: 0.9 });
  const before = E.syncLevel(st);
  m.hp = 0; run(st, DT * 2);
  assert.ok(Math.abs(E.syncLevel(st) - (before - MUSES.spawnling.unsync)) < 1e-9);
});

test("the Singularity holds on at its last sliver until it is disconnected", () => {
  const { st, m } = sandbox("singularity", 2, [], { sync: 0.9 });
  assert.ok(!E.disconnect(st), "not while it's strong");
  m.hp = 1; run(st, DT * 2);
  assert.ok(st.muses.includes(m) && m.hp > 0, "damage alone doesn't finish it");
  assert.ok(E.finisherReady(st));
  assert.ok(E.disconnect(st)); run(st, DT * 2);
  assert.ok(!st.muses.includes(m), "disconnected");
  assert.equal(E.syncLevel(st), 0, "and Magenta is free");
});

test("Magenta and a fair player (Reboot Roses, then disconnect) win the Singularity", () => {
  let wins = 0;
  for (const seed of [1, 3, 4]) {
    const realRandom = Math.random; Math.random = seeded(seed);
    try {
      const st = E.createState(L.campaignLevel(idx("singularity"))); st.gardener = true;
      let next = 0;
      while (st.status === "playing" && st.time < 500) {
        G.gardenerTick(st, G.DEFAULT_ORDERS, DT); E.update(st, DT);
        st.forged.length = 0;
        for (const m of st.muses) if (m.phantom && !m.gone && m.x < 700) E.dispelAt(st, m.x, m.y);
        if (st.time > next) { next = st.time + 1.5; rose(st); }
        if (E.finisherReady(st)) E.disconnect(st);
        st.events.length = 0;
      }
      if (st.status === "won") wins++;
    } finally { Math.random = realRandom; }
  }
  assert.ok(wins >= 2, `won ${wins}/3 seeded games`);
});
// a Reboot Rose wherever the hive's crowd (or its captives) is thickest
function rose(st) {
  if (E.cooldownLeft(st, "reboot") > 0 || st.dew < PLANTS.reboot.cost) return;
  let best = null;
  for (const m of st.muses) {
    if (m.phantom || !E.targetable(m)) continue;
    const c = Math.floor((m.x - 110) / 92); if (c < 1 || c > 8) continue;
    const n = st.muses.filter((x) => !x.phantom && Math.abs(x.lane - m.lane) <= 1 && Math.abs(x.x - m.x) < 120).length + (m.type === "singularity" ? 2 : 0)
      + st.grid.flat().filter((p) => p && p.hijacked > 0 && Math.abs(p.r - m.lane) <= 1 && Math.abs(p.x - m.x) < 140).length * 2;
    if (!best || n > best.n) best = { n, r: m.lane, c: Math.max(0, c - 1) };
  }
  if (best && best.n >= 3) for (let c = best.c; c >= 0; c--) if (E.handPlantOk(st, "reboot", best.r, c) && E.plant(st, "reboot", best.r, c)) return;
}
