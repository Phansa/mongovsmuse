// Draws one frame of the board onto a canvas context.
import {
  ROWS, COLS, BOARD_X, BOARD_Y, CELL_W, CELL_H, BOARD_W, BOARD_H, CANVAS_W, CANVAS_H, PLANTS,
} from "./config.js";
import { cellAt, cellCenter, canPlant, smogLevel, syncLevel, airGapped, handPlantOk, meetingOn, CLEARING_TIME } from "./engine.js";
import {
  roundRect, drawLeafPlant, drawBraceSprout, drawTwinBrace, drawReplicaRoot, drawIndexIvy, drawShardShrub, drawDropBloom, drawTTLThistle, drawThermalMoss, drawArcOrchid, drawScrubberFern, drawStormOrchid, drawCoolantLily, drawMigrationVine, drawFirewallGourd, drawFanPalm, drawKanopyLeaf, drawGroveNode, drawAllyMuse, drawCaptchaCactus, drawNeonNettle, drawChecksumClover, drawLanternLichen, drawAirGapHedge, drawRebootRose, drawMuse, drawDrop, drawDoc, drawRollback, drawMagentaTV,
} from "./sprites.js";
import { SHOT_COLORS, ROOT_ACCESS_DUR, HARD } from "./engine.js";
import { skinFor, goldSkin } from "./skins.js";

const stars = Array.from({ length: 60 }, () => ({
  x: Math.random() * CANVAS_W, y: Math.random() * CANVAS_H, s: Math.random() * 1.6 + 0.3,
}));

export function drawPlant(ctx, type, x, y, s, t, opts = {}) {
  const draw = {
    leaf: drawLeafPlant, brace: drawBraceSprout, twin: drawTwinBrace, root: drawReplicaRoot,
    ivy: drawIndexIvy, shard: drawShardShrub, drop: drawDropBloom, ttl: drawTTLThistle,
    moss: drawThermalMoss, orchid: drawArcOrchid, fern: drawScrubberFern, storm: drawStormOrchid, lily: drawCoolantLily, vine: drawMigrationVine, gourd: drawFirewallGourd, palm: drawFanPalm, kanopy: drawKanopyLeaf, node: drawGroveNode,
    captcha: drawCaptchaCactus, nettle: drawNeonNettle, clover: drawChecksumClover, lichen: drawLanternLichen, airgap: drawAirGapHedge, reboot: drawRebootRose,
  }[type];
  // a golden skin from the Grove shop (Mongo Leaf, Brace Sprout), if it's switched on
  draw(ctx, x, y, s, t, !!opts.hit, !!opts.firing, opts.plant, skinFor(type));
}

// Golden skins stay gold on smog levels: their silhouettes are cut out of the gray and the smog.
// This draws them (solid, where they stand on the board) onto a mask canvas, and says if there were any.
function offscreen() {
  return typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(CANVAS_W, CANVAS_H) : Object.assign(document.createElement("canvas"), { width: CANVAS_W, height: CANVAS_H });
}
let goldMask = null, goldFor = null, goldAt = -1, goldAny = false;
function drawGoldMask(st) {
  // drawn once a frame (the smog and the gray both use it)
  if (goldFor === st && goldAt === st.time) return goldAny ? goldMask : null;
  goldFor = st; goldAt = st.time; goldAny = false;
  const gold = st.grid.flat().filter((p) => p && goldSkin(p.type));
  if (!gold.length) return null;
  goldMask ||= offscreen();
  const m = goldMask.getContext("2d");
  m.clearRect(0, 0, CANVAS_W, CANVAS_H);
  for (const p of gold) {
    m.save();
    if (p.backfire > 0) { m.translate(p.x, 0); m.scale(-1, 1); m.translate(-p.x, 0); }
    drawPlant(m, p.type, p.x, p.y + 2, 1, p.bob, { plant: p });
    m.restore();
  }
  goldAny = true;
  return goldMask;
}
// Cuts the golden plants out of a layer (the gray mask or the smog), so they keep their colour.
function cutGold(layer, mask) {
  if (!mask) return;
  layer.save(); layer.globalCompositeOperation = "destination-out"; layer.globalAlpha = 1; layer.shadowBlur = 0;
  layer.drawImage(mask, 0, 0); layer.restore();
}

function drawBackground(ctx, st) {
  ctx.fillStyle = "#0d0a22";
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const s of stars) {
    ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(st.time + s.x)})`;
    ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  if (st.act3) drawNeonNight(ctx, st);
  // moonlit moss tiles (Act III: circuit-board tiles under neon rain)
  for (let r = 0; r < ROWS; r++) {
    const y = BOARD_Y + r * CELL_H;
    ctx.fillStyle = st.act3 ? (r % 2 ? "#10202a" : "#132833") : r % 2 ? "#14302a" : "#183a31";
    ctx.fillRect(BOARD_X, y, BOARD_W, CELL_H);
    ctx.strokeStyle = st.act3 ? "rgba(255,79,216,.28)" : "rgba(120,100,255,.22)";
    ctx.lineWidth = 1;
    if (st.act3) {
      // circuit traces across the tiles
      ctx.save(); ctx.strokeStyle = "rgba(0,237,100,.16)"; ctx.lineWidth = 1.5;
      for (let c = 0; c < COLS; c++) {
        const x0 = BOARD_X + c * CELL_W, k = (r * 7 + c * 3) % 5;
        ctx.beginPath(); ctx.moveTo(x0 + 10, y + 20 + k * 10); ctx.lineTo(x0 + 40, y + 20 + k * 10); ctx.lineTo(x0 + 50, y + 30 + k * 10); ctx.lineTo(x0 + 80, y + 30 + k * 10); ctx.stroke();
      }
      ctx.restore();
    }
    for (let c = 0; c < COLS; c++) {
      roundRect(ctx, BOARD_X + c * CELL_W + 4, y + 4, CELL_W - 8, CELL_H - 8, 10);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(94,242,255,.15)";
    ctx.beginPath(); ctx.moveTo(BOARD_X, y + CELL_H - 1); ctx.lineTo(CANVAS_W, y + CELL_H - 1); ctx.stroke();
  }
  // Act II: the polluted river and the server racks (no planting on either)
  for (const b of st.blocked || []) (b.kind === "water" ? drawWater : drawRack)(ctx, b, st.time, st.watts >= PLANTS.node.wattCost && !st.sandbox);
  // Act II: Heat Vents (grates that breathe out waste heat)
  for (const v of st.vents || []) drawVent(ctx, v, st.time, !!st.grid[v.r][v.c]);
  // the Grove: a mossy hedge with burrows on the left edge
  const g = ctx.createLinearGradient(0, 0, BOARD_X, 0);
  g.addColorStop(0, "#0f2a18"); g.addColorStop(1, "#1f4a2a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, BOARD_Y - 6);
  for (let i = 0; i <= 10; i++) {
    ctx.lineTo(BOARD_X - 8 + Math.sin(i * 1.7) * 8, BOARD_Y + (BOARD_H * i) / 10);
  }
  ctx.lineTo(0, BOARD_Y + BOARD_H + 6);
  ctx.closePath(); ctx.fill();
  for (let r = 0; r < ROWS; r++) {
    const cy = BOARD_Y + r * CELL_H + CELL_H / 2;
    ctx.fillStyle = "#08150b";
    ctx.beginPath(); ctx.ellipse(BOARD_X - 34, cy + 6, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
    if (st.rollbacks[r].state === "ready") {
      drawRollback(ctx, BOARD_X - 34, cy + 4, 0, st.time + r, false);
    } else if (Math.sin(st.time * 0.7 + r * 2) > -0.6) {
      ctx.fillStyle = "#ffd27a";
      ctx.beginPath();
      ctx.arc(BOARD_X - 40, cy + 4, 2.5, 0, Math.PI * 2);
      ctx.arc(BOARD_X - 29, cy + 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // "THE GROVE · Level 1: Day One" (or the mode) along the bottom-left
  const where = st.endless ? `${st.label || "Atlas Infinite"} · Wave ${st.wave}` : st.label || "Quick Battle";
  ctx.fillStyle = "#b6ff7a"; ctx.font = "bold 15px Trebuchet MS"; ctx.textAlign = "left";
  ctx.shadowColor = "#00ed64"; ctx.shadowBlur = 6;
  ctx.fillText(`THE GROVE · ${where}`, 14, BOARD_Y + BOARD_H + 21);
  ctx.shadowBlur = 0;
}

// Act III: a neon city at night behind the board, with rain.
const rain = Array.from({ length: 90 }, (_, i) => ({ x: (i * 137) % CANVAS_W, y: (i * 61) % CANVAS_H, sp: 280 + (i % 5) * 40 }));
const skyline = Array.from({ length: 22 }, (_, i) => ({ x: i * 46 - 10, w: 34 + (i * 13) % 20, h: 14 + (i * 29) % 24, col: i % 3 }));
function drawNeonNight(ctx, st) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, "#0b0424"); g.addColorStop(1, "#1a0b33");
  ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // a strip of skyline above the board, windows flickering magenta and cyan
  for (const b of skyline) {
    ctx.fillStyle = "#1b0f3a"; ctx.fillRect(b.x, BOARD_Y - b.h, b.w, b.h);
    for (let wx = b.x + 4; wx < b.x + b.w - 4; wx += 7) if (Math.sin(wx * 3.1 + b.h + Math.floor(st.time * 0.5 + wx)) > 0.3) {
      ctx.fillStyle = b.col ? "rgba(255,79,216,.6)" : "rgba(94,242,255,.55)"; ctx.fillRect(wx, BOARD_Y - b.h + 4, 3, 3);
    }
  }
}
function drawRain(ctx, st) {
  ctx.save(); ctx.strokeStyle = "rgba(170,200,255,.16)"; ctx.lineWidth = 1;
  for (const d of rain) {
    const y = (d.y + st.time * d.sp) % (CANVAS_H + 20) - 20, x = (d.x - st.time * d.sp * 0.15 + CANVAS_W * 4) % CANVAS_W;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke();
  }
  ctx.restore();
}
// Magenta (the AI gardener) hovers over the board as a little TV: it flies over to each tile it
// plants, then drifts back to its corner. Its face shows what it's up to.
const mgTV = { x: 52, y: 30, lastT: 0 };
function drawGardenerTV(ctx, st) {
  const home = { x: 52, y: 30 };
  const at = st.gardenerAt, since = at ? st.time - at.at : 99;
  const target = since < 1.2 ? { x: BOARD_X + at.c * CELL_W + CELL_W / 2 + 26, y: BOARD_Y + at.r * CELL_H + 10 } : home;
  // ease toward the target (on game time, so pausing freezes it; a new game snaps it home)
  const raw = st.time - mgTV.lastT, dt = Math.max(0, Math.min(0.1, raw)); mgTV.lastT = st.time;
  if (raw < 0) { mgTV.x = home.x; mgTV.y = home.y; }
  const k = 1 - Math.exp(-dt * 6);
  mgTV.x += (target.x - mgTV.x) * k; mgTV.y += (target.y - mgTV.y) * k;
  const sync = st.act3 ? syncLevel(st) : 0;
  const danger = st.muses.some((m) => !m.ghost && m.x < BOARD_X + CELL_W * 1.5);
  const mood = meetingOn(st) ? "away" : st.status === "won" ? "cheer" : st.status === "lost" ? "sad" : since < 1.2 ? "planting" : danger ? "worried" : "happy";
  ctx.save();
  ctx.shadowColor = "rgba(255,79,216,.6)"; ctx.shadowBlur = 10;
  drawMagentaTV(ctx, mgTV.x, mgTV.y + Math.sin(st.time * 2.2) * 2.5, 0.42, st.time, { mood, sync });
  ctx.restore();
}

// Act III: the hive's hold (Sync) shows as violet scanlines and glitches that get worse with it.
function drawSync(ctx, st) {
  const k = syncLevel(st);
  if (k <= 0) return;
  ctx.save();
  ctx.fillStyle = `rgba(120,40,200,${0.12 * k})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = `rgba(199,125,255,${0.05 + 0.08 * k})`;
  for (let y = BOARD_Y; y < BOARD_Y + BOARD_H; y += 4) ctx.fillRect(BOARD_X, y, BOARD_W, 1);
  // now and then a glitch band slides across the board
  const n = Math.floor(k * 4);
  for (let i = 0; i < n; i++) {
    const ph = Math.sin(st.time * (1.3 + i) + i * 7);
    if (ph < 0.85) continue;
    const y = BOARD_Y + ((Math.floor(st.time * 3 + i * 53) * 97) % BOARD_H);
    ctx.fillStyle = i % 2 ? "rgba(255,79,216,.22)" : "rgba(94,242,255,.2)";
    ctx.fillRect(BOARD_X, y, BOARD_W, 3 + (i % 3) * 3);
  }
  ctx.restore();
}

function drawVent(ctx, v, t, covered) {
  const x = BOARD_X + v.c * CELL_W, y = BOARD_Y + v.r * CELL_H;
  ctx.save();
  const g = ctx.createRadialGradient(x + CELL_W / 2, y + CELL_H / 2, 4, x + CELL_W / 2, y + CELL_H / 2, CELL_W / 2);
  g.addColorStop(0, `rgba(255,120,40,${0.45 + 0.15 * Math.sin(t * 3 + v.c)})`); g.addColorStop(1, "rgba(255,80,30,.08)");
  ctx.fillStyle = g; roundRect(ctx, x + 6, y + 6, CELL_W - 12, CELL_H - 12, 10); ctx.fill();
  ctx.strokeStyle = "#5a3a2a"; ctx.lineWidth = 4;
  for (let i = 0; i < 5; i++) { const gy = y + 22 + i * 12; ctx.beginPath(); ctx.moveTo(x + 18, gy); ctx.lineTo(x + CELL_W - 18, gy); ctx.stroke(); }
  ctx.strokeStyle = "#ffb070"; ctx.lineWidth = 2; roundRect(ctx, x + 10, y + 10, CELL_W - 20, CELL_H - 20, 8); ctx.stroke();
  if (!covered) {
    // heat shimmer and a small label
    ctx.strokeStyle = "rgba(255,200,140,.45)"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.8 + i / 3) % 1, wx = x + 26 + i * 20;
      ctx.beginPath(); ctx.moveTo(wx, y + CELL_H - 20 - ph * 50);
      ctx.quadraticCurveTo(wx + 6, y + CELL_H - 30 - ph * 50, wx, y + CELL_H - 40 - ph * 50); ctx.stroke();
    }
    ctx.fillStyle = "#ffd6a8"; ctx.font = "bold 11px Trebuchet MS"; ctx.textAlign = "center";
    ctx.fillText("HEAT VENT", x + CELL_W / 2, y + CELL_H - 8);
  }
  ctx.restore();
}

// The Oplog River (now a data swamp): murky, slow, grey-green water flowing down the board, with junk floating in it.
function drawWater(ctx, b, t) {
  const x = BOARD_X + b.c * CELL_W, y = BOARD_Y + b.r * CELL_H;
  ctx.save();
  const g = ctx.createLinearGradient(x, 0, x + CELL_W, 0);
  g.addColorStop(0, "#2b3a33"); g.addColorStop(0.5, "#3b4a3c"); g.addColorStop(1, "#2b3a33");
  ctx.fillStyle = g; ctx.fillRect(x, y, CELL_W, CELL_H);
  ctx.beginPath(); ctx.rect(x, y, CELL_W, CELL_H); ctx.clip();
  ctx.strokeStyle = "rgba(160,170,120,.28)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const fy = y + ((t * 14 + i * 26 + b.r * 13) % CELL_H);
    const fx = x + 12 + i * 20;
    ctx.beginPath(); ctx.moveTo(fx, fy - 8); ctx.quadraticCurveTo(fx + 5, fy, fx, fy + 8); ctx.stroke();
  }
  // oily sheen and a floating can
  ctx.fillStyle = `rgba(190,120,255,${0.1 + 0.05 * Math.sin(t + b.r)})`;
  ctx.beginPath(); ctx.ellipse(x + 30 + Math.sin(t * 0.5 + b.r) * 10, y + 30, 16, 6, 0.3, 0, Math.PI * 2); ctx.fill();
  if (b.r % 2 === 0) {
    const cy = y + ((t * 10 + b.r * 40) % (CELL_H + 20)) - 10;
    ctx.fillStyle = "#8a8f96"; ctx.save(); ctx.translate(x + 62, cy); ctx.rotate(0.6 + Math.sin(t) * 0.2); ctx.fillRect(-6, -3, 12, 6); ctx.fillStyle = "#b8322a"; ctx.fillRect(-2, -3, 4, 6); ctx.restore();
  }
  ctx.restore();
  // banks
  ctx.fillStyle = "#4a4436"; ctx.fillRect(x - 2, y, 4, CELL_H); ctx.fillRect(x + CELL_W - 2, y, 4, CELL_H);
}

// A server rack: a dark cabinet with blinking status lights. Walkers squeeze past it.
function drawRack(ctx, b, t, canHack) {
  const x = BOARD_X + b.c * CELL_W, y = BOARD_Y + b.r * CELL_H;
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(x + 14, y + CELL_H - 14, CELL_W - 22, 8);
  ctx.fillStyle = "#1c1e24"; roundRect(ctx, x + 12, y + 6, CELL_W - 24, CELL_H - 14, 4); ctx.fill();
  ctx.strokeStyle = "#3c404b"; ctx.lineWidth = 2; roundRect(ctx, x + 12, y + 6, CELL_W - 24, CELL_H - 14, 4); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const uy = y + 12 + i * 10.5;
    ctx.fillStyle = "#2a2d35"; ctx.fillRect(x + 17, uy, CELL_W - 34, 8);
    for (let k = 0; k < 3; k++) {
      const on = Math.sin(t * (3 + k) + i * 1.7 + b.c * 2 + b.r) > 0;
      ctx.fillStyle = on ? (k === 2 ? "#ff3a3a" : "#ffb347") : "#3a2a22";
      ctx.fillRect(x + CELL_W - 30 + k * 5, uy + 3, 3, 2);
    }
  }
  if (canHack) {
    // enough Watts to hack it: a green "tap to hack" tag
    ctx.fillStyle = `rgba(20,60,30,${0.75 + 0.2 * Math.sin(t * 4)})`; roundRect(ctx, x + 14, y + 2, CELL_W - 28, 16, 5); ctx.fill();
    ctx.fillStyle = "#9dffb4"; ctx.font = "bold 11px Trebuchet MS"; ctx.textAlign = "center";
    ctx.fillText("⚡100 hack", x + CELL_W / 2, y + 14);
  }
  if (b.maxHp && b.hp < b.maxHp) {
    // dented and sparking as it gets smashed, with a health bar
    const k = 1 - b.hp / b.maxHp;
    if (b.flash > 0 || Math.sin(t * 20 + b.c) > 0.6) { ctx.fillStyle = "#ffe08a"; for (let i = 0; i < 3; i++) ctx.fillRect(x + 20 + ((t * 97 + i * 31) % 50), y + 10 + ((t * 53 + i * 17) % 60), 2, 2); }
    ctx.strokeStyle = `rgba(255,140,60,${0.4 + k * 0.5})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 20, y + 20); ctx.lineTo(x + 34, y + 40); ctx.lineTo(x + 26, y + 58); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x + 16, y + CELL_H - 12, CELL_W - 32, 5);
    ctx.fillStyle = "#ffb347"; ctx.fillRect(x + 16, y + CELL_H - 12, (CELL_W - 32) * (b.hp / b.maxHp), 5);
  }
  ctx.restore();
}

// Act II: the board drains of colour as thick as the smog is (live, so a Smog Belcher grays it
// further), except in the clean-air pockets round Scrubber Ferns and Kanopy Leafs, where the
// colour comes back. A saturation blend through a mask: much cheaper than a canvas filter.
let grayMask = null;
function drawSmogGray(ctx, st) {
  if (!st.smog) return;
  const g = smogLevel(st);
  if (g <= 0) return;
  if (!grayMask) {
    grayMask = offscreen();
  }
  const m = grayMask.getContext("2d");
  m.globalCompositeOperation = "source-over"; m.clearRect(0, 0, CANVAS_W, CANVAS_H);
  m.fillStyle = "#808080"; m.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const clean = st.grid.flat().filter((p) => p && PLANTS[p.type].clean);
  if (clean.length) {
    // cut the pockets out with soft edges, so colour seeps back into the clean air
    m.globalCompositeOperation = "destination-out"; m.fillStyle = "#000"; m.shadowColor = "#000"; m.shadowBlur = 18;
    for (const p of clean) { roundRect(m, p.x - CELL_W * 1.5 + 10, p.y - CELL_H * 1.5 + 10, CELL_W * 3 - 20, CELL_H * 3 - 20, 22); m.fill(); }
    m.shadowBlur = 0;
  }
  // a Fan Palm gust sweeps colour down its row, which then fades back to gray
  for (const k of st.clearings || []) {
    const age = st.time - k.at;
    if (age < 0 || age > CLEARING_TIME) continue;
    const reach = Math.min(1, age / 0.5), fade = Math.min(1, (CLEARING_TIME - age) / 1.2);
    m.globalCompositeOperation = "destination-out"; m.globalAlpha = fade; m.fillStyle = "#000"; m.shadowColor = "#000"; m.shadowBlur = 16;
    roundRect(m, k.x + 8, k.y - CELL_H / 2 + 8, Math.max(24, k.len * reach - 16), CELL_H - 16, 18); m.fill();
    m.shadowBlur = 0; m.globalAlpha = 1;
  }
  cutGold(m, drawGoldMask(st));
  ctx.save(); ctx.globalCompositeOperation = "saturation"; ctx.globalAlpha = g;
  ctx.drawImage(grayMask, 0, 0);
  ctx.restore();
}

// Drifting smog over the board; thicker the higher the smog level.
const smogPuffs = Array.from({ length: 14 }, (_, i) => ({ x: (i * 173) % 1000, y: 40 + ((i * 97) % 440), r: 90 + (i * 37) % 80, sp: 6 + (i % 4) * 3 }));
let smogLayer = null;
function drawSmog(board, st) {
  const smog = smogLevel(st);
  if (!smog) return;
  // with golden plants on the board, the smog goes onto its own layer first so they can be cut out of it
  const gold = drawGoldMask(st);
  let ctx = board;
  if (gold) { smogLayer ||= offscreen(); ctx = smogLayer.getContext("2d"); ctx.clearRect(0, 0, CANVAS_W, CANVAS_H); }
  ctx.save();
  // clean-air pockets: the smog isn't drawn over the 3x3 around a Scrubber Fern
  const clean = st.grid.flat().filter((p) => p && PLANTS[p.type].clean);
  if (clean.length) {
    ctx.beginPath(); ctx.rect(0, 0, CANVAS_W, CANVAS_H);
    for (const p of clean) roundRect(ctx, p.x - CELL_W * 1.5 + 4, p.y - CELL_H * 1.5 + 4, CELL_W * 3 - 8, CELL_H * 3 - 8, 22);
    ctx.clip("evenodd");
  }
  ctx.fillStyle = `rgba(70,64,58,${0.45 * smog + 0.05})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (const p of smogPuffs) {
    const x = ((p.x + st.time * p.sp) % (CANVAS_W + 300)) - 150;
    const g = ctx.createRadialGradient(x, p.y, 10, x, p.y, p.r);
    g.addColorStop(0, `rgba(130,122,110,${0.6 * smog + 0.08})`); g.addColorStop(1, "rgba(120,112,100,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (gold) { cutGold(ctx, gold); board.drawImage(smogLayer, 0, 0); ctx = board; }
  for (const p of clean) {
    ctx.strokeStyle = `rgba(170,255,210,${0.25 + 0.1 * Math.sin(st.time * 2 + p.c)})`; ctx.lineWidth = 2;
    roundRect(ctx, p.x - CELL_W * 1.5 + 4, p.y - CELL_H * 1.5 + 4, CELL_W * 3 - 8, CELL_H * 3 - 8, 22); ctx.stroke();
  }
}

function drawZap(ctx, p) {
  ctx.save();
  ctx.lineJoin = "round";
  for (const [w, col] of [[7, `rgba(140,120,255,${p.life * 1.6})`], [2.5, `rgba(235,250,255,${p.life * 3})`]]) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < p.pts.length - 1; i++) {
      const a = p.pts[i], b = p.pts[i + 1];
      if (i === 0) ctx.moveTo(a.x, a.y);
      for (let k = 1; k <= 6; k++) {
        const f = k / 6, j = k === 6 ? 0 : Math.sin(p.seed + i * 7 + k * 3.1 + p.life * 40) * 12;
        ctx.lineTo(a.x + (b.x - a.x) * f + j, a.y + (b.y - a.y) * f - j * 0.6);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawPreview(ctx, st, ui) {
  if (!ui.hover || !ui.selected || st.status !== "playing") return;
  const cell = cellAt(ui.hover.x, ui.hover.y);
  if (!cell) return;
  const x = BOARD_X + cell.c * CELL_W, y = BOARD_Y + cell.r * CELL_H;
  const occupied = !!st.grid[cell.r][cell.c];
  const ok = ui.selected === "recall" ? occupied && !st.gardener : canPlant(st, ui.selected, cell.r, cell.c) && (!st.gardener || handPlantOk(st, ui.selected, cell.r, cell.c));
  ctx.fillStyle = ok ? "rgba(255,231,94,.18)" : "rgba(255,77,109,.18)";
  roundRect(ctx, x + 4, y + 4, CELL_W - 8, CELL_H - 8, 10); ctx.fill();
  if (ok && PLANTS[ui.selected]) {
    const c = cellCenter(cell.r, cell.c);
    ctx.save(); ctx.globalAlpha = 0.5;
    drawPlant(ctx, ui.selected, c.x, c.y, 1, st.time);
    ctx.restore();
  }
}

export function render(ctx, st, ui) {
  const ts = st.timeStop;
  if (!ts) {
    renderScene(ctx, st, ui);
    drawSmogGray(ctx, st);
    const gf = st.pops.find((p) => p.kind === "goldflash");
    if (gf) { ctx.fillStyle = `rgba(255,236,150,${gf.life * 0.85})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H); }
    const fl = st.pops.find((p) => p.kind === "flash");
    if (fl) { ctx.fillStyle = `rgba(255,255,255,${fl.life * 1.6})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H); }
    return;
  }
  // Root Access: the world goes grey and still while the platinum finger works
  const grey = Math.min(1, ts.t / 0.35);
  renderScene(ctx, st, ui);
  // desaturate what's already drawn (a blend fill is much cheaper than a canvas filter)
  ctx.save();
  ctx.globalCompositeOperation = "saturation";
  ctx.fillStyle = `rgba(128,128,128,${grey})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = `rgba(10,14,30,${0.3 * grey})`; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.restore();
  drawRootAccess(ctx, st, ts);
}

// A giant glowing platinum finger, pointing down; (x, y) is the fingertip.
function drawFinger(ctx, x, y, s = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s); ctx.globalAlpha = alpha;
  ctx.shadowColor = "#d8f3ff"; ctx.shadowBlur = 24;
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, "#8fa3b8"); g.addColorStop(0.35, "#f4fbff"); g.addColorStop(0.6, "#cfdbe6"); g.addColorStop(1, "#7d8fa3");
  ctx.fillStyle = g; ctx.strokeStyle = "#5c6b7d"; ctx.lineWidth = 2.5;
  // the hand above, then the long index finger
  ctx.beginPath(); ctx.roundRect(-46, -230, 92, 90, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-24, -160, 48, 160, 24); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // knuckle creases and the nail
  ctx.strokeStyle = "rgba(90,105,125,.7)"; ctx.lineWidth = 2;
  for (const ky of [-112, -62]) { ctx.beginPath(); ctx.moveTo(-14, ky); ctx.quadraticCurveTo(0, ky + 6, 14, ky); ctx.stroke(); }
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.strokeStyle = "rgba(120,140,160,.8)";
  ctx.beginPath(); ctx.roundRect(-13, -34, 26, 28, 10); ctx.fill(); ctx.stroke();
  // a glint
  ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.beginPath(); ctx.ellipse(-9, -130, 4, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRootAccess(ctx, st, ts) {
  const t = ts.t, END = ROOT_ACCESS_DUR;
  const cx = CANVAS_W / 2, cy = CANVAS_H / 2;
  // speed lines bursting from the middle
  if (t > 0.5 && t < END - 0.4) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = "rgba(230,245,255,.55)";
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996 + Math.floor(t * 30) * 0.7;
      const r0 = 120 + ((i * 53 + Math.floor(t * 30) * 37) % 200);
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * (r0 + 220), Math.sin(a) * (r0 + 220)); ctx.stroke();
    }
    ctx.restore();
  }
  // the flurry: the finger jabs at each Muse in turn, with after-images
  const live = ts.targets.filter((m) => t >= m.pokeAt - 0.12 && t < m.pokeAt + 0.18);
  if (t < 0.7) {
    // descends from the sky
    const k = Math.min(1, t / 0.6);
    const ease = 1 - Math.pow(1 - k, 3);
    drawFinger(ctx, cx, -80 + ease * (cy - 10), 1.2);
  } else if (t < END - 0.5) {
    const targets = live.length ? live : [{ x: cx + Math.sin(t * 40) * 160, y: cy + Math.cos(t * 33) * 90, pokeAt: Math.floor(t * 12) / 12 + 0.04 }];
    for (const m of targets) {
      const d = t - m.pokeAt; // <0 winding up, >0 retracting
      const lift = Math.abs(d) * 220;
      for (let g = 3; g >= 1; g--) drawFinger(ctx, m.x + g * 12 * Math.sign(d || 1), m.y - 28 - lift - g * 26, 0.8, 0.14 * (4 - g));
      drawFinger(ctx, m.x, m.y - 28 - lift, 0.8);
    }
  } else {
    // pulls back up as time is about to resume
    const k = (t - (END - 0.5)) / 0.5;
    drawFinger(ctx, cx, cy - 10 - k * k * 600, 1.2);
  }
  // impact stars
  for (const p of st.pops) {
    if (p.kind !== "impact") continue;
    const k = 1 - p.life / 0.45;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.seed);
    ctx.fillStyle = `rgba(255,248,200,${1 - k})`; ctx.strokeStyle = `rgba(255,140,60,${1 - k})`; ctx.lineWidth = 3;
    const R = 18 + k * 34, r = R * 0.42;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const rr = i % 2 ? r : R; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // big title and poke counter
  const ta = Math.min(1, t / 0.25) * (t > END - 0.3 ? Math.max(0, (END - t) / 0.3) : 1);
  ctx.save(); ctx.globalAlpha = ta; ctx.textAlign = "center";
  ctx.font = "900 64px Trebuchet MS"; ctx.lineWidth = 8; ctx.strokeStyle = "#1a1030";
  const wob = t < 0.6 ? (0.6 - t) * 20 * Math.sin(t * 60) : 0;
  ctx.strokeText("ROOT ACCESS!", cx + wob, 96); ctx.fillStyle = "#eef8ff"; ctx.shadowColor = "#9fe8ff"; ctx.shadowBlur = 18;
  ctx.fillText("ROOT ACCESS!", cx + wob, 96);
  ctx.shadowBlur = 0;
  if (ts.pokes > 0) {
    ctx.font = "900 34px Trebuchet MS"; ctx.fillStyle = "#ffe27a"; ctx.strokeStyle = "#3a2000"; ctx.lineWidth = 5;
    const txt = `sudo poke ×${ts.pokes}`;
    ctx.strokeText(txt, cx, 140); ctx.fillText(txt, cx, 140);
  }
  ctx.font = "bold 16px Trebuchet MS"; ctx.fillStyle = "rgba(230,240,255,.85)";
  ctx.fillText("time.stop()", cx, CANVAS_H - 14);
  ctx.restore();
}

function renderScene(ctx, st, ui) {
  drawBackground(ctx, st);
  drawPreview(ctx, st, ui);
  // plants and muses row by row so overlaps look right
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = st.grid[r][c];
      if (!p) continue;
      if (PLANTS[p.type].dropEvery && p.period) {
        // Mongo Leaf (and Kanopy Leaf) charges up: dim right after making dew, bright and glowing just before the next one
        const charge = Math.max(0, Math.min(1, 1 - p.timer / p.period));
        const ready = charge > 0.85;
        const pulse = ready ? 0.75 + 0.25 * Math.sin(st.time * 12) : 1;
        const glow = ctx.createRadialGradient(p.x, p.y - 4, 4, p.x, p.y - 4, 30 + 16 * charge);
        glow.addColorStop(0, `rgba(255,244,122,${0.75 * charge * charge * pulse})`);
        glow.addColorStop(1, "rgba(255,244,122,0)");
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(p.x, p.y - 4, 46 + 16 * charge, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        // (a golden skin dims more gently and never loses its colour, so it always reads as gold)
        ctx.filter = goldSkin(p.type) ? `brightness(${0.9 + 0.3 * charge})` : `brightness(${0.4 + 0.85 * charge}) saturate(${0.5 + 0.8 * charge})`;
        drawPlant(ctx, p.type, p.x, p.y + 2, 1, p.bob, { hit: p.flash > 0.02, plant: p });
        ctx.restore();
        // charge meter under the pot
        ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(p.x - 18, p.y + 30, 36, 4);
        ctx.fillStyle = ready ? "#fff47a" : "#8fffe6"; ctx.fillRect(p.x - 18, p.y + 30, 36 * charge, 4);
      } else {
        // wince while being eaten: a quick shudder
        const shudder = p.chewed > 0 ? Math.sin(st.time * 60) * 2.5 : 0;
        // taken over by the Overseer: it turns around to fire at the Grove
        if (p.backfire > 0) { ctx.save(); ctx.translate(p.x, 0); ctx.scale(-1, 1); ctx.translate(-p.x, 0); }
        drawPlant(ctx, p.type, p.x + shudder, p.y + 2, 1, p.bob, {
          hit: p.flash > 0.02, firing: p.firing > 0.06, plant: p,
        });
        if (p.backfire > 0) ctx.restore();
      }
      // boss abilities: a frozen Mongo Leaf, or a plant "acquired" by the Overseer
      const frozen = p.type === "leaf" && st.time < (st.dewFrozenUntil || 0);
      if (frozen || p.hijacked > 0 || p.backfire > 0) {
        ctx.save();
        ctx.fillStyle = frozen ? "rgba(150,220,255,.38)" : `rgba(170,90,255,${0.3 + 0.1 * Math.sin(st.time * 8)})`;
        ctx.strokeStyle = frozen ? "rgba(220,245,255,.9)" : "rgba(220,170,255,.9)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(p.x - 32, p.y - 38, 64, 72, 12); ctx.fill(); ctx.stroke();
        ctx.font = "18px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(frozen ? "❄" : p.assimilated ? "⬢" : "💼", p.x + 22, p.y - 22);
        ctx.restore();
      }
      if (PLANTS[p.type].checksum) {
        // Checksum Clover: a faint green square over the 3x3 it guards
        ctx.save(); ctx.strokeStyle = `rgba(125,255,154,${0.22 + 0.08 * Math.sin(st.time * 2 + p.c)})`; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
        roundRect(ctx, p.x - CELL_W * 1.5 + 6, p.y - CELL_H * 1.5 + 6, CELL_W * 3 - 12, CELL_H * 3 - 12, 16); ctx.stroke(); ctx.restore();
      }
      if (p.lockedBy) {
        // locked in by a Lock Drone: an amber cage of chains over the plant
        ctx.save();
        ctx.fillStyle = `rgba(255,170,50,${0.16 + 0.06 * Math.sin(st.time * 6)})`;
        ctx.strokeStyle = "rgba(255,200,110,.85)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(p.x - 32, p.y - 38, 64, 72, 12); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(200,205,215,.8)"; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(p.x - 30, p.y - 30); ctx.lineTo(p.x + 30, p.y + 28); ctx.moveTo(p.x + 30, p.y - 30); ctx.lineTo(p.x - 30, p.y + 28); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (PLANTS[p.type].lifetime) {
        // a ring that empties as the plant's lifetime runs out (turns orange near the end)
        const left = Math.max(0, 1 - (p.age || 0) / PLANTS[p.type].lifetime);
        ctx.save();
        ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(p.x + 28, p.y - 30, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = left < 0.25 ? `rgba(255,150,70,${0.7 + 0.3 * Math.sin(st.time * 10)})` : "#9dffc8"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x + 28, p.y - 30, 10, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (p.doom) {
        // the Oracle's Prophecy: a violet eye over a plant that's about to be struck
        const k = 0.6 + 0.4 * Math.sin(st.time * 10);
        ctx.save();
        ctx.fillStyle = `rgba(150,90,255,${0.18 + 0.12 * k})`; ctx.strokeStyle = `rgba(210,170,255,${k})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(p.x - 32, p.y - 38, 64, 72, 12); ctx.fill(); ctx.stroke();
        ctx.translate(p.x, p.y - 52);
        ctx.fillStyle = "#1a1030"; ctx.beginPath(); ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#c9a2ff"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#c9a2ff"; ctx.shadowColor = "#c9a2ff"; ctx.shadowBlur = 10 * k;
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (p.chewed > 0) {
        // sweat drop + "slowed" mark so you can see it's struggling
        ctx.fillStyle = "#8fd8ff";
        ctx.beginPath(); ctx.ellipse(p.x + 20, p.y - 34 + Math.sin(st.time * 6) * 2, 3.5, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffb0c8"; ctx.font = "bold 11px Trebuchet MS"; ctx.textAlign = "center";
        ctx.fillText("chomp!", p.x - 14, p.y - 36);
      }
      if (p.hp < p.maxHp) {
        ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(p.x - 22, p.y + 38, 44, 4);
        ctx.fillStyle = "#7dff9a"; ctx.fillRect(p.x - 22, p.y + 38, 44 * (p.hp / p.maxHp), 4);
      }
    }
    for (const m of st.muses) {
      if (m.lane !== r) continue;
      if (m.type === "rampage" && m.warn > 0) {
        // the lane flashes red before a Rampager charges through
        const y = BOARD_Y + r * CELL_H, a = 0.18 + 0.14 * Math.sin(st.time * 18);
        ctx.fillStyle = `rgba(255,50,40,${a})`; ctx.fillRect(BOARD_X, y + 3, BOARD_W, CELL_H - 6);
        ctx.fillStyle = "#ffdddd"; ctx.font = "bold 20px Trebuchet MS"; ctx.textAlign = "right";
        ctx.fillText("⚠ STAMPEDE ⟵", CANVAS_W - 16, y + CELL_H / 2 + 7);
        continue;
      }
      if (m.type === "rampage") {
        // dust and speed lines behind the charge
        ctx.strokeStyle = "rgba(255,200,180,.5)"; ctx.lineWidth = 3;
        for (let k = 0; k < 4; k++) { const yy = m.y - 20 + k * 12; ctx.beginPath(); ctx.moveTo(m.x + 40, yy); ctx.lineTo(m.x + 90 + k * 14, yy); ctx.stroke(); }
        ctx.fillStyle = "rgba(150,130,110,.35)";
        for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(m.x + 50 + k * 22, m.y + 26 - (k % 2) * 6, 10 + k * 3, 0, Math.PI * 2); ctx.fill(); }
      }
      // hard mode: bigger enemies, scaled up from their feet
      if (m.big) { ctx.save(); ctx.translate(m.x, m.y + 30); ctx.scale(HARD.size, HARD.size); ctx.translate(-m.x, -m.y - 30); }
      if (m.ghost) { ctx.save(); ctx.globalAlpha = 0.45; drawMuse(ctx, m); ctx.restore(); }
      else if (m.phantom) {
        // a hallucination: looks real at a glance, but it flickers and slips sideways now and then
        ctx.save(); ctx.globalAlpha = 0.6 + 0.3 * Math.sin(st.time * 9 + m.phase * 3);
        const slip = Math.sin(st.time * 23 + m.phase) > 0.9 ? 6 : 0;
        ctx.translate(slip, 0); drawMuse(ctx, m); ctx.restore();
      } else drawMuse(ctx, m);
      if (m.solving > 0 && !m.solved && m.attacking) {
        // a bot working on a Captcha Cactus: a little puzzle over its head
        ctx.save(); ctx.fillStyle = "rgba(20,20,40,.8)"; roundRect(ctx, m.x - 13, m.y - 62, 26, 18, 4); ctx.fill();
        ctx.fillStyle = "#ffe75e"; ctx.font = "bold 12px Trebuchet MS"; ctx.textAlign = "center"; ctx.fillText("?" + "…".slice(0, 1), m.x, m.y - 49); ctx.restore();
      }
      if (m.big) ctx.restore();
    }

  }
  for (const s of st.shots) drawDoc(ctx, s.x, s.y, s.spin, SHOT_COLORS[s.kind]);
  for (let r = 0; r < ROWS; r++) {
    const rb = st.rollbacks[r];
    if (rb.state === "rolling") drawRollback(ctx, rb.x, cellCenter(r, 0).y + 6, rb.spin, st.time, true);
  }
  drawSmog(ctx, st);
  if (st.act3) {
    // Lantern Lichen light over its row and the rows next to it
    for (const p of st.grid.flat()) if (p && PLANTS[p.type].lantern) {
      const y0 = BOARD_Y + Math.max(0, p.r - 1) * CELL_H, y1 = BOARD_Y + Math.min(ROWS, p.r + 2) * CELL_H;
      const g = ctx.createLinearGradient(p.x, 0, CANVAS_W, 0);
      g.addColorStop(0, `rgba(255,229,138,${0.16 + 0.04 * Math.sin(st.time * 2.4)})`); g.addColorStop(1, "rgba(255,229,138,0.03)");
      ctx.fillStyle = g; ctx.fillRect(p.x - 20, y0, CANVAS_W - p.x + 20, y1 - y0);
    }
    // air-gapped lanes (level 14): off the network, yours to plant by hand
    for (let r = 0; r < ROWS; r++) if (airGapped(st, r)) {
      const y = BOARD_Y + r * CELL_H;
      ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = "rgba(125,255,154,.55)"; ctx.lineWidth = 2;
      roundRect(ctx, BOARD_X + CELL_W + 3, y + 4, BOARD_W - CELL_W - 6, CELL_H - 8, 12); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(125,255,154,.75)"; ctx.font = "bold 12px Trebuchet MS"; ctx.textAlign = "right";
      ctx.fillText("AIR-GAPPED · you plant here", BOARD_X + BOARD_W - 10, y + 16); ctx.restore();
    }
    // a lane the player pinged: arrows pointing the gardener at it
    if (st.ping && st.ping.until > st.time) {
      const y = BOARD_Y + st.ping.r * CELL_H, a = 0.35 + 0.25 * Math.sin(st.time * 8);
      ctx.save(); ctx.strokeStyle = `rgba(255,79,216,${a + 0.3})`; ctx.lineWidth = 3; roundRect(ctx, BOARD_X + 2, y + 3, BOARD_W - 4, CELL_H - 6, 12); ctx.stroke();
      ctx.fillStyle = `rgba(255,79,216,${a})`; ctx.font = "bold 15px Trebuchet MS"; ctx.textAlign = "left";
      ctx.fillText("▶ help here", BOARD_X + 8, y + 18); ctx.restore();
    }
    drawRain(ctx, st);
    drawSync(ctx, st);
  }
  if (st.gardener) drawGardenerTV(ctx, st);
  // level 10: Muses fighting on our side, drawn over the smog so they stand out
  for (let r = 0; r < ROWS; r++) for (const a of st.allies || []) if (a.lane === r) drawAllyMuse(ctx, a);
  const ev = st.goldenEvent;
  if (ev?.phase === "golden" && ev.architect) {
    // the Architect powering up: gold energy rising from the ground into him
    const a = ev.architect, k = Math.min(1, (st.time - ev.at - 4.5) / 2.3);
    ctx.save();
    for (let j = 0; j < 16; j++) {
      const ph = ((st.time * 1.5) + j / 16) % 1;
      ctx.fillStyle = `rgba(255,${200 + j * 3},80,${(1 - ph) * k})`;
      ctx.fillRect(a.x - 60 + j * 8 + Math.sin(j * 3 + st.time * 5) * 5, a.y + 40 - ph * 140, 3, 14);
    }
    ctx.restore();
  }
  // tutorial pointer: a bouncing arrow over whatever to look at
  const tp = st.tutorial?.point;
  if (tp) {
    const bob = Math.abs(Math.sin(st.time * 5)) * 10;
    ctx.save(); ctx.translate(tp.x, tp.y - bob);
    ctx.fillStyle = "#ffe75e"; ctx.strokeStyle = "#3a2a00"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-12, -14); ctx.lineTo(-5, -14); ctx.lineTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(5, -14); ctx.lineTo(12, -14); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  for (const p of st.pops) {
    if (p.kind === "zap") { drawZap(ctx, p); continue; }
    if (p.kind === "lash") {
      // Migration Vine whipping a Lock Drone off a plant
      const k = p.life / 0.45, mx = (p.x1 + p.x2) / 2, my = Math.min(p.y1, p.y2) - 40;
      ctx.save(); ctx.lineCap = "round";
      for (const [w, col] of [[8, `rgba(40,140,60,${k})`], [3.5, `rgba(170,255,150,${k})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(p.x1, p.y1); ctx.quadraticCurveTo(mx, my, p.x2, p.y2); ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (p.kind === "gust") {
      // Fan Palm: wind streaks racing down the row
      const k = 1 - p.life / 0.6;
      ctx.save(); ctx.strokeStyle = `rgba(210,240,255,${0.7 * (1 - k)})`; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const yy = p.y - 28 + i * 14, x0 = p.x + k * p.len * 0.8 + (i % 2) * 20;
        ctx.beginPath(); ctx.moveTo(x0, yy); ctx.quadraticCurveTo(x0 + 40, yy - 6, x0 + 80, yy); ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (p.kind === "beam") {
      // Neon Nettle's laser, right across its row
      const k = p.life / 0.35;
      ctx.save(); ctx.lineCap = "round";
      for (const [w, col] of [[12, `rgba(94,242,255,${0.35 * k})`], [4, `rgba(230,255,255,${k})`]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(CANVAS_W, p.y); ctx.stroke();
      }
      ctx.restore();
      continue;
    }
    if (p.kind === "smite") {
      // the Prophecy strikes: a violet bolt from above
      const k = p.life / 0.6;
      ctx.save(); ctx.fillStyle = `rgba(200,160,255,${0.6 * k})`;
      ctx.fillRect(p.x - 10 * k, 0, 20 * k, p.y);
      ctx.strokeStyle = `rgba(240,220,255,${k})`; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 20 + (1 - k) * 40, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      continue;
    }
    if (p.kind === "splat") {
      const k = 1 - p.life / 0.3;
      ctx.fillStyle = `rgba(${p.color || "183,255,90"},${1 - k})`;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3;
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * k * 16, p.y + Math.sin(a) * k * 16, 3, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.kind === "poof") {
      const k = 1 - p.life / 0.5;
      ctx.strokeStyle = `rgba(${p.color || "199,125,255"},${1 - k})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 10 + k * 40, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1;
    } else if (p.kind === "blast") {
      const k = 1 - p.life / 0.7;
      if (p.bomb === "row") {
        const h = CELL_H * (1 - k * 0.6);
        ctx.fillStyle = `rgba(199,125,255,${0.7 * (1 - k)})`;
        ctx.fillRect(BOARD_X, p.y - h / 2, BOARD_W, h);
        ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
        ctx.fillRect(BOARD_X + k * BOARD_W, p.y - 4, 40, 8);
      } else {
        ctx.fillStyle = `rgba(255,80,80,${0.55 * (1 - k)})`;
        roundRect(ctx, p.x - CELL_W * 1.5, p.y - CELL_H * 1.5, CELL_W * 3, CELL_H * 3, 16); ctx.fill();
        ctx.strokeStyle = `rgba(255,220,120,${1 - k})`; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(p.x, p.y, 20 + k * 120, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1;
      }
    } else if (p.kind === "text") {
      ctx.fillStyle = `rgba(${p.color || "143,255,230"},${Math.min(1, p.life)})`; ctx.font = `bold ${p.big ? 24 : 16}px Trebuchet MS`; ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y);
    }
  }
  for (const d of st.drops) drawDrop(ctx, d);
}
