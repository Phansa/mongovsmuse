// Magenta mode: a rule-based AI gardener that plants and collects dew by itself,
// following the player's standing orders. Orders are plain data (see orders.js),
// so anything that can produce an orders object (buttons, typed text, or later an
// agent) can steer it.
import { ROWS, COLS, PLANTS, MUSES, BOARD_X, CELL_W } from "./config.js";
import { plant, cooldownLeft, targetable, syncLevel, airGapped, meetingOn } from "./engine.js";

export const DEFAULT_ORDERS = {
  economy: "balanced", // greedy | balanced | lean
  focus: "weakest", // weakest | even
  style: "balanced", // turtle | balanced | glass
  bombs: "save", // save | free
  priority: [], // rows (0-4) to protect first
  favor: null, // a plant to build mostly (brace | twin | ivy | shard | root), or null
};

const LEAF_TARGET = { greedy: 10, balanced: 6, lean: 3 };
const THINK_EVERY = 0.45;

const can = (st, t) => st.plants.includes(t) && cooldownLeft(st, t) <= 0 && st.dew >= PLANTS[t].cost;
const colOf = (x) => Math.floor((x - BOARD_X) / CELL_W);

// How much firepower covers a lane (Shard Shrub also covers its neighbours).
function laneDefense(st) {
  const d = Array(ROWS).fill(0);
  for (const p of st.grid.flat()) {
    if (!p || p.hijacked > 0) continue;
    const def = PLANTS[p.type];
    if (!def.lanes && !def.beam) continue;
    // a Neon Nettle's laser hits everything in its row, so it counts for a bit more
    const dps = (def.damage * (def.volley || 1)) / def.fireEvery * (def.beam ? 1.6 : 1);
    for (const o of def.lanes || [0]) if (p.r + o >= 0 && p.r + o < ROWS) d[p.r + o] += dps;
  }
  return d;
}
// How dangerous each lane is right now: Muse health, weighted by how close they are.
function laneThreat(st) {
  const t = Array(ROWS).fill(0);
  for (const m of st.muses) {
    if (m.ghost) continue;
    const near = 1 + Math.max(0, COLS - colOf(m.x)) / 3;
    t[m.lane] += (m.hp / 20) * near * (MUSES[m.type].boss ? 2 : 1);
  }
  return t;
}

// Returns a short note of what it just did (for the log), or null.
export function gardenerTick(st, orders, dt) {
  if (st.status !== "playing") return null;
  // level 14: Magenta is "taking a meeting" and plants nothing (dew still gets swept up)
  if (meetingOn(st)) { for (const d of st.drops) d.collecting = true; return null; }
  // the gardener sweeps up every dew drop
  for (const d of st.drops) d.collecting = true;
  st.gardenerThink = (st.gardenerThink || 0) - dt;
  if (st.gardenerThink > 0) return null;
  // Act III: the more of it the hive can hear (Sync), the slower the gardener thinks
  st.gardenerThink = THINK_EVERY * (1 + syncLevel(st));

  const o = { ...DEFAULT_ORDERS, ...orders };
  const def = laneDefense(st), threat = laneThreat(st);
  const prio = (r) => (o.priority.includes(r) ? 1 : 0);
  // air-gapped lanes are the player's; on levels with hand planting the first column is kept free for Air-Gap Hedges
  const free = (r, c) => c >= (st.handPlant ? 1 : 0) && c < COLS && !st.grid[r][c] && !airGapped(st, r);
  // (where it last planted, so its little TV can fly over there: see render.js)
  const put = (t, r, c) => free(r, c) && plant(st, t, r, c) && !!(st.gardenerAt = { r, c, at: st.time });
  const surge = st.checkpoint.phase === "surge" || st.checkpoint.phase === "warning";
  const boss = st.muses.find((m) => MUSES[m.type].boss);

  // 1) Bombs
  const bombTime = o.bombs === "free" || surge || boss;
  if (can(st, "drop")) {
    // the densest 3x3 cluster of Muses
    let best = null;
    for (const m of st.muses) {
      const c = colOf(m.x);
      if (c < 1 || c >= COLS) continue;
      const n = st.muses.filter((x) => Math.abs(x.lane - m.lane) <= 1 && Math.abs(x.x - m.x) < CELL_W * 1.3).length
        + (MUSES[m.type].boss ? 4 : 0);
      if (!best || n > best.n) best = { n, r: m.lane, c: Math.max(0, c - 1) };
    }
    if (best && best.n >= (bombTime ? 3 : 5)) {
      for (let c = best.c; c >= 0; c--) if (put("drop", best.r, c)) return `Drop Bloom on row ${best.r + 1}`;
    }
  }
  if (can(st, "ttl")) {
    const counts = Array(ROWS).fill(0);
    for (const m of st.muses) if (colOf(m.x) < COLS) counts[m.lane] += MUSES[m.type].boss ? 4 : 1;
    const r = counts.indexOf(Math.max(...counts));
    if (counts[r] >= (bombTime ? 3 : 5)) {
      for (let c = 2; c >= 0; c--) if (put("ttl", r, c)) return `TTL Thistle on row ${r + 1}`;
    }
  }
  // last line: a Muse about to break a row whose Rollback is spent
  for (const m of st.muses) {
    if (colOf(m.x) <= 2 && st.rollbacks[m.lane].state === "spent") {
      for (const t of ["drop", "ttl"]) if (can(st, t)) for (let c = Math.max(0, colOf(m.x) - 1); c >= 0; c--) if (put(t, m.lane, c)) return `Emergency ${PLANTS[t].name}!`;
    }
  }

  // 2) Economy: grow Mongo Leafs, fewer while lanes are under attack
  const leafs = st.grid.flat().filter((p) => p?.type === "leaf").length;
  const danger = threat.some((t, r) => t > def[r] * 2 + 5);
  const target = LEAF_TARGET[o.economy];
  if (leafs < target && can(st, "leaf") && (!danger || leafs < 2)) {
    const cols = (o.economy === "greedy" ? [0, 1] : [0]).map((c) => c + (st.handPlant ? 1 : 0));
    const rows = [...Array(ROWS).keys()].sort((a, b) => prio(a) - prio(b)); // priority rows keep room for shooters
    for (const c of cols) for (const r of rows) if (put("leaf", r, c)) return "Planted a Mongo Leaf";
  }

  // 3) Pick the lane to reinforce
  const order = [...Array(ROWS).keys()].sort((a, b) => {
    if (o.focus === "even") return prio(b) - prio(a) || def[a] - def[b] || threat[b] - threat[a];
    const need = (r) => threat[r] - def[r] + prio(r) * 15 + (def[r] === 0 ? 3 : 0);
    return need(b) - need(a);
  });

  // air-gapped lanes (level 14) are the player's to run: the gardener leaves them alone
  for (let i = order.length - 1; i >= 0; i--) if (airGapped(st, order[i])) order.splice(i, 1);
  if (!order.length) return null;
  // the player tapped a lane (Act III): it goes to the front of the queue
  if (st.ping && order.includes(st.ping.r) && st.ping.until > st.time) { order.splice(order.indexOf(st.ping.r), 1); order.unshift(st.ping.r); }

  // 3b) Act III helpers: Checksum Clovers near the front against forged orders, and a
  // Lantern Lichen wherever hallucinations show up
  if (can(st, "lichen")) {
    const ph = Array(ROWS).fill(0);
    for (const m of st.muses) if (m.phantom && !m.gone) ph[m.lane]++;
    const lit = (r) => st.grid.some((row, rr) => Math.abs(rr - r) <= 1 && row.some((p) => p && PLANTS[p.type].lantern));
    const want = [1, 2, 3].map((r) => [r, ph[r - 1] + ph[r] + ph[r + 1]]).filter(([r]) => !lit(r)).sort((a, b) => b[1] - a[1])[0];
    if (want && want[1] > 0 && !lit(want[0] - 1) && !lit(want[0] + 1)) for (const c of [1, 0, 2, 3]) if (put("lichen", want[0], c)) return `Lantern Lichen on row ${want[0] + 1}`;
  }
  if (can(st, "clover") && leafs >= 3) {
    const clovers = st.grid.flat().filter((p) => p?.type === "clover").length;
    if (clovers < 2) for (const r of [1, 3]) {
      if (st.grid.slice(r - 1, r + 2).some((row) => row.some((p) => p?.type === "clover"))) continue;
      // just in front of the plants it guards, where an Injector reaches first
      const front = Math.max(0, ...st.grid.slice(r - 1, r + 2).flatMap((row) => row.filter(Boolean).map((p) => p.c)));
      for (const c of [front + 1, front, front - 1, front + 2]) if (c >= 1 && c <= 6 && put("clover", r, c)) return `Checksum Clover on row ${r + 1}`;
    }
  }

  // 4) Walls (Replica Set Root, or Captcha Cactus in Act III)
  const wall = ["root", "captcha"].find((w) => st.plants.includes(w));
  const wallFav = o.favor === "root" || o.favor === "captcha";
  if (o.style !== "glass" && wall && can(st, wall)) {
    for (const r of order) {
      const close = st.muses.some((m) => m.lane === r && colOf(m.x) <= 7);
      const hasWall = st.grid[r].some((p) => p?.type === wall);
      if (hasWall || def[r] === 0) continue;
      if (close || (o.style === "turtle" && def[r] >= 25 && leafs >= target / 2) || (wallFav && leafs >= target / 2)) {
        const c = o.style === "turtle" ? 6 : 5;
        if (put(wall, r, c) || put(wall, r, c - 1)) return `Wall on row ${r + 1}`;
      }
    }
  }

  // 5) Shooters
  const r = order[0];
  if (o.economy === "greedy" && leafs < target && threat[r] <= def[r]) return null; // saving up
  const firstCol = (o.economy === "greedy" ? 2 : 1) + (st.handPlant ? 1 : 0);
  const needNeighbours = (rr) => [rr - 1, rr + 1].filter((x) => x >= 0 && x < ROWS && threat[x] > def[x]).length;
  let pickT = null;
  // a favourite plant comes first; while it can't be afforded yet, save up for it unless a lane needs help now
  const fav = o.favor && !wallFav && !["clover", "lichen"].includes(o.favor) && st.plants.includes(o.favor) ? o.favor : null;
  const busy = st.muses.filter((m) => m.lane === r && targetable(m)).length;
  if (fav && can(st, fav)) pickT = fav;
  else if (fav && threat[r] <= def[r] * 1.5 + 15) return null; // (also while it cools down, so the dew is there when it is ready)
  // under pressure, a ready favourite that is only short of dew is still worth waiting for, unless the lane has no defence at all
  else if (fav && cooldownLeft(st, fav) <= 0 && def[r] > 0) return null;
  else if (can(st, "nettle") && (busy >= 2 || threat[r] > 25)) pickT = "nettle";
  // a crowded lane is worth saving up for a Neon Nettle, unless it has no defence at all
  else if (st.plants.includes("nettle") && cooldownLeft(st, "nettle") <= 0 && busy >= 2 && def[r] > 0 && st.dew < PLANTS.nettle.cost) return null;
  else if (can(st, "shard") && needNeighbours(r) >= 1 && o.style !== "turtle") pickT = "shard";
  else if (can(st, "ivy") && o.style === "turtle" && def[r] > 0 && !st.grid[r].some((p) => p?.type === "ivy")) pickT = "ivy";
  else if (can(st, "twin")) pickT = "twin";
  else if (can(st, "ivy") && !st.grid[r].some((p) => p?.type === "ivy") && threat[r] > 20) pickT = "ivy";
  else if (can(st, "brace") && (st.dew < 200 || cooldownLeft(st, "twin") > 0 || !st.plants.includes("twin"))) pickT = "brace";
  if (!pickT) return null;
  for (let c = firstCol; c < (o.style === "turtle" ? 6 : 8); c++) if (put(pickT, r, c)) {
    if (st.ping?.r === r) st.ping = null; // done what the player asked
    return `${PLANTS[pickT].name} on row ${r + 1}`;
  }
  return null;
}
