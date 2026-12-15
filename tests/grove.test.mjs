// The Grove: Atlas credits from defeated foes, Kero's power-ups, the free Day One bowl,
// developer mode's own wallet, and the Tide Noodles auto-collect in the engine.
import { test } from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const G = await import("../src/game/grove.js");
const L = await import("../src/game/levels.js");
const E = await import("../src/game/engine.js");

const DT = 1 / 30;

test("defeated foes bank as Atlas credits, 1 each, and buy bowls at 100", () => {
  store.clear();
  assert.equal(G.groveSave().credits, 0);
  assert.equal(G.bankCredits(60), 60);
  assert.equal(G.buy("tide"), false, "60 credits is not enough");
  G.bankCredits(45);
  assert.equal(G.groveSave().defeated, 105);
  assert.equal(G.buy("ladle"), false, "the Second Ladle needs the broth first");
  assert.equal(G.buy("tide"), true);
  assert.equal(G.groveSave().credits, 5);
  assert.equal(G.buy("tide"), false, "can't buy the same bowl twice");
  assert.ok(G.isOn("tide"));
});

test("power-ups add starting dew and toggle on and off", () => {
  store.clear();
  const lvl = L.campaignLevel(1);
  assert.equal(G.withPowerUps(lvl).startDew, lvl.startDew, "nothing owned yet");
  G.bankCredits(G.POWERUPS.broth.cost);
  assert.equal(G.buy("broth"), true);
  assert.equal(G.groveSave().credits, 0);
  assert.equal(G.withPowerUps(lvl).startDew, lvl.startDew + 25);
  G.bankCredits(100); G.buy("ladle");
  assert.equal(G.withPowerUps(lvl).startDew, lvl.startDew + 50, "the ladle stacks");
  G.setPowerUp("broth", false);
  assert.equal(G.withPowerUps(lvl).startDew, lvl.startDew + 25, "switched off bowls don't count");
  assert.equal(E.createState(G.withPowerUps(lvl)).dew, lvl.startDew + 25, "the engine starts with the boosted dew");
});

test("Kero introduces himself once, and never in developer mode", () => {
  store.clear();
  L.setDevMode(true);
  assert.equal(G.keroIntro(), false);
  L.setDevMode(false);
  assert.equal(G.keroIntro(), true);
  assert.equal(G.keroIntro(), false, "only once");
  assert.deepEqual(G.groveSave().owned, [], "the intro gives nothing away: the starter bowl is bought");
});

// ---- Integration: beating Day One always pays for Kero's starter bowl ----
// Plays the real Day One (tutorial played, or skipped at every step) to a win, then banks the
// run exactly as the game does and buys the Morning Dew Broth.
const TUTOR = ["leaf", "dew", "brace", "shoot", "rollback", "gameover", "recall", "done"];
function winDayOne(skipAt) {
  const st = E.createState(G.withPowerUps(L.campaignLevel(0)));
  E.startTutorial(st);
  for (let k = 0; k < 30 * 1200 && st.status === "playing"; k++) {
    const tu = st.tutorial;
    if (tu.step !== "over") {
      if (skipAt && tu.step === skipAt && tu.wait > 0.5) E.endTutorial(st);
      else if (tu.step === "leaf") E.plant(st, "leaf", 0, 0);
      else if (tu.step === "dew") { const d = st.drops.find((x) => !x.collecting); if (d) E.collectAt(st, d.x, d.y); }
      else if (tu.step === "brace") E.plant(st, "brace", 0, 1);
      else if (tu.step === "recall") E.recall(st, 0, 0);
    } else {
      // a strong player (plenty of dew, like the tutorial tests): this checks the credits a win pays,
      // not the level's balance. Tap every drop, keep every row defended.
      for (const d of st.drops) if (!d.collecting) E.collectAt(st, d.x, d.y);
      st.dew = Math.max(st.dew, 1000); st.readyAt = {};
      // (never right under a Muse: replanting a tile it is chewing would stall the row forever)
      for (let r = 0; r < 5; r++) for (const [type, c] of [["brace", 0], ["leaf", 1], ["brace", 2], ["brace", 3], ["root", 5]]) {
        if (!st.muses.some((m) => m.lane === r && m.x < 120 + (c + 2) * 100)) E.plant(st, type, r, c);
      }
    }
    E.update(st, DT);
  }
  return st;
}
for (const skip of [null, ...TUTOR]) {
  test(`beating Day One (${skip ? `tutorial skipped at "${skip}"` : "tutorial played"}) always earns enough for the starter bowl`, () => {
    store.clear();
    const st = winDayOne(skip);
    assert.equal(st.status, "won");
    assert.ok(st.stats.musesDropped >= G.POWERUPS.broth.cost, `${st.stats.musesDropped} Muses dropped`);
    const got = G.bankRun(st);
    assert.equal(got, st.stats.musesDropped);
    assert.equal(G.bankRun(st), 0, "a run is only banked once");
    assert.equal(G.keroIntro(), true, "Kero hops in");
    assert.ok(G.canBuy("broth"), `can afford the ${G.POWERUPS.broth.cost}-credit starter bowl with ${G.groveSave().credits}`);
    assert.equal(G.buy("broth"), true);
    assert.equal(E.createState(G.withPowerUps(L.campaignLevel(1))).dew, L.CAMPAIGN[1].startDew + 25);
  });
}

test("a Day One win can't earn less than the starter bowl costs: every Muse in it has to be dropped", () => {
  const st = E.createState(L.campaignLevel(0));
  assert.ok(st.totalMuses >= G.POWERUPS.broth.cost, `Day One has ${st.totalMuses} Muses`);
});

test("Magenta runs earn no credits", () => {
  store.clear();
  const st = E.createState(L.endlessLevel());
  st.gardener = true; st.time = 30; st.stats.musesDropped = 50;
  assert.equal(G.bankRun(st), 0);
  assert.equal(G.groveSave().credits, 0);
});

test("developer mode has 9999 credits to spend and leaves the real wallet alone", () => {
  store.clear();
  G.bankCredits(30);
  L.setDevMode(true);
  assert.equal(G.groveSave().credits, G.DEV_CREDITS);
  assert.equal(G.buy("tide"), true);
  assert.equal(G.groveSave().credits, G.DEV_CREDITS, "the developer wallet never runs dry");
  G.bankCredits(500);
  L.setDevMode(false);
  const s = G.groveSave();
  assert.equal(s.credits, 30, "real credits back when developer mode is off");
  assert.deepEqual(s.owned, [], "bowls bought in developer mode stay there");
});

// Run a level with no planting except Mongo Leaves, never tapping a drop.
function dewAfter(level, secs) {
  const st = E.createState(level);
  E.plant(st, "leaf", 0, 0); E.plant(st, "leaf", 1, 0);
  const start = st.stats.dewCollected;
  for (let k = 0; k < secs / DT; k++) E.update(st, DT);
  return { st, got: st.stats.dewCollected - start };
}

test("Tide Noodles collects dew by itself, quickly", () => {
  const lvl = L.campaignLevel(1);
  const plain = dewAfter(lvl, 20);
  const tide = dewAfter({ ...lvl, autoCollect: true }, 20);
  assert.ok(tide.got > plain.got, `auto-collect gathers more dew without tapping (${tide.got} vs ${plain.got})`);
  // a landed drop doesn't linger
  const waiting = tide.st.drops.filter((d) => !d.collecting && d.y >= d.restY && d.kind !== "watt");
  assert.ok(waiting.every((d) => 9 - d.life <= E.AUTO_COLLECT_DELAY + 0.1));
});

test("Tide Noodles waits while the Day One tutorial teaches tapping dew", () => {
  const st = E.createState({ ...L.campaignLevel(0), autoCollect: true });
  E.startTutorial(st);
  E.plant(st, "leaf", 0, 0);
  for (let k = 0; k < 3 / DT; k++) E.update(st, DT);
  assert.equal(st.tutorial.step, "dew", "the tutorial still waits for a tap");
  assert.ok(st.drops.some((d) => !d.collecting), "the drop stays for the player to tap");
});

test("Sprout Dumplings start the level with 1, 2 or 3 Brace Sprouts in the far left column", () => {
  store.clear();
  G.bankCredits(300);
  const braces = () => {
    const st = E.createState(G.withPowerUps(L.campaignLevel(1)));
    return st.grid.map((row) => row[0]?.type || null);
  };
  assert.deepEqual(braces(), [null, null, null, null, null]);
  G.buy("dumpling1"); assert.deepEqual(braces(), [null, null, "brace", null, null]);
  G.buy("dumpling2"); assert.deepEqual(braces(), [null, "brace", null, "brace", null]);
  G.buy("dumpling3"); assert.deepEqual(braces(), ["brace", null, "brace", null, "brace"]);
  G.setPowerUp("dumpling3", false); assert.equal(braces().filter(Boolean).length, 2);
  // the free Sprouts shoot like any other
  const st = E.createState(G.withPowerUps(L.campaignLevel(1)));
  assert.equal(st.stats.planted, 0, "they don't count as planted by you");
  // the Day One tutorial starts from an empty board
  const d1 = E.createState(G.withPowerUps(L.campaignLevel(0)));
  E.startTutorial(d1);
  assert.equal(d1.grid.flat().filter(Boolean).length, 0);
});

test("hard mode is bought in the Grove, scales every enemy up and pays double", () => {
  store.clear();
  const lvl = L.campaignLevel(1);
  assert.equal(G.withPowerUps(lvl).hard, undefined, "off until bought");
  G.bankCredits(100);
  assert.equal(G.buy("hard"), true);
  const hard = G.withPowerUps(lvl);
  assert.equal(hard.hard, true);
  assert.match(hard.label, /Hard mode/);
  const st = E.createState(hard), easy = E.createState(lvl);
  for (let k = 0; k < 40 / DT && (!st.muses.length || !easy.muses.length); k++) { E.update(st, DT); E.update(easy, DT); }
  const m = st.muses[0], e = easy.muses.find((x) => x.type === m.type) || easy.muses[0];
  assert.ok(m.big, "drawn bigger");
  assert.equal(m.maxHp, e.maxHp * E.HARD.hp);
  assert.equal(G.bankCredits(10, G.HARD_CREDITS), 20);
  assert.equal(G.groveSave().defeated, 110, "foes defeated still count once");
  G.setPowerUp("hard", false);
  assert.ok(!G.withPowerUps(lvl).hard, "switched off");
});

// ---- Golden skins: 500 for Mongo Leaf, 1000 for Brace Sprout, always gold ----
test("golden skins cost 500 and 1000, switch on and off, and change no level rules", async () => {
  store.clear();
  assert.equal(G.POWERUPS.goldLeaf.cost, 500);
  assert.equal(G.POWERUPS.goldBrace.cost, 1000);
  assert.deepEqual(G.goldSkinsOn(), []);
  G.bankCredits(1499);
  assert.equal(G.buy("goldLeaf"), true);
  assert.equal(G.buy("goldBrace"), false, "999 left is not enough for the Brace");
  G.bankCredits(1);
  assert.equal(G.buy("goldBrace"), true);
  assert.equal(G.groveSave().credits, 0);
  assert.deepEqual(G.goldSkinsOn().sort(), ["brace", "leaf"]);
  G.setPowerUp("goldLeaf", false);
  assert.deepEqual(G.goldSkinsOn(), ["brace"]);
  const lvl = L.campaignLevel(1);
  assert.equal(G.withPowerUps(lvl), lvl, "a skin alone doesn't touch the level");
});

test("under Magenta's pink tint the golden skin is drawn so it still comes out gold", async () => {
  const S = await import("../src/game/skins.js");
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  for (const hex of Object.values(S.GOLD).filter(Boolean)) {
    const seen = S.tinted(rgb(S.untint(hex, "light")).map((v) => v / 255), "light").map((v) => v * 255);
    const want = rgb(hex);
    // red and green (the gold) land within a few steps; blue may sit a little high where the screen can't go below 0
    assert.ok(Math.abs(seen[0] - want[0]) < 4 && Math.abs(seen[1] - want[1]) < 4, `${hex} -> ${seen.map(Math.round)}`);
    assert.ok(seen[0] > seen[2] && seen[1] > seen[2], `${hex} still reads as gold under the tint`);
  }
  S.setGoldSkins(["leaf"]);
  S.setTint("light");
  assert.notEqual(S.skinFor("leaf"), S.GOLD, "pre-shifted under the tint");
  S.setTint(null);
  assert.equal(S.skinFor("leaf"), S.GOLD);
  assert.equal(S.skinFor("brace"), undefined, "no skin: the plant's own green");
  S.setGoldSkins([]);
});
