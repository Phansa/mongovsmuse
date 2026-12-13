// Pure game simulation: no React, no canvas. update() mutates the state object.
import {
  ROWS, COLS, BOARD_X, BOARD_Y, CELL_W, CELL_H, BOARD_W, BOARD_H, CANVAS_W,
  START_DEW, PLANTS, MUSES, DEW,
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

export function createState(schedule = level1()) {
  return {
    time: 0,
    dew: START_DEW,
    status: "playing", // playing | won | lost
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    muses: [], seeds: [], drops: [], pops: [],
    schedule, nextSpawn: 0,
    skyTimer: DEW.firstSky,
    lastLane: -1,
    totalMuses: schedule.length,
    events: [], // sound cues for this frame, drained by the UI
  };
}

export function canPlant(st, type, r, c) {
  return st.status === "playing" && !st.grid[r][c] && st.dew >= PLANTS[type].cost;
}

export function plant(st, type, r, c) {
  if (!canPlant(st, type, r, c)) return false;
  const def = PLANTS[type];
  const { x, y } = cellCenter(r, c);
  st.dew -= def.cost;
  st.events.push("plant");
  st.grid[r][c] = {
    type, r, c, x, y, hp: def.hp, maxHp: def.hp,
    timer: type === "leaf" ? def.firstDrop : 0.6,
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

function spawnMuse(st, type) {
  let lane;
  do { lane = Math.floor(Math.random() * ROWS); } while (lane === st.lastLane && Math.random() < 0.6);
  st.lastLane = lane;
  st.events.push("muse");
  const m = MUSES[type];
  st.muses.push({
    type, lane, x: CANVAS_W + 30, y: cellCenter(lane, 0).y,
    hp: m.hp, maxHp: m.hp, flash: 0, phase: Math.random() * 6, attacking: false,
  });
}

function spawnDrop(st, x, y, restY) {
  st.drops.push({ x, y, restY, life: DEW.life, collecting: false, phase: Math.random() * 6 });
}

export function update(st, dt) {
  if (st.status !== "playing") return;
  st.time += dt;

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
      spawnDrop(st, p.x + 10, p.y - 20, p.y + 10);
    } else if (p.type === "pod") {
      const threat = st.muses.some((m) => m.lane === r && m.x > p.x - 10 && m.x < CANVAS_W + 10);
      if (threat && p.timer <= 0) {
        p.timer = PLANTS.pod.fireEvery;
        p.firing = 0.12;
        st.events.push("shoot");
        st.seeds.push({ x: p.x + 28, y: p.y - 2, lane: r, spin: 0 });
      }
      p.firing = Math.max(0, (p.firing || 0) - dt);
    }
  }

  // seeds
  for (const s of st.seeds) {
    s.x += PLANTS.pod.seedSpeed * dt;
    s.spin += dt * 10;
    const hit = st.muses.find((m) => m.lane === s.lane && m.hp > 0 && Math.abs(m.x - s.x) < 22);
    if (hit) {
      hit.hp -= PLANTS.pod.seedDamage;
      hit.flash = 0.1;
      s.dead = true;
      st.events.push("hit");
      st.pops.push({ kind: "splat", x: s.x, y: s.y, life: 0.3 });
    } else if (s.x > CANVAS_W + 20) s.dead = true;
  }
  st.seeds = st.seeds.filter((s) => !s.dead);

  // muses
  for (const m of st.muses) {
    m.flash = Math.max(0, m.flash - dt);
    m.phase += dt;
    const def = MUSES[m.type];
    const c = Math.floor((m.x - 30 - BOARD_X) / CELL_W);
    const target = c >= 0 && c < COLS ? st.grid[m.lane][c] : null;
    if (target && m.x - target.x < 46) {
      m.attacking = true;
      target.hp -= def.dps * dt;
      target.flash = 0.05;
      if (target.hp <= 0) { st.grid[target.r][target.c] = null; st.events.push("chomp"); }
    } else {
      m.attacking = false;
      m.x -= def.speed * dt;
    }
    if (m.x < BOARD_X - 30 && st.status === "playing") { st.status = "lost"; st.events.push("lost"); }
  }
  for (const m of st.muses) {
    if (m.hp <= 0) {
      m.dead = true;
      st.events.push("poof");
      st.pops.push({ kind: "poof", x: m.x, y: m.y, life: 0.5 });
    }
  }
  st.muses = st.muses.filter((m) => !m.dead);

  // dew drops
  for (const d of st.drops) {
    d.phase += dt;
    if (d.collecting) {
      const dx = DEW_TARGET.x - d.x, dy = DEW_TARGET.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 24) { d.dead = true; st.dew += DEW.value; st.events.push("dew"); continue; }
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

  if (st.status === "playing" && st.nextSpawn >= st.schedule.length && st.muses.length === 0) {
    st.status = "won";
    st.events.push("won");
  }
}
