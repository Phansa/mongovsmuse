// Dialogue integration tests. Run with: npm test
// Every word a character says: campaign cutscenes, the side characters' banter beside the board,
// the new plant / new enemy demos, the Day One tutorial, boss taunts and the level 10 ally portraits.
// They check that each scene plays start to finish with tap-through, that every speaker is a known
// character standing on the stage, that the plants, enemies and numbers the lines mention match
// the game, that descriptions of how a character looks match its art (the Act II cutscene once
// called the cobalt Tusker "gunmetal with red eyes"), and that banter fires for real game events.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const { CUTSCENES, NAMES, CUTSCENE_SKY, CUTSCENE_GRAY } = await import("../src/game/cutscenes.js");
const { SPEAKER_ACTORS, OFFSTAGE, isTalking, pressLine, TYPE_MS, READ_PAUSE_MS } = await import("../src/game/dialogue.js");
const Q = await import("../src/game/quotes.js");
const { DEMOS } = await import("../src/game/demos.js");
const { TUTORIAL } = await import("../src/game/tutorial.js");
const { EMOTIONS } = await import("../src/game/stings.js");
const { PLANTS, MUSES } = await import("../src/game/config.js");
const { MAGENTA_MOODS } = await import("../src/game/sprites.js");
const E = await import("../src/game/engine.js");
const L = await import("../src/game/levels.js");

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const ENGINE_SRC = src("game/engine.js");
const SPRITES_SRC = src("game/sprites.js");
const DT = 1 / 30;
const where = (scene, i) => `${scene} line ${i + 1}`;

// Every scene the campaign plays, in order, with the level it belongs to.
const SCENES = L.CAMPAIGN.flatMap((lv, li) => [lv.intro, lv.outro].filter(Boolean).map((id) => ({ id, lv, li })));

// ---------------------------------------------------------------- cutscenes: structure

test("every level's cutscenes exist, and every cutscene belongs to a level", () => {
  for (const { id, lv } of SCENES) assert.ok(CUTSCENES[id]?.length, `level "${lv.id}" plays a missing cutscene "${id}"`);
  const used = new Set(SCENES.map((s) => s.id));
  for (const id of Object.keys(CUTSCENES)) assert.ok(used.has(id), `cutscene "${id}" is never played`);
});

test("Act II cutscenes have a smoggy sky and a grey level; Act I ones have neither", () => {
  for (const { id, lv } of SCENES) {
    const act2 = lv.act === 2;
    assert.equal(id in CUTSCENE_SKY, act2, `${id}: CUTSCENE_SKY entry`);
    assert.equal(id in CUTSCENE_GRAY, act2, `${id}: CUTSCENE_GRAY entry`);
  }
});

const ACTORS = ["mongo", "architect", "scout1", "scout2", "mega1", "tusker1", "tusker2", "auditor", "oracle", "duet1", "dots1", "hoodie", "magenta"];
// Act III: the Coalition can be shown with the hive in its eyes
const HIVE_ACTORS = ["scout1", "scout2", "duet1", "dots1"];
const BEAT_KEYS = ["who", "text", "sting", "set", "smog", "sky", "gray", "orb"];
const ARCHITECT_FORMS = ["gardener", "overseer", "golden"];

test("every line has a known speaker, real text, a real sting and valid stage directions", () => {
  for (const [scene, beats] of Object.entries(CUTSCENES)) {
    beats.forEach((b, i) => {
      const at = where(scene, i);
      for (const k of Object.keys(b)) assert.ok(BEAT_KEYS.includes(k), `${at}: unknown field "${k}"`);
      assert.ok(b.who in NAMES, `${at}: unknown speaker "${b.who}"`);
      assert.equal(typeof b.text, "string", `${at}: no text`);
      assert.ok(b.text.trim().length > 1, `${at}: empty line`);
      assert.equal(b.text, b.text.trim(), `${at}: stray spaces at the ends`);
      assert.ok(!/\s{2,}/.test(b.text), `${at}: double space`);
      assert.ok(/[.!?…)"]$/.test(b.text), `${at}: line doesn't end with punctuation: "${b.text.slice(-20)}"`);
      assert.ok(!/undefined|NaN|\{\w+\}|TODO/.test(b.text), `${at}: placeholder text`);
      if (b.sting !== undefined) assert.ok(EMOTIONS[b.sting], `${at}: unknown sting "${b.sting}"`);
      if (b.orb) assert.equal(b.who, "oracle", `${at}: only the Oracle's orb can blaze`);
      for (const k of ["smog", "sky", "gray"]) if (b[k] !== undefined) assert.ok(b[k] >= 0 && b[k] <= 1, `${at}: ${k} out of 0-1`);
      for (const [actor, d] of Object.entries(b.set || {})) {
        assert.ok(ACTORS.includes(actor), `${at}: unknown actor "${actor}"`);
        if (d.x !== undefined) assert.ok(d.x >= 0 && d.x <= 960, `${at}: ${actor} off the 960px stage`);
        if (d.sync !== undefined) assert.ok(actor === "magenta" && d.sync >= 0 && d.sync <= 1, `${at}: only Magenta has a sync (0-1), not ${actor}`);
        if (d.form === undefined) continue;
        if (actor === "magenta") { assert.ok(MAGENTA_MOODS.includes(d.form), `${at}: Magenta has no "${d.form}" face`); continue; }
        if (actor === "architect") assert.ok(ARCHITECT_FORMS.includes(d.form), `${at}: architect form "${d.form}"`);
        else if (actor.startsWith("tusker")) assert.ok(MUSES[d.form], `${at}: ${actor} form "${d.form}" has no art`);
        else if (HIVE_ACTORS.includes(actor)) assert.equal(d.form, "hive", `${at}: ${actor} form "${d.form}"`);
        else assert.fail(`${at}: ${actor} can't change form`);
      }
    });
  }
});

// Plays a cutscene the way the player does: tap while it types, tap again too soon, wait, tap.
// Tracks who is on the stage, so each speaker can be checked to be standing there.
function playCutscene(scene, onLine = () => {}) {
  const beats = CUTSCENES[scene];
  const stage = {};
  let i = 0, now = 0, presses = 0;
  for (;;) {
    const b = beats[i];
    for (const [actor, d] of Object.entries(b.set || {})) {
      const a = (stage[actor] ??= { show: false, form: d.form || (actor.startsWith("tusker") ? "tusker" : "gardener") });
      if (d.show !== undefined) a.show = d.show;
      if (d.form) a.form = d.form;
    }
    onLine(b, i, stage);
    // the first press while it types shows the whole line
    let shown = Math.min(b.text.length, 3), fullAt = 0;
    assert.equal(pressLine({ text: b.text, shown, fullAt, now, last: i === beats.length - 1 }), "finish", `${where(scene, i)}: first press should finish the line`);
    shown = b.text.length; fullAt = now; presses++;
    // a double tap doesn't skip the line it just finished
    now += 120;
    assert.equal(pressLine({ text: b.text, shown, fullAt, now, last: i === beats.length - 1 }), "wait", `${where(scene, i)}: a quick second tap skipped the line`);
    now += READ_PAUSE_MS;
    const what = pressLine({ text: b.text, shown, fullAt, now, last: i === beats.length - 1 });
    presses++;
    if (what === "end") return { presses, stage };
    assert.equal(what, "next", `${where(scene, i)}: second press should move on`);
    i++;
    assert.ok(i < beats.length, `${scene}: ran past its last line`);
  }
}

test("each cutscene plays start to finish: first press finishes a line, the second moves on", () => {
  for (const scene of Object.keys(CUTSCENES)) {
    const { presses } = playCutscene(scene);
    assert.equal(presses, CUTSCENES[scene].length * 2, `${scene}: two presses per line`);
  }
});

test("a line left to type out on its own moves on with one press", () => {
  const b = CUTSCENES.prologue[0];
  let shown = 0, t = 0;
  while (shown < b.text.length) { shown++; t += TYPE_MS; }
  assert.equal(pressLine({ text: b.text, shown, fullAt: t, now: t + 2000, last: false }), "next");
  // ...but not in the split second after the last letter appears
  assert.equal(pressLine({ text: b.text, shown, fullAt: t, now: t + 50, last: false }), "wait");
  // and once a press has moved on, more presses do nothing until the next line is on screen
  assert.equal(pressLine({ text: b.text, shown, fullAt: Infinity, now: t + 5000, last: false }), "wait");
});

test("every speaker is standing on the stage, in the right form, when they talk", () => {
  for (const scene of Object.keys(CUTSCENES)) {
    playCutscene(scene, (b, i, stage) => {
      if (OFFSTAGE.includes(b.who)) return;
      const actors = ACTORS.filter((a) => isTalking(b.who, a));
      assert.ok(actors.length, `${where(scene, i)}: no actor plays "${b.who}"`);
      const on = actors.filter((a) => stage[a]?.show);
      assert.ok(on.length, `${where(scene, i)}: ${NAMES[b.who]} talks but isn't on stage`);
      for (const a of on) {
        const form = stage[a].form;
        if (b.who === "overseer") assert.ok(form === "overseer" || form === "golden", `${where(scene, i)}: the Overseer talks as the ${form}`);
        if (["belcher", "drone", "spare"].includes(b.who)) assert.equal(form, b.who, `${where(scene, i)}: ${NAMES[b.who]} talks as a ${form}`);
        if (b.who === "tusker") assert.ok(MUSES[form]?.tusker && !["belcher", "spare", "rampage"].includes(form), `${where(scene, i)}: a plain Tusker talks as a ${form}`);
      }
    });
  }
});

test("every speaker who has an actor maps to one in the cutscene player", () => {
  for (const [who, actors] of Object.entries(SPEAKER_ACTORS)) {
    assert.ok(who in NAMES, `SPEAKER_ACTORS has unknown speaker "${who}"`);
    for (const a of actors) assert.ok(ACTORS.includes(a), `${who} -> unknown actor ${a}`);
  }
  for (const who of Object.keys(NAMES)) {
    if (OFFSTAGE.includes(who)) continue;
    assert.ok(ACTORS.some((a) => isTalking(who, a)), `speaker "${who}" has no actor`);
  }
});

// ---------------------------------------------------------------- what the lines mention

const PLANT_NAMES = Object.entries(PLANTS).map(([k, p]) => [k, p.name]);
const plantsNamedIn = (text) => PLANT_NAMES.filter(([, n]) => new RegExp(`\\b${n}s?\\b`).test(text)).map(([k]) => k);
// Plants the player has met by a level: everything any level so far could plant, plus unlocks.
// A Grove Node has no card: it comes from hacking a server rack.
const plantsBy = (li) => new Set(L.CAMPAIGN.slice(0, li + 1).flatMap((l) => [...l.plants, ...(l.unlocks || []), ...((l.blocked || []).some((b) => b.kind === "rack") ? ["node"] : [])]));

test("cutscenes only name plants the player has met, and 'New plant!' lines name exactly the level's unlocks", () => {
  for (const { id, lv, li } of SCENES) {
    const met = plantsBy(li);
    const announced = new Set(), introduced = new Set();
    CUTSCENES[id].forEach((b, i) => {
      for (const k of plantsNamedIn(b.text)) assert.ok(met.has(k), `${where(id, i)}: names ${PLANTS[k].name}, which level ${li + 1} doesn't have yet`);
      if (!/^New plants?!/.test(b.text)) return;
      for (const k of plantsNamedIn(b.text)) announced.add(k);
      // a plant that opens a sentence of a "New plant!" line is being introduced (others may just be mentioned)
      for (const sentence of b.text.replace(/^New plants?!\s*/, "").split(/(?<=[.!?])\s+/))
        for (const k of plantsNamedIn(sentence)) if (sentence.startsWith(PLANTS[k].name)) introduced.add(k);
    });
    if (id !== lv.intro) continue;
    const unlocks = lv.unlocks || [];
    for (const k of unlocks) assert.ok(announced.has(k), `level ${li + 1} unlocks ${PLANTS[k].name} but its intro never announces it`);
    for (const k of introduced) assert.ok(unlocks.includes(k), `level ${li + 1}'s intro introduces ${PLANTS[k].name} as new, but the level doesn't unlock it`);
    if (unlocks.length) assert.equal(lv.plants.filter((k) => unlocks.includes(k)).length, unlocks.length, `level ${li + 1} unlocks plants it doesn't let you plant`);
  }
});

// "Smog is at 25%", "every plant is down to 75% power", "half power" must match the level's smog.
function checkSmogNumbers(text, smog, at) {
  for (const m of text.matchAll(/Smog(?: is|'s)?(?: at)? (\d+)%/gi)) assert.equal(+m[1], Math.round(smog * 100), `${at}: says smog ${m[1]}%, the level has ${smog * 100}%`);
  const power = Math.round((1 - smog) * 100);
  for (const m of text.matchAll(/(\d+)% power/g)) assert.equal(+m[1], power, `${at}: says ${m[1]}% power, smog ${smog * 100}% leaves ${power}%`);
  if (/\bhalf power\b/.test(text)) assert.equal(power, 50, `${at}: says half power at ${smog * 100}% smog`);
  if (/\bquarter power\b/.test(text)) assert.equal(power, 25, `${at}: says a quarter power at ${smog * 100}% smog`);
}

test("smog and power numbers in cutscenes and demos match the level", () => {
  for (const { id, lv } of SCENES) {
    if (lv.act !== 2) continue;
    // the ending clears the sky, so only the intro has to agree with the level's smog
    if (id === lv.intro) CUTSCENES[id].forEach((b, i) => checkSmogNumbers(b.text, lv.smog, where(id, i)));
  }
  for (const [id, d] of Object.entries(DEMOS)) checkSmogNumbers(d.text, d.smog || 0, `demo ${id}`);
  for (const lv of L.CAMPAIGN) for (const id of lv.demos || []) {
    if (DEMOS[id].smog !== undefined) assert.equal(DEMOS[id].smog, lv.smog, `demo ${id} shows ${DEMOS[id].smog * 100}% smog before a ${lv.smog * 100}% level`);
  }
});

test("costs in dialogue match the game", () => {
  const all = [
    ...Object.entries(CUTSCENES).flatMap(([s, bs]) => bs.map((b, i) => [where(s, i), b.text])),
    ...Object.entries(DEMOS).map(([id, d]) => [`demo ${id}`, d.text]),
  ];
  for (const [at, text] of all) {
    for (const m of text.matchAll(/(?:spend|costs?|save up|for) ⚡?(\d+) Watts/gi)) {
      const named = plantsNamedIn(text);
      const n = +m[1];
      const ok = n === E.HACK_COST || named.some((k) => PLANTS[k].wattCost === n);
      assert.ok(ok, `${at}: ${n} Watts doesn't match any Watt cost it talks about`);
    }
    for (const m of text.matchAll(/⚡(\d+)/g)) assert.ok([E.HACK_COST, ...Object.values(PLANTS).map((p) => p.wattCost)].includes(+m[1]), `${at}: ⚡${m[1]} isn't a real cost`);
  }
});

// ---------------------------------------------------------------- how characters look

// Colour words and the colours they fit (hue in degrees, saturation and lightness 0-1).
const COLOUR_WORDS = {
  red: ({ h, s }) => (h < 15 || h >= 345) && s > 0.4,
  crimson: ({ h, s }) => (h < 15 || h >= 335) && s > 0.4,
  orange: ({ h, s }) => h >= 12 && h < 42 && s > 0.4,
  amber: ({ h, s }) => h >= 28 && h < 52 && s > 0.4,
  gold: ({ h, s }) => h >= 38 && h < 62 && s > 0.35,
  yellow: ({ h, s }) => h >= 45 && h < 68 && s > 0.4,
  green: ({ h, s }) => h >= 70 && h < 170 && s > 0.3,
  blue: ({ h, s }) => h >= 195 && h < 255 && s > 0.3,
  cobalt: ({ h, s }) => h >= 205 && h < 240 && s > 0.4,
  purple: ({ h, s }) => h >= 255 && h < 300 && s > 0.25,
  violet: ({ h, s }) => h >= 255 && h < 300 && s > 0.25,
  pink: ({ h, s }) => h >= 300 && h < 350 && s > 0.4,
  grey: ({ s }) => s < 0.25,
  silver: ({ s, l }) => s < 0.3 && l > 0.6,
  steel: ({ s, l }) => s < 0.3 && l > 0.25 && l < 0.75,
  gunmetal: ({ s, l }) => s < 0.25 && l < 0.45,
  black: ({ l }) => l < 0.15,
  white: ({ s, l }) => l > 0.88 && s < 0.4,
  brown: ({ h, l }) => h >= 10 && h < 45 && l < 0.45,
};
const WORD_ALIASES = { gray: "grey", golden: "gold", magenta: "pink", navy: "blue", scarlet: "red" };

function hsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}
const hex = (c) => { const x = c.replace("#", ""); const f = x.length === 3 ? [...x].map((k) => k + k).join("") : x; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)); };
function coloursIn(text) {
  const out = [];
  for (const m of text.matchAll(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi)) out.push(hex(m[0]));
  for (const m of text.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) out.push([+m[1], +m[2], +m[3]]);
  for (const m of text.matchAll(/"(\d{1,3}),\s?(\d{1,3}),\s?(\d{1,3})"/g)) out.push([+m[1], +m[2], +m[3]]);
  return out;
}
// The body of a drawing function in sprites.js.
function spriteBody(fn) {
  const start = SPRITES_SRC.search(new RegExp(`^(export )?function ${fn}\\(`, "m"));
  assert.ok(start >= 0, `sprites.js has no ${fn}`);
  const rest = SPRITES_SRC.slice(start + 1);
  const end = rest.search(/^(export )?(function|const) /m);
  // health bars aren't part of how a character looks
  return (end < 0 ? rest : rest.slice(0, end)).split("\n").filter((l) => !/maxHp/.test(l)).join("\n");
}
// Each character the dialogue describes: the names it goes by, and where its art comes from.
const CHARACTERS = [
  // drawTusker also draws the Belcher's and the Hot Spare's gear (orange embers, red rack lights),
  // so plain Tuskers go by their own palette in config.js
  { id: "tusker", names: /\bTuskers?\b|machine-elephants?/, types: ["tusker", "calf", "bull"], sprites: [] },
  { id: "belcher", names: /Smog Belchers?/, types: ["belcher"], sprites: ["drawTusker"] },
  { id: "spare", names: /Hot Spares?/, types: ["spare"], sprites: ["drawTusker"] },
  { id: "drone", names: /Lock Drones?/, types: ["drone"], sprites: ["drawLockDrone"] },
  { id: "auditor", names: /Licence Auditors?/, types: ["auditor"], sprites: ["drawAuditor"] },
  { id: "oracle", names: /\bOracle\b|robed figure/, types: ["oracle"], sprites: ["drawOracle"] },
  { id: "overseer", names: /\bOverseer\b/, types: ["overseer"], sprites: ["drawMuse", "drawPowerAura", "drawOverseerGear"] },
  { id: "architect", names: /\bArchitect\b|Head Gardener/, types: ["overseer"], sprites: ["drawArchitect", "drawStrawHat", "drawMuse", "drawPowerAura"] },
  { id: "muse", names: /\bMuses?\b|\bRecruits?\b|\bMergers?\b/, types: ["muse", "mega", "scout", "merger", "splinter"], sprites: ["drawMuse", "drawAllyMuse"] },
  { id: "mongo", names: /\bMongo\b(?! Leaf| Labs)/, types: [], sprites: ["drawLeafPlant", "drawMongoFace"] },
  // Act III
  { id: "scraper", names: /\bScrapers?\b|Deep Crawlers?/, types: ["scraper", "crawler"], sprites: ["drawScraperBot"] },
  { id: "injector", names: /Prompt Injectors?/, types: ["injector"], sprites: ["drawInjector"] },
  { id: "duet", names: /\bDuets?\b/, types: ["duet"], sprites: ["drawDuetSinger"] },
  { id: "dots", names: /\bDots\b/, types: ["dots", "dot"], sprites: ["drawDotsSwarm"] },
];
for (const c of CHARACTERS) {
  c.colours = [
    ...c.types.flatMap((t) => [MUSES[t].color, MUSES[t].dark, MUSES[t].neon].map(hex)),
    ...c.sprites.flatMap((fn) => coloursIn(spriteBody(fn))),
  ].map(hsl);
}
const SPEAKER_CHARACTER = { duet: "duet", dots: "dots", tusker: "tusker", belcher: "belcher", spare: "spare", drone: "drone", auditor: "auditor", oracle: "oracle", overseer: "overseer", architect: "architect", scout: "muse", mongo: "mongo" };

// Splits a line into sentences and works out who each one describes: whoever it names last,
// or (for a sentence like "Cobalt plates, steel-grey trunk.") whoever the line named before it,
// or else the speaker describing themselves.
function describedIn(text, speaker) {
  const out = [];
  let last = null;
  for (const sentence of text.split(/(?<=[.!?:])\s+/)) {
    let best = null, at = -1;
    for (const c of CHARACTERS) for (const m of sentence.matchAll(new RegExp(c.names, "g"))) if (m.index >= at) { at = m.index; best = c; }
    if (best) last = best;
    const who = best || last || CHARACTERS.find((c) => c.id === SPEAKER_CHARACTER[speaker]);
    if (who) out.push({ sentence, who });
  }
  return out;
}
function checkLooks(text, speaker, at) {
  for (const { sentence, who } of describedIn(text, speaker)) {
    for (const m of sentence.toLowerCase().matchAll(/\b([a-z]+)(?=[\s-])/g)) {
      const word = WORD_ALIASES[m[1]] || m[1];
      const fits = COLOUR_WORDS[word];
      if (!fits) continue;
      assert.ok(who.colours.some(fits), `${at}: calls the ${who.id} "${m[1]}", but its art has no ${word} (${sentence})`);
    }
  }
}

test("descriptions of how characters look match their art", () => {
  for (const [scene, beats] of Object.entries(CUTSCENES)) beats.forEach((b, i) => checkLooks(b.text, b.who, where(scene, i)));
  for (const [id, d] of Object.entries(DEMOS)) checkLooks(d.text, null, `demo ${id}`);
});

test("the look checker catches the old Tusker description", () => {
  assert.throws(() => checkLooks("Out of the haze stomps a Tusker, one of Monolith's machine-elephants. Gunmetal plates, red eyes.", "narrator", "old"), /red/);
  assert.throws(() => checkLooks("A Lock Drone buzzes in, one green eye glowing.", "narrator", "drone"), /green/);
  checkLooks("A Tusker. Cobalt plates, steel-grey trunk, cold silver eyes.", "narrator", "new");
});

// ---------------------------------------------------------------- banter beside the board

const EMITTED = new Set([...ENGINE_SRC.matchAll(/events\.push\(([^)]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((x) => x[1])));

test("every banter event is one the engine really sends", () => {
  for (const [table, events] of [["MONGO_EVENTS", Q.MONGO_EVENTS], ["MUSE_EVENTS", Q.MUSE_EVENTS], ["TUSKER_EVENTS", Q.TUSKER_EVENTS]]) {
    for (const [e, lines] of Object.entries(events)) {
      assert.ok(EMITTED.has(e), `${table}.${e}: the engine never sends "${e}", so these lines can't be said`);
      assert.ok(lines.length > 0, `${table}.${e}: no lines`);
    }
  }
});

test("banter lines are real text, and each act's foe stays in character", () => {
  const all = {
    MONGO_LINES: Q.MONGO_LINES, MUSE_LINES: Q.MUSE_LINES, TUSKER_LINES: Q.TUSKER_LINES,
    ...Object.fromEntries(Object.entries(Q.MONGO_EVENTS).map(([k, v]) => [`MONGO_EVENTS.${k}`, v])),
    ...Object.fromEntries(Object.entries(Q.MUSE_EVENTS).map(([k, v]) => [`MUSE_EVENTS.${k}`, v])),
    ...Object.fromEntries(Object.entries(Q.TUSKER_EVENTS).map(([k, v]) => [`TUSKER_EVENTS.${k}`, v])),
    ...Object.fromEntries(Object.entries(Q.ROOT_LINES).map(([k, v]) => [`ROOT_LINES.${k}`, v])),
    ...Object.fromEntries(Object.entries(Q.FOE_DEFEAT).map(([k, v]) => [`FOE_DEFEAT.${k}`, v])),
  };
  for (const [name, lines] of Object.entries(all)) {
    assert.equal(new Set(lines).size, lines.length, `${name}: repeated line`);
    for (const l of lines) assert.ok(typeof l === "string" && l.trim().length > 1 && l === l.trim(), `${name}: bad line "${l}"`);
  }
  // Act I Muses (also every other mode) never talk about Act II things, and Tuskers never sound like Muses
  const act1Foe = [...Q.MUSE_LINES, ...Object.values(Q.MUSE_EVENTS).flat(), ...Q.FOE_DEFEAT.muse, ...Q.ROOT_LINES.muse];
  for (const l of act1Foe) assert.ok(!/Tusker|Monolith|smog|Watt/i.test(l), `Act I line mentions Act II: "${l}"`);
  const act2Foe = [...Q.TUSKER_LINES, ...Object.values(Q.TUSKER_EVENTS).flat(), ...Q.FOE_DEFEAT.tusker, ...Q.ROOT_LINES.tusker];
  for (const l of act2Foe) assert.ok(!/\bMuses?\b|enterprise scale|synergy/i.test(l), `Tusker line sounds like a Muse: "${l}"`);
  // Mongo's everyday lines play in every mode, so they can't name either act's foe
  for (const l of [...Q.MONGO_LINES, ...Q.MONGO_EVENTS.rollback, ...Q.MONGO_EVENTS.failover, ...Q.MONGO_EVENTS.calm, ...Q.MONGO_EVENTS.won])
    assert.ok(!/Tusker|Muse|smog|Watt/i.test(l), `Mongo's all-mode line names one act's foe: "${l}"`);
});

test("banter goes to the right side and the right act", () => {
  assert.equal(Q.banterFor("rollback", false).who, "mongo");
  assert.equal(Q.banterFor("rollback", true).who, "mongo");
  assert.equal(Q.banterFor("lost", false).lines, Q.MUSE_EVENTS.lost);
  assert.equal(Q.banterFor("lost", true).lines, Q.TUSKER_EVENTS.lost);
  assert.equal(Q.banterFor("warning", true).lines, Q.TUSKER_EVENTS.warning);
  assert.equal(Q.banterFor("surge", false).lines, Q.MUSE_LINES);
  assert.equal(Q.banterFor("surge", true).lines, Q.TUSKER_LINES);
  assert.equal(Q.banterFor("lock", false), null, "a Muse never talks about Lock Drones");
  assert.equal(Q.banterFor("reboot", false), null);
  assert.ok(Q.banterFor("plant", false).chance < 1, "Mongo only sometimes comments on a plant");
  assert.equal(Q.banterFor("shoot", true), null, "nobody talks on every shot");
});

// Runs a small board and collects what the two side characters would say.
function chatter(level, secs, setup, each = () => {}) {
  const st = E.createState({ checkpoint: { t: 1e9, warn: 0, length: 0 }, startDew: 1e5, startWatts: 1e5, plants: Object.keys(PLANTS), ...level });
  const act2 = st.vents.length > 0 || st.smog > 0;
  setup(st);
  const said = [];
  for (let t = 0; t < secs && st.status === "playing"; t += DT) {
    each(st);
    E.update(st, DT);
    for (const e of st.events) {
      const b = Q.banterFor(e, act2);
      if (b) said.push({ event: e, who: b.who, line: b.lines[0], lines: b.lines });
    }
    st.events.length = 0;
  }
  return { st, said };
}
const saidFor = (said, e) => said.filter((s) => s.event === e);

test("Act I: a Muse at the end of a row sets off the Rollback banter, then the Muse gloats over a loss", () => {
  const { st, said } = chatter({ spawns: [{ t: 0, type: "muse" }, { t: 90, type: "muse" }] }, 300, () => {}, (s) => { for (const m of s.muses) { m.lane = 2; m.y = E.cellCenter(2, 0).y; } });
  assert.equal(st.status, "lost");
  assert.ok(saidFor(said, "rollback").every((s) => s.who === "mongo" && Q.MONGO_EVENTS.rollback.includes(s.line)), "Mongo cheers the Rollback");
  assert.ok(saidFor(said, "rollback").length >= 1);
  const lost = saidFor(said, "lost");
  assert.equal(lost.length, 1);
  assert.equal(lost[0].who, "muse");
  assert.deepEqual(lost[0].lines, Q.MUSE_EVENTS.lost);
});

test("Act I: the halfway surge warns, taunts and ends with Mongo's calm line", () => {
  const { said } = chatter({ spawns: [{ t: 30, type: "muse" }], checkpoint: { t: 4, warn: 2, length: 3 } }, 9, () => {});
  assert.deepEqual(saidFor(said, "warning").map((s) => s.lines), [Q.MUSE_EVENTS.warning]);
  assert.deepEqual(saidFor(said, "surge").map((s) => s.lines), [Q.MUSE_LINES]);
  assert.deepEqual(saidFor(said, "calm").map((s) => s.lines), [Q.MONGO_EVENTS.calm]);
});

test("Act I: a Replica Set Root failing over gets Mongo's failover line", () => {
  const { said } = chatter({ spawns: [{ t: 0, type: "mega" }] }, 60, (st) => { E.plant(st, "root", 2, 3); }, (st) => { for (const m of st.muses) { m.lane = 2; m.y = E.cellCenter(2, 0).y; } });
  const f = saidFor(said, "failover");
  assert.equal(f.length, 1);
  assert.equal(f[0].who, "mongo");
});

test("Act II: Tuskers talk about locks and reboots, Mongo about vines and gusts", () => {
  const lvl = { spawns: [{ t: 0, type: "drone" }], smog: 0.5, vents: [{ r: 0, c: 8 }] };
  const { said } = chatter(lvl, 30, (st) => { E.plant(st, "leaf", 2, 4); st.readyAt = {}; E.plant(st, "vine", 1, 3); }, (st) => { for (const m of st.muses) if (m.lane !== 2) { m.lane = 2; m.y = E.cellCenter(2, 0).y; } });
  assert.ok(saidFor(said, "lock").some((s) => s.who === "muse" && s.lines === Q.TUSKER_EVENTS.lock), "the Tusker gloats over a lock");
  assert.ok(saidFor(said, "migrate").some((s) => s.who === "mongo" && s.lines === Q.MONGO_EVENTS.migrate), "Mongo cheers the Migration Vine");

  const spare = chatter({ spawns: [{ t: 0, type: "spare" }], smog: 0.5, vents: [{ r: 0, c: 8 }] }, 20, (st) => { for (const r of [0, 1, 2, 3, 4]) { st.readyAt = {}; E.plant(st, "twin", r, 0); } });
  assert.ok(saidFor(spare.said, "reboot").some((s) => s.lines === Q.TUSKER_EVENTS.reboot), "a Hot Spare's reboot gets its line");

  const palm = chatter({ spawns: [{ t: 0, type: "tusker" }], smog: 0.75, vents: [{ r: 0, c: 8 }] }, 6, (st) => { E.plant(st, "palm", 2, 2); }, (st) => { for (const m of st.muses) { m.lane = 2; m.y = E.cellCenter(2, 0).y; if (m.x > E.cellCenter(2, 6).x) m.x = E.cellCenter(2, 6).x; } });
  assert.ok(saidFor(palm.said, "gust").some((s) => s.who === "mongo" && s.lines === Q.MONGO_EVENTS.gust), "Mongo cheers a Fan Palm gust");
});

test("winning makes Mongo cheer and the foe concede, in each act", () => {
  for (const act2 of [false, true]) {
    const lvl = act2 ? { smog: 0.25, vents: [{ r: 0, c: 8 }] } : {};
    const { st, said } = chatter({ spawns: [{ t: 0, type: act2 ? "calf" : "scout" }], ...lvl }, 60, (s) => { for (const r of [0, 1, 2, 3, 4]) { s.readyAt = {}; E.plant(s, "twin", r, 1); } });
    assert.equal(st.status, "won");
    assert.deepEqual(saidFor(said, "won").map((s) => s.lines), [Q.MONGO_EVENTS.won]);
    assert.ok(Q.FOE_DEFEAT[act2 ? "tusker" : "muse"].length);
  }
});

// ---------------------------------------------------------------- boss taunts, ally portraits

test("boss abilities each have a taunt, and the Oracle's are hers", () => {
  for (const [id, a] of Object.entries(E.BOSS_ABILITIES)) {
    assert.ok(a.line?.trim() && a.name && a.info, `${id}: missing line, name or info`);
    if (a.boss === "oracle") assert.ok(!/Muses?\b/.test(a.line), `${id}: the Oracle talks like the Overseer`);
    else assert.ok(!/Tusker|Watt|smog/i.test(a.line), `${id}: the Overseer talks about Act II`);
  }
});

test("every level 10 portrait line has a speaker and fills in a real lane", () => {
  const calls = [...ENGINE_SRC.matchAll(/sayPortrait\(st, (?:"(\w+)"|[\w.[\]]+), (?:"(\w+)"|[\w.[\]]+)/g)];
  assert.ok(calls.length >= 3, "found the portrait calls in engine.js");
  for (const [, who, kind] of calls) {
    if (who) assert.ok(E.ALLY_NAMES[who], `portrait speaker "${who}" has no name`);
    if (kind) assert.ok(E.ALLY_LINES[kind]?.length, `portrait lines "${kind}" missing`);
  }
  for (const kind of Object.keys(E.ALLY_LINES)) {
    if (["first", "architect", "architect2"].includes(kind)) continue;
    assert.ok(E.ALLY_NAMES[kind], `ally "${kind}" talks but has no name`);
  }
  const st = E.createState(L.campaignLevel(L.CAMPAIGN.findIndex((l) => l.id === "oracle")));
  for (const [kind, lines] of Object.entries(E.ALLY_LINES)) {
    for (let k = 0; k < lines.length; k++) {
      for (const lane of [0, 4]) {
        st.portraitN = k;
        E.sayPortrait(st, kind in E.ALLY_NAMES ? kind : "mega", kind, lane);
        assert.ok(!/\{|\}/.test(st.portrait.text), `${kind}: unfilled placeholder in "${st.portrait.text}"`);
        if (lines[k].includes("{lane}")) assert.ok(st.portrait.text.toLowerCase().includes(`lane ${lane + 1}`), `${kind}: lane number`);
        assert.ok(st.portrait.name, `${kind}: portrait has no name`);
      }
    }
  }
});

// ---------------------------------------------------------------- demos and the tutorial

test("every level's demos exist, show its new plants, and name what they show", () => {
  for (const [li, lv] of L.CAMPAIGN.entries()) {
    const met = plantsBy(li);
    for (const id of lv.demos || []) {
      const d = DEMOS[id];
      assert.ok(d, `level ${li + 1} plays a missing demo "${id}"`);
      if (d.card) {
        assert.ok(PLANTS[d.card], `demo ${id}: card "${d.card}" isn't a plant`);
        assert.ok(lv.plants.includes(d.card), `demo ${id} highlights ${PLANTS[d.card].name}, which level ${li + 1} doesn't have`);
      }
      for (const k of plantsNamedIn(d.text)) assert.ok(met.has(k), `demo ${id} names ${PLANTS[k].name} before the player has it`);
    }
    for (const k of lv.unlocks || []) assert.ok((lv.demos || []).some((id) => DEMOS[id].card === k), `level ${li + 1} unlocks ${PLANTS[k].name} without a demo`);
  }
  for (const [id, d] of Object.entries(DEMOS)) {
    assert.ok(d.text.trim().length > 10 && d.title, `demo ${id}: no text or title`);
    if (d.card && !["smog"].includes(id)) {
      assert.ok(d.text.includes(PLANTS[d.card].name), `demo ${id} never names ${PLANTS[d.card].name}`);
      assert.equal(d.title, PLANTS[d.card].name, `demo ${id}: title`);
    }
  }
});

test("each level's demos run start to finish on their sandbox boards", () => {
  for (const lv of L.CAMPAIGN) {
    if (!lv.demos) continue;
    const st = E.createState(L.campaignLevel(L.CAMPAIGN.indexOf(lv)));
    E.startDemos(st, lv.demos);
    const seen = [];
    for (let k = 0; k < 30 * 200 && st.demo; k++) {
      if (seen.at(-1) !== st.demo.id) seen.push(st.demo.id);
      E.update(st, DT);
    }
    assert.equal(st.demo, null, `${lv.id}: demos never finished`);
    assert.deepEqual(seen, lv.demos, `${lv.id}: demos played in order`);
  }
});

test("every tutorial step the engine moves to has Mongo's words, and its cards exist", () => {
  const steps = new Set([...ENGINE_SRC.matchAll(/go\("(\w+)"\)/g)].map((m) => m[1]));
  steps.add("leaf");
  for (const s of steps) assert.ok(TUTORIAL[s]?.text, `tutorial step "${s}" has no line`);
  for (const [s, t] of Object.entries(TUTORIAL)) {
    assert.ok(s === "leaf" || steps.has(s), `tutorial step "${s}" is never reached`);
    if (t.card) assert.ok(PLANTS[t.card] || t.card === "recall", `tutorial step ${s}: card "${t.card}"`);
    for (const k of plantsNamedIn(t.text + (t.touchText || ""))) assert.ok(["leaf", "brace"].includes(k), `tutorial step ${s} names ${PLANTS[k].name} on Day One`);
  }
});
