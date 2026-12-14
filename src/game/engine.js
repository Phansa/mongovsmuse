// Pure game simulation: no React, no canvas. update() mutates the state object.
import {
  ROWS, COLS, BOARD_X, BOARD_Y, CELL_W, CELL_H, BOARD_W, BOARD_H, CANVAS_W,
  START_DEW, PLANTS, MUSES, BOMB_BOSS_DAMAGE, DEW, SHOT_SPEED, SLOW_FACTOR, ROLLBACK_SPEED,
} from "./config.js";
import { level1 } from "./level1.js";

// Where collected dew flies to (top-left of the board, near the HUD counter).
const DEW_TARGET = { x: 40, y: -30 };

export function cellCenter(r, c) {
  return { x: BOARD_X + c * CELL_W + CELL_W / 2, y: BOARD_Y + r * CELL_H + CELL_H / 2 };
}

export function cellAt(x, y) {
  const c = Math.floor((x - BOARD_X) / CELL_W);
  const r = Math.floor((y - BOARD_Y) / CELL_H);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  return { r, c };
}

export function createState(level = level1()) {
  const schedule = level.spawns;
  return {
    time: 0,
    dew: level.startDew ?? START_DEW,
    plants: level.plants || Object.keys(PLANTS), // plant types allowed in this level
    status: "playing", // playing | won | lost
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    muses: [], shots: [], drops: [], pops: [],
    // One Rollback hides in each row's burrow: ready -> rolling -> spent.
    rollbacks: Array.from({ length: ROWS }, () => ({ state: "ready", x: BOARD_X - 34, spin: 0 })),
    schedule, nextSpawn: 0,
    skyTimer: DEW.firstSky,
    lastLane: -1,
    readyAt: {}, // plant type -> game time when it can be planted again
    totalMuses: schedule.length,
    // checkpoint phases: pending -> warning -> surge -> done
    checkpoint: { ...level.checkpoint, phase: "pending" },
    events: [], // sound cues for this frame, drained by the UI
    stats: { musesDropped: 0, dewCollected: 0, planted: 0, plantsLost: 0, rollbacks: 0 },
    goldenBoss: !!level.goldenBoss, // the final boss fights in his max-power form
    endless: !!level.endless, wave: level.endless ? 1 : 0,
  };
}

export function canPlant(st, type, r, c) {
  return st.status === "playing" && st.plants.includes(type) && !st.grid[r][c] && st.dew >= PLANTS[type].cost && cooldownLeft(st, type) <= 0;
}

// Seconds until this plant type can be planted again (0 = ready).
export function cooldownLeft(st, type) {
  return Math.max(0, (st.readyAt[type] || 0) - st.time);
}

export function plant(st, type, r, c) {
  if (!canPlant(st, type, r, c)) return false;
  const def = PLANTS[type];
  const { x, y } = cellCenter(r, c);
  st.dew -= def.cost;
  if (def.cooldown) st.readyAt[type] = st.time + def.cooldown;
  st.events.push("plant");
  st.stats.planted++;
  st.grid[r][c] = {
    type, r, c, x, y, hp: def.hp, maxHp: def.hp,
    timer: type === "leaf" ? def.firstDrop : def.fuse || 0.6,
    period: type === "leaf" ? def.firstDrop : 0, // full charge time, for the glow-up
    flash: 0, bob: Math.random() * 6,
  };
  return true;
}

export function recall(st, r, c) {
  const p = st.grid[r][c];
  if (!p || st.status !== "playing") return false;
  st.grid[r][c] = null;
  const refund = Math.floor(PLANTS[p.type].cost / 2);
  st.dew += refund;
  st.events.push("recall");
  st.pops.push({ kind: "text", x: p.x, y: p.y - 30, text: "+" + refund, life: 1 });
  return true;
}

// Collect the dew drop under (x, y), if any. Returns true when one was hit.
export function collectAt(st, x, y) {
  for (let i = st.drops.length - 1; i >= 0; i--) {
    const d = st.drops[i];
    if (!d.collecting && Math.hypot(d.x - x, d.y - y) < 28) {
      d.collecting = true;
      return true;
    }
  }
  return false;
}

export function musesLeft(st) {
  return st.totalMuses - st.nextSpawn + st.muses.length;
}

const plantDef = (p) => PLANTS[p.type];
export const SHOT_COLORS = { brace: "183,255,90", twin: "183,255,90", ivy: "94,242,255", shard: "255,200,90" };

function spawnMuse(st, type, at = {}) {
  let lane = at.lane;
  if (lane === undefined) do { lane = Math.floor(Math.random() * ROWS); } while (lane === st.lastLane && Math.random() < 0.6);
  if (MUSES[type].boss && at.lane === undefined) lane = 2; // the boss walks down the middle
  st.lastLane = lane;
  st.events.push("muse");
  const m = MUSES[type];
  st.muses.push({
    type, lane, x: at.x ?? CANVAS_W + 30, y: cellCenter(lane, 0).y,
    hp: m.hp, maxHp: m.hp, summon: m.summonEvery || 0, golden: !!(m.boss && st.goldenBoss), flash: 0, phase: Math.random() * 6, attacking: false,
  });
}

// One-shot plants: Drop Bloom wipes a 3x3 area, TTL Thistle expires its whole row.
function detonate(st, p) {
  const def = PLANTS[p.type];
  st.grid[p.r][p.c] = null;
  for (const m of st.muses) {
    const inArea = def.bomb === "row"
      ? m.lane === p.r && m.x > BOARD_X - 40
      : Math.abs(m.lane - p.r) <= 1 && Math.abs(m.x - p.x) < CELL_W * 1.5;
    if (!inArea) continue;
    if (MUSES[m.type].boss) { m.hp -= BOMB_BOSS_DAMAGE; m.flash = 0.3; }
    else m.hp = 0;
  }
  st.events.push("boom");
  st.pops.push({ kind: "blast", bomb: def.bomb, x: p.x, y: p.y, life: 0.7 });
  st.pops.push({ kind: "text", x: def.bomb === "row" ? CANVAS_W / 2 : p.x, y: def.bomb === "row" ? p.y + 6 : p.y - 40, life: 1.4,
    big: true, color: def.bomb === "row" ? "230,200,255" : "255,220,120",
    text: def.bomb === "row" ? "TTL expired!" : "db.dropDatabase()" });
}

// ---- Endless mode ----
export const ENDLESS_WAVE_LEN = 28;
export const endlessWaveStart = (n) => 18 + (n - 1) * ENDLESS_WAVE_LEN;
// Wave n: more Muses, packed tighter, with tougher types as it goes on.
export function endlessWave(n) {
  const start = endlessWaveStart(n);
  const out = [];
  const count = Math.round(3 + n * 1.6);
  const gap = Math.max(0.7, 4 - n * 0.2);
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    let type = "muse";
    if (n >= 3 && r < 0.12 + n * 0.015) type = "scout";
    else if (n >= 5 && r < 0.3 + n * 0.015) type = "merger";
    else if (n >= 4 && r > 0.92 - n * 0.012) type = "mega";
    out.push({ t: start + i * gap, type });
  }
  if (n % 5 === 0) for (let i = 0; i < 4 + n; i++) out.push({ t: start + 8 + i * 0.5, type: i % 4 === 3 ? "mega" : "muse" }); // surge
  if (n % 10 === 0) out.push({ t: start + 10, type: "overseer" });
  return out;
}

function spawnDrop(st, x, y, restY) {
  st.drops.push({ x, y, restY, life: DEW.life, collecting: false, phase: Math.random() * 6 });
}

export function update(st, dt) {
  if (st.status !== "playing") return;
  st.time += dt;

  // checkpoint
  const cp = st.checkpoint;
  if (cp.phase === "pending" && st.time >= cp.t - cp.warn) { cp.phase = "warning"; st.events.push("warning"); }
  if (cp.phase === "warning" && st.time >= cp.t) { cp.phase = "surge"; st.events.push("surge"); }
  if (cp.phase === "surge" && st.time >= cp.t + cp.length) { cp.phase = "done"; st.events.push("calm"); }

  // endless: keep adding waves, each a little harder
  if (st.endless) {
    while (st.time >= endlessWaveStart(st.wave + 1) - 1) {
      st.wave++;
      const w = endlessWave(st.wave);
      st.schedule.push(...w);
      st.totalMuses += w.length;
      st.schedule.sort((a, b) => a.t - b.t);
      st.events.push("wave");
    }
    const cp = st.checkpoint;
    if (cp.phase === "done") {
      // the next surge comes every 5 waves
      cp.t = endlessWaveStart(Math.ceil((st.wave + 1) / 5) * 5) + 8;
      cp.phase = "pending";
    }
  }
  // spawns
  while (st.nextSpawn < st.schedule.length && st.schedule[st.nextSpawn].t <= st.time) {
    spawnMuse(st, st.schedule[st.nextSpawn].type);
    st.nextSpawn++;
  }
  st.skyTimer -= dt;
  if (st.skyTimer <= 0) {
    st.skyTimer = DEW.skyEvery;
    const x = BOARD_X + 40 + Math.random() * (BOARD_W - 80);
    spawnDrop(st, x, -20, BOARD_Y + 40 + Math.random() * (BOARD_H - 80));
  }

  // plants
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const p = st.grid[r][c];
    if (!p) continue;
    p.flash = Math.max(0, p.flash - dt);
    p.bob += dt;
    p.timer -= dt;
    if (p.type === "leaf" && p.timer <= 0) {
      p.timer = PLANTS.leaf.dropEvery;
      p.period = PLANTS.leaf.dropEvery;
      spawnDrop(st, p.x + 10, p.y - 20, p.y + 10);
    } else if (PLANTS[p.type].bomb) {
      if (p.timer <= 0) detonate(st, p);
    } else if (plantDef(p).lanes) {
      const d = plantDef(p);
      const lanes = d.lanes.map((o) => r + o).filter((l) => l >= 0 && l < ROWS);
      const threat = st.muses.some((m) => lanes.includes(m.lane) && m.x > p.x - 10 && m.x < CANVAS_W + 10);
      if (threat && p.timer <= 0) {
        p.timer = d.fireEvery;
        p.firing = 0.12;
        st.events.push("shoot");
        for (let v = 0; v < (d.volley || 1); v++) for (const lane of lanes) {
          st.shots.push({
            kind: p.type, x: p.x + 26 - v * 30, y: p.y - 4, lane,
            ty: cellCenter(lane, 0).y - 4, damage: d.damage, slow: d.slow || 0, spin: 0,
          });
        }
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    }
  }

  // shots: fly right, gliding into their lane
  for (const s of st.shots) {
    s.x += SHOT_SPEED * dt;
    s.y += (s.ty - s.y) * Math.min(1, dt * 10);
    s.spin += dt * 6;
    const hit = st.muses.find((m) => m.lane === s.lane && m.hp > 0 && Math.abs(m.x - s.x) < 22);
    if (hit) {
      hit.hp -= s.damage;
      hit.flash = 0.1;
      if (s.slow) hit.slowed = s.slow;
      s.dead = true;
      st.events.push("hit");
      st.pops.push({ kind: "splat", x: s.x, y: s.y, life: 0.3, color: SHOT_COLORS[s.kind] });
    } else if (s.x > CANVAS_W + 20) s.dead = true;
  }
  st.shots = st.shots.filter((s) => !s.dead);

  // muses
  for (const m of st.muses) {
    m.flash = Math.max(0, m.flash - dt);
    m.phase += dt;
    const md = MUSES[m.type];
    if (md.summonEvery) {
      // the boss keeps "onboarding" new recruits into other lanes
      m.summon -= dt;
      if (m.summon <= 0) {
        m.summon = md.summonEvery;
        let lane; do { lane = Math.floor(Math.random() * ROWS); } while (lane === m.lane);
        spawnMuse(st, Math.random() < 0.4 ? "merger" : "scout", { lane });
        st.events.push("summon");
        st.pops.push({ kind: "text", x: m.x, y: m.y - 80, text: "onboarding!", life: 1.2 });
      }
    }
    m.slowed = Math.max(0, (m.slowed || 0) - dt);
    const k = m.slowed > 0 ? SLOW_FACTOR : 1;
    const c = Math.floor((m.x - 30 - BOARD_X) / CELL_W);
    const target = c >= 0 && c < COLS ? st.grid[m.lane][c] : null;
    if (target && m.x - target.x < 46) {
      m.attacking = true;
      target.hp -= md.dps * k * dt;
      target.flash = 0.05;
      if (target.type === "root" && !target.failedOver && target.hp <= target.maxHp / 2) {
        // fail over: a fresh replica shell takes over at full health, once
        target.failedOver = true;
        target.hp = target.maxHp;
        st.events.push("failover");
        st.pops.push({ kind: "text", x: target.x, y: target.y - 36, text: "failover!", life: 1.2 });
      }
      if (target.hp <= 0) { st.grid[target.r][target.c] = null; st.events.push("chomp"); st.stats.plantsLost++; }
    } else {
      m.attacking = false;
      m.x -= md.speed * k * dt;
    }
    const rb = st.rollbacks[m.lane];
    if (m.x < BOARD_X - 5 && rb.state === "ready") {
      rb.state = "rolling";
      st.events.push("rollback");
      st.stats.rollbacks++;
    }
    if (m.x < BOARD_X - 30 && rb.state === "spent" && st.status === "playing") {
      st.status = "lost"; st.events.push("lost");
    }
  }
  // rollbacks sweep their whole row once
  for (let r = 0; r < ROWS; r++) {
    const rb = st.rollbacks[r];
    if (rb.state !== "rolling") continue;
    rb.x += ROLLBACK_SPEED * dt;
    rb.spin += dt * 12;
    for (const m of st.muses) {
      if (m.lane !== r || m.x >= rb.x + 30 || m.rolled === rb) continue;
      m.rolled = rb;
      // a boss only takes a big chunk and gets pushed back
      if (MUSES[m.type].boss) { m.hp -= m.maxHp * 0.3; m.x = Math.max(m.x, rb.x + 140); m.flash = 0.3; }
      else m.hp = 0;
    }
    if (rb.x > CANVAS_W + 50) rb.state = "spent";
  }
  for (const m of st.muses) {
    if (m.hp <= 0) {
      m.dead = true;
      st.events.push("poof");
      st.stats.musesDropped++;
      st.pops.push({ kind: "poof", x: m.x, y: m.y, life: 0.5 });
      const into = MUSES[m.type].splitsInto;
      if (into) {
        // a merger splits into three weak splinters: its own lane and both neighbours
        for (const d of [-1, 0, 1]) {
          const lane = m.lane + d;
          if (lane < 0 || lane >= ROWS) continue;
          spawnMuse(st, into, { lane, x: m.x + 10 });
          st.pops.push({ kind: "poof", x: m.x + 10, y: cellCenter(lane, 0).y, life: 0.4 });
        }
        st.events.push("split");
      }
    }
  }
  st.muses = st.muses.filter((m) => !m.dead);

  // dew drops
  for (const d of st.drops) {
    d.phase += dt;
    if (d.collecting) {
      const dx = DEW_TARGET.x - d.x, dy = DEW_TARGET.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 24) { d.dead = true; st.dew += DEW.value; st.stats.dewCollected += DEW.value; st.events.push("dew"); continue; }
      const sp = Math.max(600, dist * 5) * dt;
      d.x += (dx / dist) * sp; d.y += (dy / dist) * sp;
    } else {
      if (d.y < d.restY) d.y = Math.min(d.restY, d.y + 60 * dt);
      d.life -= dt;
      if (d.life <= 0) d.collecting = true; // auto-collect so slow tappers don't lose dew
    }
  }
  st.drops = st.drops.filter((d) => !d.dead);

  for (const p of st.pops) { p.life -= dt; if (p.kind === "text") p.y -= 30 * dt; }
  st.pops = st.pops.filter((p) => p.life > 0);

  if (st.status === "playing" && !st.endless && st.nextSpawn >= st.schedule.length && st.muses.length === 0) {
    st.status = "won";
    st.events.push("won");
  }
}
