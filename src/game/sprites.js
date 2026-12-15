// Original character drawings, made of canvas shapes.
import { MUSES, PLANTS } from "./config.js";
import { GREEN } from "./skins.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Mongo's face: round cream head, little ears, pink nose, white patch on one eye.
// How open a talking mouth is at time t: quick syllables with short pauses between words.
export function mouthOpen(t) {
  const word = Math.sin(t * 4.3) + Math.sin(t * 2.1) * 0.6 > -0.4 ? 1 : 0.15;
  return word * (0.35 + 0.45 * Math.abs(Math.sin(t * 11)));
}

// talk: 0 = mouth closed, 1 = wide open (animated by the caller while speaking)
// pal: a skin palette (skins.js) for a gilded face; leave it out for Mongo's own colours
export function drawMongoFace(ctx, s, lookX, blink, hit, talk = 0, pal = GREEN) {
  ctx.save(); ctx.scale(s, s);
  const skin = hit ? "#ffffff" : pal.skin;
  ctx.fillStyle = hit ? "#ffffff" : pal.ear;
  ctx.beginPath(); ctx.arc(-15, -15, 8, 0, Math.PI * 2); ctx.arc(15, -15, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(0, 0, 21, 19, 0, 0, Math.PI * 2); ctx.fill();
  // white patch around the right eye
  ctx.fillStyle = pal.patch;
  ctx.beginPath(); ctx.ellipse(10, -4, 8, 9, 0.3, 0, Math.PI * 2); ctx.fill();
  // eyes
  ctx.fillStyle = "#1b1030";
  for (const ex of [-8, 10]) {
    if (blink) ctx.fillRect(ex - 3 + lookX, -5, 6, 1.5);
    else { ctx.beginPath(); ctx.arc(ex + lookX, -4, 2.6, 0, Math.PI * 2); ctx.fill(); }
  }
  // nose + mouth
  ctx.fillStyle = "#f28c96";
  ctx.beginPath(); ctx.ellipse(2, 4, 5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  if (talk > 0.05) {
    // open, talking mouth with a little tongue
    const h = 1 + talk * 2.4, w = 3.2 + talk * 0.8;
    ctx.fillStyle = "#5a1f2a";
    ctx.beginPath(); ctx.ellipse(2, 11.5, w, h, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f28c96";
    if (talk > 0.5) { ctx.beginPath(); ctx.ellipse(2, 11.5 + h * 0.45, w * 0.55, h * 0.35, 0, 0, Math.PI * 2); ctx.fill(); }
    // eyebrows lift while speaking
    ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 1.4;
    for (const ex of [-8, 10]) { ctx.beginPath(); ctx.moveTo(ex - 3 + lookX, -10 - talk * 0.8); ctx.lineTo(ex + 3 + lookX, -11 - talk * 0.8); ctx.stroke(); }
  } else {
    ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-1, 11); ctx.lineTo(5, 11); ctx.stroke();
  }
  ctx.restore();
}
export function leaf(ctx, x, y, len, wid, ang, fill, vein) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.5, wid, 0, 0); ctx.fill();
  ctx.strokeStyle = vein; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(len - 3, 0); ctx.stroke();
  ctx.restore();
}
export function stemAndPot(ctx, t, pal = GREEN) {
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 33, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = pal.stem; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(Math.sin(t * 2) * 4, 18, 0, 6); ctx.stroke();
  leaf(ctx, 0, 24, 18, 6, -0.4, pal.leafMid, pal.vein);
  leaf(ctx, 0, 26, 18, 6, Math.PI + 0.4, pal.leafMid, pal.vein);
  ctx.fillStyle = pal.pot;
  ctx.beginPath(); ctx.ellipse(0, 31, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (pal.rim) { ctx.strokeStyle = pal.rim; ctx.lineWidth = 1.5; ctx.stroke(); }
}

// Mongo Leaf: Mongo's face in a ring of glowing leaves. Makes dew.
// pal: the golden skin from the Grove shop (skins.js); left out, it's green.
export function drawLeafPlant(ctx, x, y, s, t, hit, talk = 0, _plant, pal = GREEN) {
  talk = +talk || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t, pal);
  ctx.translate(0, -6 - talk * 1);
  ctx.rotate(Math.sin(t * 1.5) * 0.06 + (talk > 0 ? Math.sin(t * 7) * 0.02 : 0));
  const glow = 0.5 + Math.sin(t * 3) * 0.5;
  ctx.shadowColor = pal.glow; ctx.shadowBlur = 8 * glow;
  for (let i = 0; i < 10; i++) {
    // leaves rustle while it talks
    const rustle = talk > 0 ? Math.sin(t * 16 + i * 1.7) * 0.03 : 0;
    leaf(ctx, 0, 0, 36 + talk * 1 * Math.sin(t * 12 + i), 9, (i / 10) * Math.PI * 2 + t * 0.15 + rustle, i % 2 ? pal.leafA : pal.leafB, pal.vein);
  }
  ctx.shadowBlur = 0;
  drawMongoFace(ctx, 1, 0, Math.sin(t * 0.9) > 0.97, hit, talk, pal);
  ctx.restore();
}

// Brace Sprout: one Twin Brace head on a stem, in a pot.
export function drawBraceSprout(ctx, x, y, s, t, hit, firing, _plant, pal = GREEN) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t, pal);
  const sway = Math.sin(t * 2.2) * 5;
  ctx.strokeStyle = pal.stem; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-3, 0, sway * 0.8, -8); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.translate(x + sway * 0.8 * s, y - 10 * s); ctx.rotate(sway * 0.025);
  drawBraceHead(ctx, 0, 0, 0.74 * s, t, hit, firing, pal);
  ctx.restore();
}

// One Brace head: Mongo's face cradled by two curled leaves shaped like { }.
export function drawBraceHead(ctx, x, y, s, t, hit, firing, pal = GREEN) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.translate(0, -6);
  const open = firing ? 3 : 0;
  ctx.strokeStyle = pal.brace; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.shadowColor = pal.braceGlow; ctx.shadowBlur = 6;
  for (const dir of [-1, 1]) {
    const bx = dir * (27 + open);
    ctx.beginPath();
    ctx.moveTo(bx + dir * 4, -24);
    ctx.quadraticCurveTo(bx - dir * 4, -24, bx - dir * 3, -12);
    ctx.quadraticCurveTo(bx - dir * 2, -2, bx - dir * 9, 0);
    ctx.quadraticCurveTo(bx - dir * 2, 2, bx - dir * 3, 12);
    ctx.quadraticCurveTo(bx - dir * 4, 24, bx + dir * 4, 24);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  leaf(ctx, 0, -18, 16, 6, -1.9, pal.leafMid, pal.vein);
  leaf(ctx, 0, -18, 16, 6, -1.2, pal.leafA, pal.vein);
  drawMongoFace(ctx, 0.95, 1.5, Math.sin(t * 1.1 + 2) > 0.97, hit, 0, pal);
  ctx.restore();
}

// Twin Brace: two Brace Sprout heads sharing one stem.
export function drawTwinBrace(ctx, x, y, s, t, hit, firing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  // the two heads sway back and forth, out of step with each other
  const swayA = Math.sin(t * 2.2) * 6, swayB = Math.sin(t * 2.2 + Math.PI * 0.8) * 6;
  ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 10); ctx.quadraticCurveTo(-4, -2, -10 + swayA, -12);
  ctx.moveTo(0, 10); ctx.quadraticCurveTo(6, 0, 12 + swayB, -2);
  ctx.stroke();
  ctx.restore();
  const tilt = (sway, hx, hy, tt) => {
    ctx.save(); ctx.translate(x + hx * s, y + hy * s); ctx.rotate(sway * 0.025);
    drawBraceHead(ctx, 0, 0, 0.62 * s, tt, hit, firing);
    ctx.restore();
  };
  tilt(swayA, -9 + swayA, -14, t);
  tilt(swayB, 12 + swayB, 2, t + 0.7);
}

// Replica Set Root: a gnarled root stump with Mongo's face. Before failover it
// carries two leafy "replica" buds; after failover it glows with a fresh shell.
export function drawReplicaRoot(ctx, x, y, s, t, hit, firing, plant) {
  const failed = !!plant?.failedOver;
  const dmg = plant ? 1 - plant.hp / plant.maxHp : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 33, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // roots
  ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const [ax, bx] of [[-14, -30], [14, 30], [-4, -16], [6, 20]]) {
    ctx.beginPath(); ctx.moveTo(ax, 22); ctx.quadraticCurveTo((ax + bx) / 2, 34, bx, 32); ctx.stroke();
  }
  // gentle sway from the base
  ctx.translate(0, 26); ctx.rotate(Math.sin(t * 1.3) * 0.035); ctx.scale(1 + Math.sin(t * 2.1) * 0.012, 1 - Math.sin(t * 2.1) * 0.012); ctx.translate(0, -26);
  // stump
  ctx.fillStyle = hit ? "#ffffff" : failed ? "#8a6a45" : "#7a5230";
  ctx.beginPath();
  ctx.moveTo(-26, 26); ctx.lineTo(-28, -18); ctx.quadraticCurveTo(-24, -34, -8, -32);
  ctx.lineTo(0, -38); ctx.lineTo(8, -32); ctx.quadraticCurveTo(24, -34, 28, -18); ctx.lineTo(26, 26); ctx.closePath(); ctx.fill();
  // bark lines
  ctx.strokeStyle = "#4a2f17"; ctx.lineWidth = 2;
  for (const bx of [-18, 18]) { ctx.beginPath(); ctx.moveTo(bx, -20); ctx.quadraticCurveTo(bx * 0.8, 0, bx, 22); ctx.stroke(); }
  // cracks as it takes damage
  if (dmg > 0.25) {
    ctx.strokeStyle = "#2b1a0b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(-4, -20); ctx.lineTo(-12, -10); ctx.stroke();
  }
  ctx.save(); ctx.translate(0, 2); drawMongoFace(ctx, 0.85, 0, Math.sin(t * 0.7) > 0.97, hit); ctx.restore();
  if (!failed) {
    // two replica buds waiting to take over: they bob, pulse and keep in sync
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.shadowColor = "#8be05a"; ctx.shadowBlur = 4 + 8 * pulse;
    leaf(ctx, -10, -34 + Math.sin(t * 2.4) * 2, 14 + pulse * 2, 6, -2.2 + Math.sin(t * 1.7) * 0.15, "#5cbf4a", "#2f7a2a");
    leaf(ctx, 10, -34 + Math.sin(t * 2.4 + 1.6) * 2, 14 + (1 - pulse) * 2, 6, -0.9 - Math.sin(t * 1.7 + 1) * 0.15, "#5cbf4a", "#2f7a2a");
    ctx.shadowBlur = 0;
    // replication blip travelling between the buds
    const k = (t * 0.8) % 1;
    const bx = -14 + 28 * (k < 0.5 ? k * 2 : 2 - k * 2);
    ctx.fillStyle = `rgba(190,255,140,${0.5 + 0.5 * Math.sin(k * Math.PI)})`;
    ctx.beginPath(); ctx.arc(bx, -44 - Math.sin(k * Math.PI * 2) * 3, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // the fresh replica shell
    ctx.strokeStyle = `rgba(139,224,90,${0.5 + Math.sin(t * 4) * 0.3})`; ctx.lineWidth = 3;
    ctx.shadowColor = "#8be05a"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.ellipse(0, -4, 34, 40, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// Index Ivy: a coil of teal, frosty vines around Mongo, with a little # tag.
export function drawIndexIvy(ctx, x, y, s, t, hit, firing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -6);
  ctx.strokeStyle = "#2a9d8f"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = i / 40 * Math.PI * 3.2 + t * 0.6;
    const r = 30 - i * 0.25;
    const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.9;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + t * 0.6;
    leaf(ctx, Math.cos(a) * 26, Math.sin(a) * 23, 13, 5, a + 1.2, i % 2 ? "#5ef2c8" : "#3cc9b0", "#1c6b5e");
  }
  drawMongoFace(ctx, 0.92, 1.5, Math.sin(t * 0.8 + 1) > 0.97, hit);
  // index tag
  ctx.fillStyle = firing ? "#ffffff" : "#c9fff5";
  roundRect(ctx, 14, -34, 16, 14, 4); ctx.fill();
  ctx.fillStyle = "#16605a"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
  ctx.fillText("#", 22, -23);
  ctx.restore();
}

// Shard Shrub: a round bush with three glowing crystal shards on top.
export function drawShardShrub(ctx, x, y, s, t, hit, firing, plant) {
  const recoil = plant ? Math.max(0, (plant.firing || 0) / 0.12) : firing ? 1 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 33, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#6b4a2c";
  ctx.beginPath(); ctx.ellipse(0, 30, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  // bush, breathing
  ctx.save(); ctx.translate(0, 30); ctx.scale(1 + Math.sin(t * 1.8) * 0.02 + recoil * 0.04, 1 - Math.sin(t * 1.8) * 0.02 - recoil * 0.05); ctx.translate(0, -30);
  for (const [bx, by, br, col] of [[-16, 12, 14, "#2f8f45"], [16, 12, 14, "#2f8f45"], [0, 16, 16, "#37a34f"], [-12, -6, 15, "#3fb35a"], [12, -6, 15, "#3fb35a"], [0, -14, 16, "#48c265"]]) {
    ctx.fillStyle = hit ? "#ffffff" : col;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // recoil burst when it fires three ways
  if (recoil > 0) {
    ctx.strokeStyle = `rgba(255,220,120,${recoil})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -26, 12 + (1 - recoil) * 22, 0, Math.PI * 2); ctx.stroke();
  }
  // shards: slowly orbit and bob, twinkle, kick outward on recoil
  const glow = Math.max(recoil, 0.5 + Math.sin(t * 3) * 0.3);
  ctx.shadowColor = "#ffc85a"; ctx.shadowBlur = 12 * glow;
  [[-14, -0.5], [0, 0], [14, 0.5]].forEach(([sx, ang], i) => {
    const orbit = t * 0.9 + i * 2.1;
    const ox = sx + Math.cos(orbit) * 3 + Math.sin(ang) * recoil * 7;
    const oy = -28 + Math.sin(orbit) * 3 - Math.cos(ang) * recoil * 7;
    ctx.save(); ctx.translate(ox, oy); ctx.rotate(ang + Math.sin(t * 1.4 + i) * 0.15);
    ctx.fillStyle = `rgba(255,${190 + 40 * glow},90,1)`;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(5, 0); ctx.lineTo(0, 6); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    // twinkle
    const tw = Math.max(0, Math.sin(t * 2.3 + i * 2.7) - 0.75) * 4;
    if (tw > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${tw})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(4, -8); ctx.moveTo(0, -12); ctx.lineTo(0, -4); ctx.stroke();
    }
    ctx.restore();
  });
  ctx.shadowBlur = 0;
  ctx.translate(0, 4);
  drawMongoFace(ctx, 0.85, 1, Math.sin(t * 1.3 + 4) > 0.97, hit);
  ctx.restore();
}

// A JSON document projectile: a little card with { } on it.
export function drawDoc(ctx, x, y, spin, rgb) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(spin) * 0.25);
  ctx.shadowColor = `rgb(${rgb})`; ctx.shadowBlur = 10;
  ctx.fillStyle = "#0f1f17";
  roundRect(ctx, -12, -9, 24, 18, 4); ctx.fill();
  ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = `rgb(${rgb})`; ctx.font = "bold 13px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("{}", 0, 1);
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

// The Rollback: a curled-up leafy log hiding in each burrow, marked with a rewind arrow.
export function drawRollback(ctx, x, y, spin, t, rolling) {
  ctx.save(); ctx.translate(x, y);
  if (rolling) {
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.beginPath(); ctx.ellipse(0, 26, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.rotate(rolling ? spin : Math.sin(t * 2) * 0.08);
  ctx.fillStyle = "#7a5230";
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a8774a"; ctx.lineWidth = 2;
  for (const r of [16, 10]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  for (let i = 0; i < 6; i++) leaf(ctx, Math.cos(i) * 20, Math.sin(i) * 20, 12, 5, i, "#5cbf4a", "#2f7a2a");
  ctx.restore();
  // rewind glyph stays upright
  const pulse = rolling ? 1 : 0.6 + Math.sin(t * 3) * 0.4;
  ctx.save(); ctx.translate(x, y);
  ctx.shadowColor = "#5ef2ff"; ctx.shadowBlur = 10 * pulse;
  ctx.fillStyle = `rgba(94,242,255,${0.6 + 0.4 * pulse})`;
  ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("\u21BA", 0, 1);
  ctx.textBaseline = "alphabetic";
  ctx.restore();
}

// A Muse: a fuzzy, hooded plush critter gone cyberpunk. Neon eyes, a
// mischievous grin, an antenna, and stubby legs that waddle toward the Grove.
function fuzz(ctx, cx, cy, rx, ry, spikes, depth) {
  ctx.beginPath();
  for (let i = 0; i <= spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const k = i % 2 === 0 ? 1 : 1 - depth;
    const px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawMuse(ctx, m) {
  if (m.type === "auditor") return drawAuditorWithBar(ctx, m);
  if (MUSES[m.type].lock) return drawLockDrone(ctx, m);
  if (MUSES[m.type].oracle) return drawOracle(ctx, m);
  if (MUSES[m.type].tusker) return drawTusker(ctx, m);
  if (MUSES[m.type].act3 && !MUSES[m.type].assimilated) return drawAct3Foe(ctx, m);
  const def = MUSES[m.type];
  const s = def.size;
  const walk = m.attacking ? 0 : Math.sin(m.phase * 6);
  const glitch = Math.random() < 0.03 ? (Math.random() - 0.5) * 6 : 0;
  const gold = !!m.golden;
  const fur = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#a9e8f0" : gold ? "#ffd84d" : def.color;
  const furDark = gold ? "#d19a1c" : def.dark;
  ctx.save();
  ctx.translate(m.x + glitch, m.y + 4);
  ctx.scale(s, s);
  ctx.rotate(walk * 0.05);
  if (gold) drawPowerAura(ctx, m.phase);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 34, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.fillStyle = furDark;
  ctx.beginPath(); ctx.ellipse(-9, 28 - Math.max(0, walk) * 4, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, 28 - Math.max(0, -walk) * 4, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  // back arm, raised (swipes when attacking)
  const swipe = m.attacking ? Math.sin(m.phase * 14) * 0.6 : Math.sin(m.phase * 3) * 0.15;
  ctx.save(); ctx.translate(12, -6); ctx.rotate(-0.5 + swipe);
  ctx.fillStyle = furDark;
  fuzz(ctx, 0, -14, 7, 15, 10, 0.12); ctx.fill();
  ctx.restore();
  // body + hood as one fuzzy blob
  ctx.fillStyle = fur;
  fuzz(ctx, 0, 8, 22, 22, 26, 0.07); ctx.fill();
  fuzz(ctx, 0, -18, 19, 19, 24, gold ? 0.16 : 0.08); ctx.fill();
  if (gold) {
    // hood fur flared up into spikes
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.32, len = 14 + Math.sin(m.phase * 9 + i * 2) * 3 + (i % 2) * 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.15) * 17, -18 + Math.sin(a - 0.15) * 17);
      ctx.lineTo(Math.cos(a) * (17 + len), -18 + Math.sin(a) * (17 + len));
      ctx.lineTo(Math.cos(a + 0.15) * 17, -18 + Math.sin(a + 0.15) * 17);
      ctx.fill();
    }
  }
  // front arm, hanging
  ctx.fillStyle = furDark;
  ctx.save(); ctx.translate(-18, 4); ctx.rotate(0.3 - swipe * 0.3);
  fuzz(ctx, 0, 6, 6, 12, 9, 0.12); ctx.fill();
  ctx.restore();
  // antenna with a neon tip
  ctx.strokeStyle = "#2a2140"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(4, -35); ctx.lineTo(8, -46); ctx.stroke();
  ctx.fillStyle = def.neon; ctx.shadowColor = def.neon; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(8, -47, 3, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // face window inside the hood
  ctx.fillStyle = "#2a1f3d";
  ctx.beginPath(); ctx.ellipse(-3, -17, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
  // neon eyes: happy arcs normally, angry slants when attacking
  ctx.strokeStyle = m.attacking ? "#ff4d6d" : def.neon;
  ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  // an Assimilated Muse (level 14 on) has the hive's hexagon eyes instead
  if (def.assimilated) for (const ex of [-9, 2]) { hexAt(ctx, ex, -19, 3.4); ctx.stroke(); }
  else for (const ex of [-9, 2]) {
    ctx.beginPath();
    if (m.attacking) { ctx.moveTo(ex - 3, -23); ctx.lineTo(ex + 3, -20); }
    else ctx.arc(ex, -19, 3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // grin (opens and closes while talking)
  ctx.fillStyle = def.neon;
  if (m.talk > 0.05) { ctx.beginPath(); ctx.ellipse(-3.5, -12, 4 + m.talk * 0.4, 1 + m.talk * 1.6, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(-3.5, -13, 4, 0, Math.PI); ctx.fill(); }
  ctx.shadowBlur = 0;
  // glitch scanline over the face
  if (Math.sin(m.phase * 9) > 0.85) {
    ctx.fillStyle = "rgba(94,242,255,.5)";
    ctx.fillRect(-16, -19 + Math.sin(m.phase * 30) * 6, 26, 2);
  }
  if (m.type === "mega") {
    // a little neon visor band across the hood for the big one
    ctx.strokeStyle = "#ff5fa2"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -18, 21, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }
  if (m.type === "scout") {
    // a recruiter's lanyard and badge
    ctx.strokeStyle = "#7dff9a"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-3, 10); ctx.lineTo(4, -4); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.fillRect(-8, 9, 10, 8);
    ctx.fillStyle = "#7dff9a"; ctx.fillRect(-6, 11, 6, 1.5); ctx.fillRect(-6, 14, 4, 1.5);
  }
  if (m.type === "merger") {
    // two Muses stitched into one: a glowing seam down the middle
    ctx.strokeStyle = "#ffd35e"; ctx.lineWidth = 2; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(-3, -36); ctx.lineTo(-3, 30); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (m.type === "overseer") drawOverseerGear(ctx, m.phase);
  ctx.restore();
  if (MUSES[m.type].boss && !m.noBar) {
    const w = 90, y = m.y - 50 * s - 14;
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(m.x - w / 2, y, w, 8);
    ctx.fillStyle = "#ffe75e"; ctx.fillRect(m.x - w / 2, y, w * Math.max(0, m.hp / m.maxHp), 8);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.strokeRect(m.x - w / 2, y, w, 8);
  } else if (m.hp < m.maxHp) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(m.x - 20, m.y - 52 * s, 40, 5);
    ctx.fillStyle = "#ff5fa2"; ctx.fillRect(m.x - 20, m.y - 52 * s, 40 * (m.hp / m.maxHp), 5);
  }
}

export function drawDrop(ctx, o) {
  if (o.kind === "watt") return drawWattSpark(ctx, o);
  const pulse = 1 + Math.sin(o.phase * 5) * 0.1;
  const fading = !o.collecting && o.life < 2 ? 0.5 + 0.5 * Math.sin(o.phase * 20) : 1;
  ctx.save();
  ctx.globalAlpha = fading;
  ctx.translate(o.x, o.y);
  // expanding "collect me" ring
  if (!o.collecting) {
    const k = (o.phase * 0.9) % 1;
    ctx.strokeStyle = `rgba(255, 240, 120, ${0.9 * (1 - k)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 18 + k * 22, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#fff47a"); g.addColorStop(0.6, "#5effc8"); g.addColorStop(1, "rgba(60,255,200,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
  // drop shape
  ctx.fillStyle = "#8fffe6"; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -13);
  ctx.bezierCurveTo(7, -4, 10, 2, 10, 5); ctx.arc(0, 5, 10, 0, Math.PI); ctx.bezierCurveTo(-10, 2, -7, -4, 0, -13);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.beginPath(); ctx.ellipse(-3.5, 3, 2.2, 3.5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}


// Max-power aura: flickering golden flames, rising sparks and the odd crackle.
export function drawPowerAura(ctx, t, strength = 1) {
  ctx.save();
  ctx.globalAlpha = strength;
  const g = ctx.createRadialGradient(0, -6, 6, 0, -6, 62);
  g.addColorStop(0, "rgba(255,240,150,.55)"); g.addColorStop(1, "rgba(255,200,40,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -6, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,214,60,.55)";
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const up = Math.max(0, -Math.sin(a)); // flames lick upward
    const r = (i % 2 ? 40 : 48 + up * 26) + Math.sin(t * 14 + i * 1.9) * 5;
    ctx.lineTo(Math.cos(a) * r * 0.85, -2 + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const k = (t * 1.3 + i / 8) % 1;
    ctx.fillStyle = `rgba(255,255,200,${1 - k})`;
    ctx.fillRect(Math.sin(i * 7.3) * 34, 30 - k * 90, 2, 6);
  }
  if (Math.sin(t * 23) > 0.85) {
    ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); let x = -30 + Math.random() * 60, y = -60;
    ctx.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += (Math.random() - 0.5) * 18; y += 14; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.restore();
}

// The Overseer's look: the old gardener's straw hat over a Muse hood, a tie and a gold visor.
function drawOverseerGear(ctx, t) {
  // gold visor
  ctx.strokeStyle = "#ffe75e"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe75e"; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(-15, -21); ctx.lineTo(9, -21); ctx.stroke();
  ctx.shadowBlur = 0;
  // tie
  ctx.fillStyle = "#ffe75e";
  ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(0, -4); ctx.lineTo(-1, 2); ctx.lineTo(1, 16); ctx.lineTo(-3, 20); ctx.lineTo(-7, 16); ctx.lineTo(-5, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(-14, -6); ctx.lineTo(-3, -2); ctx.lineTo(8, -6); ctx.lineTo(4, 0); ctx.lineTo(-3, -2); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill();
  // straw hat, tilted
  ctx.save(); ctx.translate(-2, -38); ctx.rotate(-0.12 + Math.sin(t * 2) * 0.03);
  drawStrawHat(ctx);
  ctx.restore();
}

function drawStrawHat(ctx) {
  ctx.fillStyle = "#e9c46a"; ctx.strokeStyle = "#a8832f"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, 0); ctx.bezierCurveTo(-14, -16, 14, -16, 14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3f9b4b"; ctx.fillRect(-14, -5, 28, 4);
  ctx.fillStyle = "#7bd65a";
  ctx.beginPath(); ctx.ellipse(10, -6, 6, 3, -0.6, 0, Math.PI * 2); ctx.fill();
}

// The Architect: the Grove's old Head Gardener. A tall leafy gardener with a
// straw hat, round glasses and a watering can. Fictional character.
export function drawArchitect(ctx, x, y, s, t, talking = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sway = Math.sin(t * 1.6) * 0.04;
  ctx.rotate(sway);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(0, 46, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
  // legs (stems) and boots
  ctx.strokeStyle = "#3f7a33"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-8, 20); ctx.lineTo(-9, 40); ctx.moveTo(8, 20); ctx.lineTo(9, 40); ctx.stroke();
  ctx.fillStyle = "#5a3b22";
  ctx.beginPath(); ctx.ellipse(-11, 43, 8, 4, 0, 0, Math.PI * 2); ctx.ellipse(11, 43, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  // body: leafy overalls
  ctx.fillStyle = "#4fae45";
  ctx.beginPath(); ctx.ellipse(0, 6, 20, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2f6fae";
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-13, 0, 26, 24, 6) : ctx.rect(-13, 0, 26, 24); ctx.fill();
  ctx.fillStyle = "#e9c46a"; ctx.beginPath(); ctx.arc(-8, 3, 2, 0, Math.PI * 2); ctx.arc(8, 3, 2, 0, Math.PI * 2); ctx.fill();
  // leaf collar
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#7bd65a" : "#55b843";
    ctx.beginPath(); ctx.ellipse(-15 + i * 6, -14, 6, 3, (i - 2.5) * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  // arm with watering can
  ctx.strokeStyle = "#4fae45"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(26, 12); ctx.stroke();
  ctx.fillStyle = "#8fb8c9";
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(22, 10, 16, 13, 3) : ctx.rect(22, 10, 16, 13); ctx.fill();
  ctx.strokeStyle = "#8fb8c9"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(38, 14); ctx.lineTo(46, 6); ctx.stroke();
  // other arm waving while talking
  ctx.strokeStyle = "#4fae45"; ctx.lineWidth = 6;
  const wave = talking ? Math.sin(t * 8) * 0.5 : 0;
  ctx.save(); ctx.translate(-16, -2); ctx.rotate(0.5 + wave);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, 16); ctx.stroke();
  ctx.restore();
  // head
  ctx.fillStyle = "#f3d3a4";
  ctx.beginPath(); ctx.ellipse(0, -30, 16, 15, 0, 0, Math.PI * 2); ctx.fill();
  // round glasses
  ctx.strokeStyle = "#2a1f3d"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(-6, -31, 4.5, 0, Math.PI * 2); ctx.moveTo(10.5, -31); ctx.arc(6, -31, 4.5, 0, Math.PI * 2);
  ctx.moveTo(-1.5, -31); ctx.lineTo(1.5, -31); ctx.stroke();
  ctx.fillStyle = "#2a1f3d";
  const blink = Math.sin(t * 2.3) > 0.97;
  for (const ex of [-6, 6]) {
    if (blink) ctx.fillRect(ex - 2, -31, 4, 1); else { ctx.beginPath(); ctx.arc(ex, -31, 1.6, 0, Math.PI * 2); ctx.fill(); }
  }
  // leafy mustache and mouth
  ctx.fillStyle = "#55b843";
  ctx.beginPath(); ctx.ellipse(-4, -23, 5, 2, 0.3, 0, Math.PI * 2); ctx.ellipse(4, -23, 5, 2, -0.3, 0, Math.PI * 2); ctx.fill();
  if (talking) { const o = mouthOpen(t); ctx.fillStyle = "#7a2f2f"; ctx.beginPath(); ctx.ellipse(0, -20, 2.2 + o * 0.4, 0.7 + o * 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
  // hat
  ctx.save(); ctx.translate(0, -43); drawStrawHat(ctx); ctx.restore();
  ctx.restore();
}

// Drop Bloom: a red bulb that swells and glows as its fuse burns, then pops.
export function drawDropBloom(ctx, x, y, s, t, hit, firing, plant) {
  const fuse = PLANTS.drop.fuse;
  const k = plant ? Math.max(0, Math.min(1, 1 - plant.timer / fuse)) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -8 + Math.sin(t * 2) * 1.5);
  const shake = k > 0.5 ? (Math.random() - 0.5) * 4 * k : 0;
  ctx.translate(shake, 0);
  const swell = 1 + k * 0.25 + Math.sin(t * (4 + k * 20)) * 0.03;
  ctx.scale(swell, swell);
  // petals around the bulb
  for (let i = 0; i < 5; i++) leaf(ctx, 0, 4, 22, 8, Math.PI * 0.6 + i * 0.45 + Math.PI * 0.05, "#c2334a", "#7a1426");
  // bulb
  ctx.shadowColor = "#ff4d6d"; ctx.shadowBlur = 8 + 20 * k;
  const g = ctx.createRadialGradient(-6, -10, 3, 0, -2, 24);
  g.addColorStop(0, hit ? "#ffffff" : "#ff8a9a"); g.addColorStop(1, hit ? "#ffffff" : k > 0.5 && Math.sin(t * 30) > 0 ? "#ffef7a" : "#d11f3f");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, -2, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // tiny "db" mark
  ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
  ctx.fillText("db", 0, -15);
  ctx.translate(0, 4);
  drawMongoFace(ctx, 0.6, 0, k > 0 ? false : Math.sin(t * 1.1) > 0.97, hit);
  ctx.restore();
}

// TTL Thistle: a spiky purple thistle with a countdown ring; expires its row.
export function drawTTLThistle(ctx, x, y, s, t, hit, firing, plant) {
  const fuse = PLANTS.ttl.fuse;
  const k = plant ? Math.max(0, Math.min(1, 1 - plant.timer / fuse)) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -10);
  ctx.rotate(Math.sin(t * 1.4) * 0.05);
  // spiky crown
  const n = 14;
  ctx.fillStyle = hit ? "#ffffff" : "#9b5de5";
  ctx.beginPath();
  for (let i = 0; i <= n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + t * 0.4;
    const r = i % 2 ? 22 : 30 + Math.sin(t * 3 + i) * 1.5 + k * 6;
    ctx.lineTo(Math.cos(a) * r, -4 + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
  // green cup under the head
  ctx.fillStyle = "#3f9b4b";
  ctx.beginPath(); ctx.ellipse(0, 18, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hit ? "#ffffff" : "#c79bff";
  ctx.beginPath(); ctx.arc(0, -4, 21, 0, Math.PI * 2); ctx.fill();
  // countdown ring (idle: a slow ticking hand)
  ctx.strokeStyle = "#ffe75e"; ctx.lineWidth = 3; ctx.shadowColor = "#ffe75e"; ctx.shadowBlur = 6 + 10 * k;
  ctx.beginPath();
  if (plant) ctx.arc(0, -4, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k));
  else { const a = Math.floor(t * 2) * (Math.PI / 6); ctx.moveTo(0, -4); ctx.lineTo(Math.sin(a) * 25, -4 - Math.cos(a) * 25); }
  ctx.stroke(); ctx.shadowBlur = 0;
  drawMongoFace(ctx, 0.7, 0, Math.sin(t * 0.9 + 2) > 0.97, hit);
  ctx.restore();
}

// ---- Act II ----
// Thermal Moss: a low cushion of green moss that soaks up vent heat. It warms from green through
// amber to a white-gold glow as its next Watt charges, then cools back to green when it puffs one out.
const mixHex = (a, b, k) => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) + (((pb >> sh) & 255) - ((pa >> sh) & 255)) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
// green -> warm amber -> white-gold, for heat 0..1
const heatHex = (cool, warm, hot, k) => (k < 0.6 ? mixHex(cool, warm, k / 0.6) : mixHex(warm, hot, (k - 0.6) / 0.4));
export function drawThermalMoss(ctx, x, y, s, t, hit, firing, plant) {
  const every = PLANTS.moss.wattEvery;
  // heat follows the real Watt charge on the board; cards and demos loop a slow heat-up
  const k = plant ? Math.max(0, Math.min(1, 1 - Math.max(0, plant.timer) / every)) : (t * 0.25) % 1;
  const h = k * k; // stays green for most of the charge, then warms quickly
  const throb = k > 0.85 ? 0.5 + 0.5 * Math.sin(t * 18) : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 30, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // heat glow under and around the cushion: brighter as it charges, so it still reads in grey smog
  const glow = ctx.createRadialGradient(0, 14, 4, 0, 14, 46);
  glow.addColorStop(0, `rgba(255,${Math.round(200 - 60 * h)},70,${0.04 + 0.5 * h + 0.12 * throb})`); glow.addColorStop(1, "rgba(255,140,40,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 14, 46, 0, Math.PI * 2); ctx.fill();
  // moss cushion: overlapping bumps, swelling slightly as it heats
  const swell = 1 + 0.05 * h + 0.03 * throb;
  const top = heatHex("#7fd65a", "#d9b23e", "#ffe9a8", h), base = heatHex("#2e7a36", "#8a6420", "#c0701c", h * 0.85);
  const bumps = [[-20, 18, 13], [20, 18, 13], [-9, 10, 15], [10, 10, 15], [0, 20, 16]];
  for (const [bx, by, br] of bumps) {
    const yy = by + Math.sin(t * 2 + bx) * 0.8, r = br * swell;
    if (hit) ctx.fillStyle = "#fff";
    else {
      const g = ctx.createRadialGradient(bx - r * 0.3, yy - r * 0.45, r * 0.1, bx, yy, r);
      g.addColorStop(0, top); g.addColorStop(0.55 * h, top); g.addColorStop(1, base);
      ctx.fillStyle = g;
    }
    ctx.beginPath(); ctx.arc(bx, yy, r, 0, Math.PI * 2); ctx.fill();
  }
  // spore tips: pale green when cool, glowing embers when hot
  ctx.fillStyle = hit ? "#fff" : heatHex("#c4f28a", "#ffc24a", "#fff6d0", k);
  if (k > 0.4) { ctx.shadowColor = "#ffb040"; ctx.shadowBlur = 10 * (k - 0.4) / 0.6 + 4 * throb; }
  for (let i = 0; i < 14; i++) { const a = i * 2.4; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, 14 + Math.sin(a) * 8, 2.2 + 0.8 * k, 0, Math.PI * 2); ctx.fill(); }
  ctx.shadowBlur = 0;
  // rising heat wisps appear once it's warm
  const wisp = Math.max(0, (k - 0.3) / 0.7);
  if (wisp > 0) {
    ctx.strokeStyle = `rgba(255,${Math.round(240 - 30 * h)},170,${0.85 * wisp})`; ctx.lineWidth = 1.6 + wisp;
    for (let i = -1; i <= 1; i++) {
      const ph = (t * (1 + wisp) + i * 0.7) % 1;
      ctx.beginPath(); ctx.moveTo(i * 14, -4 - ph * 20);
      ctx.bezierCurveTo(i * 14 + 6, -10 - ph * 20, i * 14 - 6, -16 - ph * 20, i * 14, -22 - ph * 20); ctx.stroke();
    }
  }
  ctx.translate(0, 4); ctx.scale(0.72, 0.72);
  drawMongoFace(ctx, 1, 0, Math.sin(t * 0.9 + 2) > 0.97, hit);
  ctx.restore();
}

// Arc Orchid: a tall violet orchid whose petals crackle with electricity.
export function drawArcOrchid(ctx, x, y, s, t, hit, firing, plant) {
  const zap = plant ? Math.min(1, (plant.firing || 0) / 0.2) : firing ? 1 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -8);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.62 + Math.sin(t * 2 + i) * 0.04;
    ctx.save(); ctx.rotate(a + Math.PI / 2);
    const g = ctx.createLinearGradient(0, 0, 0, -32);
    g.addColorStop(0, "#7a3cff"); g.addColorStop(1, zap ? "#e8f6ff" : "#c9a2ff");
    ctx.fillStyle = hit ? "#fff" : g;
    ctx.beginPath(); ctx.ellipse(0, -20, 10, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // little sparks
  ctx.strokeStyle = `rgba(160,230,255,${0.4 + 0.6 * zap})`; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const a = t * 3 + i * 2.1, r = 30;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r - 10);
    ctx.lineTo(Math.cos(a + 0.2) * (r + 6), Math.sin(a + 0.2) * (r + 6) - 14);
    ctx.lineTo(Math.cos(a + 0.35) * (r + 2), Math.sin(a + 0.35) * (r + 2) - 18); ctx.stroke();
  }
  drawMongoFace(ctx, 0.9, 1, Math.sin(t * 0.8 + 3) > 0.97, hit);
  // watt badge
  ctx.fillStyle = "#ffd65a"; roundRect(ctx, 14, -38, 16, 15, 4); ctx.fill();
  ctx.fillStyle = "#4a3000"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡", 22, -26);
  ctx.restore();
}

// Licence Auditor: a boxy grey clipboard bot in a tie, armoured, plodding.
export function drawAuditor(ctx, m) {
  const def = MUSES.auditor;
  const walk = m.attacking ? 0 : Math.sin(m.phase * 4);
  const body = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#a9e8f0" : def.color;
  ctx.save(); ctx.translate(m.x, m.y + 4); ctx.scale(def.size, def.size);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 34, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // treads
  ctx.fillStyle = "#3b3f4a"; roundRect(ctx, -20, 22 + walk, 40, 12, 5); ctx.fill();
  ctx.fillStyle = "#6b7080"; for (let i = -15; i <= 15; i += 10) { ctx.beginPath(); ctx.arc(i, 28 + walk, 3, 0, Math.PI * 2); ctx.fill(); }
  // armoured body
  ctx.fillStyle = body; ctx.strokeStyle = def.dark; ctx.lineWidth = 3;
  roundRect(ctx, -20, -10, 40, 34, 6); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-14, -4); ctx.lineTo(14, -4); ctx.moveTo(-14, 16); ctx.lineTo(14, 16); ctx.stroke();
  // tie
  ctx.fillStyle = "#b8322a"; ctx.beginPath(); ctx.moveTo(-3, -8); ctx.lineTo(3, -8); ctx.lineTo(5, 10); ctx.lineTo(0, 15); ctx.lineTo(-5, 10); ctx.closePath(); ctx.fill();
  // head: a monitor with a stern visor
  ctx.fillStyle = body; ctx.strokeStyle = def.dark; ctx.lineWidth = 3;
  roundRect(ctx, -17, -40, 34, 28, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#1a1c24"; roundRect(ctx, -12, -34, 24, 12, 3); ctx.fill();
  ctx.fillStyle = def.neon; ctx.fillRect(-9, -30 + (m.attacking ? Math.sin(m.phase * 20) : 0), 7, 3); ctx.fillRect(2, -30, 7, 3);
  ctx.strokeStyle = def.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -48); ctx.stroke();
  ctx.fillStyle = def.neon; ctx.beginPath(); ctx.arc(0, -49, 3, 0, Math.PI * 2); ctx.fill();
  // clipboard held out front (stamps you when it attacks)
  const stamp = m.attacking ? Math.abs(Math.sin(m.phase * 10)) * 6 : 0;
  ctx.save(); ctx.translate(-24, 2 - stamp); ctx.rotate(-0.15);
  ctx.fillStyle = "#a6713c"; roundRect(ctx, -10, -14, 20, 26, 3); ctx.fill();
  ctx.fillStyle = "#f4f1e6"; ctx.fillRect(-7, -10, 14, 19);
  ctx.fillStyle = "#9aa0ad"; for (let i = 0; i < 4; i++) ctx.fillRect(-5, -7 + i * 4, 10, 1.5);
  ctx.fillStyle = "#c9ccd4"; ctx.fillRect(-4, -16, 8, 4);
  ctx.restore();
  ctx.restore();
}

function drawAuditorWithBar(ctx, m) {
  drawAuditor(ctx, m);
  if (m.hp < m.maxHp && !m.noBar) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(m.x - 22, m.y - 62, 44, 4);
    ctx.fillStyle = "#ff6b3d"; ctx.fillRect(m.x - 22, m.y - 62, 44 * Math.max(0, m.hp / m.maxHp), 4);
  }
}

// Tusker: Monolith's machine-elephant. Cobalt plating with steel-grey ears, legs and trunk rings, a
// glowing silver eye and seams (Belcher and Rampager glow orange),
// steel tusks, and a segmented trunk that whips forward when it attacks. Faces left.
// Variants by type: tusker (standard), calf (small and quick), bull (heavy, horned brow).
export function drawTusker(ctx, m) {
  const def = MUSES[m.type];
  const walk = m.attacking ? 0 : Math.sin(m.phase * 5);
  const plate = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#a9d8e6" : def.color;
  const nr = [1, 3, 5].map((k) => parseInt(def.neon.slice(k, k + 2), 16)).join(","); // the glow lines take the neon colour
  const dark = def.dark, red = def.neon; // "red" is the glow colour (silver, or orange for Belcher and Rampager)
  const glow = 0.6 + 0.4 * Math.sin(m.phase * 4);
  ctx.save(); ctx.translate(m.x, m.y + 6); ctx.scale(def.size, def.size);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(4, 30, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  // legs: four pillars with glowing joints
  const legs = [[-14, walk], [-4, -walk], [12, -walk], [22, walk]];
  for (const [lx, ph] of legs) {
    ctx.fillStyle = dark; roundRect(ctx, lx - 5, 8 - Math.max(0, ph) * 3, 10, 22, 3); ctx.fill();
    ctx.fillStyle = `rgba(${nr},${0.5 * glow})`; ctx.fillRect(lx - 4, 16 - Math.max(0, ph) * 3, 8, 2);
    ctx.fillStyle = "#2a2c33"; roundRect(ctx, lx - 6, 26 - Math.max(0, ph) * 3, 12, 5, 2); ctx.fill();
  }
  // body: armoured barrel
  ctx.fillStyle = plate; ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(8, -2, 27, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // plate seams glowing
  ctx.strokeStyle = `rgba(${nr},${0.55 * glow + 0.2})`; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(-2, 14); ctx.moveTo(12, -20); ctx.lineTo(14, 16); ctx.moveTo(26, -12); ctx.lineTo(28, 10); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 2); ctx.lineTo(30, 2); ctx.stroke();
  // circuit dots
  ctx.fillStyle = red; for (const [cx, cy] of [[4, -10], [20, -6], [8, 8]]) { ctx.beginPath(); ctx.arc(cx, cy, 1.6, 0, Math.PI * 2); ctx.fill(); }
  if (def.belch) { // Smog Belcher: a riveted smokestack on its back, coughing out soot
    ctx.fillStyle = dark; roundRect(ctx, 10, -44, 12, 30, 2); ctx.fill();
    ctx.fillStyle = "#24252a"; ctx.fillRect(8, -48, 16, 6);
    ctx.fillStyle = `rgba(255,90,40,${0.5 + 0.5 * glow})`; ctx.fillRect(12, -30, 8, 2);
    for (let k = 0; k < 4; k++) {
      const ph = (m.phase * 0.7 + k / 4) % 1;
      ctx.fillStyle = `rgba(90,86,80,${0.6 * (1 - ph)})`;
      ctx.beginPath(); ctx.arc(16 + ph * 18, -52 - ph * 34, 5 + ph * 10, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (def.reboot && !m.rebooted) { // Hot Spare: a little backup rack strapped on its back, LEDs blinking
    ctx.fillStyle = "#1c1e24"; roundRect(ctx, 4, -34, 22, 18, 2); ctx.fill();
    ctx.strokeStyle = "#3c404b"; ctx.lineWidth = 1.5; roundRect(ctx, 4, -34, 22, 18, 2); ctx.stroke();
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
      ctx.fillStyle = Math.sin(m.phase * (4 + k) + i * 2) > 0 ? red : "#2a3a30";
      ctx.fillRect(8 + k * 6, -31 + i * 5, 3, 2);
    }
  }
  if (m.rebooting > 0) { // rebooting: flickering, with a spinner over its head
    ctx.globalAlpha = 0.5 + 0.5 * (Math.sin(m.phase * 30) > 0 ? 1 : 0);
    ctx.strokeStyle = red; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(8, -46, 8, m.phase * 8, m.phase * 8 + 4.2); ctx.stroke();
  }
  // tail cable
  ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(34, -4); ctx.quadraticCurveTo(42, 0 + walk * 2, 40, 10); ctx.stroke();
  // ear: big riveted plate
  ctx.fillStyle = dark; ctx.strokeStyle = "#1e2026"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-10, -22); ctx.quadraticCurveTo(10, -26, 8, -4); ctx.quadraticCurveTo(4, 10, -8, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = `rgba(${nr},${0.4 * glow})`; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-4, -18); ctx.quadraticCurveTo(6, -18, 4, -4); ctx.stroke();
  // head
  ctx.fillStyle = plate; ctx.strokeStyle = dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(-20, -10, 15, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (m.type === "bull") { // heavy brow plate with horns
    ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-34, -18); ctx.lineTo(-8, -24); ctx.lineTo(-10, -16); ctx.lineTo(-32, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c9ccd4"; ctx.beginPath(); ctx.moveTo(-16, -23); ctx.lineTo(-12, -34); ctx.lineTo(-10, -22); ctx.fill();
  }
  // glowing eye
  ctx.fillStyle = red; ctx.shadowColor = red; ctx.shadowBlur = 8 * glow;
  ctx.beginPath(); ctx.ellipse(-25, -13, 3.6, 2.6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  // trunk: segmented, swinging forward when attacking
  const swing = m.attacking ? Math.sin(m.phase * 12) * 0.5 : Math.sin(m.phase * 2) * 0.12;
  ctx.save(); ctx.translate(-32, -6); ctx.rotate(swing);
  for (let k = 0; k < 6; k++) {
    const sx = -k * 3.2, sy = k * 5.2, w = 7 - k * 0.6;
    ctx.fillStyle = k % 2 ? dark : plate; ctx.beginPath(); ctx.ellipse(sx, sy, w, 3.4, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = `rgba(${nr},${glow})`; ctx.beginPath(); ctx.arc(-18, 30, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // tusks: steel, curved forward
  ctx.strokeStyle = "#dfe3ea"; ctx.lineWidth = m.type === "calf" ? 2.5 : 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-28, 0); ctx.quadraticCurveTo(-42, 6, -44, -4); ctx.stroke();
  ctx.lineCap = "butt";
  ctx.restore();
  if (m.hp < m.maxHp && !m.noBar) {
    const s = def.size;
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(m.x - 20, m.y - 40 * s, 40, 5);
    ctx.fillStyle = "#ff4646"; ctx.fillRect(m.x - 20, m.y - 40 * s, 40 * Math.max(0, m.hp / m.maxHp), 5);
  }
}

// Scrubber Fern: curling green fronds around a round air filter; sparkles of clean air drift off it.
export function drawScrubberFern(ctx, x, y, s, t, hit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -6);
  // clean-air shimmer
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 46);
  g.addColorStop(0, "rgba(170,255,210,.28)"); g.addColorStop(1, "rgba(170,255,210,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
  // fronds: long feathery leaves with little leaflets
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55 + Math.sin(t * 1.6 + i) * 0.05;
    ctx.save(); ctx.rotate(a + Math.PI / 2);
    ctx.strokeStyle = hit ? "#fff" : "#2f9e57"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -22, 0, -38); ctx.stroke();
    ctx.fillStyle = hit ? "#fff" : "#4fd27c";
    for (let k = 1; k < 7; k++) {
      const yy = -k * 5.5, w = 7 - k * 0.7;
      ctx.beginPath(); ctx.ellipse(-w * 0.7 + 2, yy, w, 2.2, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(w * 0.7 + 2, yy, w, 2.2, 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // filter ring behind the face
  ctx.strokeStyle = "#cfe9dd"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(120,200,160,.7)"; ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + t * 0.6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 19, Math.sin(a) * 19); ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); ctx.stroke(); }
  drawMongoFace(ctx, 0.85, 0, Math.sin(t * 0.9 + 5) > 0.97, hit);
  // sparkles
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.6 + i / 3) % 1;
    ctx.fillStyle = `rgba(220,255,235,${1 - ph})`;
    ctx.beginPath(); ctx.arc(Math.sin(i * 2 + t) * 26, -30 - ph * 26, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Storm Orchid: a bigger, darker bloom with three forked prongs that crackle with lightning.
export function drawStormOrchid(ctx, x, y, s, t, hit, firing, plant) {
  const zap = plant ? Math.min(1, (plant.firing || 0) / 0.2) : firing ? 1 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -10);
  // three tall forked prongs rising behind the bloom, each tipped with a spark
  ctx.strokeStyle = hit ? "#fff" : "#9fb2d8"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (const a of [-0.5, 0, 0.5]) {
    const ex = Math.sin(a) * 52, ey = -Math.cos(a) * 52;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(ex, ey);
    ctx.lineTo(ex - 6, ey - 8); ctx.moveTo(ex, ey); ctx.lineTo(ex + 6, ey - 8); ctx.stroke();
    const on = Math.max(zap, Math.sin(t * 9 + a * 7) > 0.5 ? 0.8 : 0.25);
    ctx.fillStyle = `rgba(120,240,255,${on})`; ctx.shadowColor = "#78f0ff"; ctx.shadowBlur = 10 * on;
    ctx.beginPath(); ctx.arc(ex, ey - 6, 4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.lineCap = "butt";
  // dark storm-blue petals with cyan edges
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + Math.PI / 6 + Math.sin(t * 1.5 + i) * 0.04;
    ctx.save(); ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 0, -30);
    g.addColorStop(0, "#14204a"); g.addColorStop(1, zap ? "#e8f6ff" : "#2f6fb0");
    ctx.fillStyle = hit ? "#fff" : g; ctx.strokeStyle = "#62e3ff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(0, -18, 11, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  drawMongoFace(ctx, 0.95, 1, Math.sin(t * 0.8 + 1) > 0.97, hit);
  ctx.fillStyle = "#ffd65a"; roundRect(ctx, 16, -36, 22, 15, 4); ctx.fill();
  ctx.fillStyle = "#4a3000"; ctx.font = "bold 10px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡3", 27, -25);
  ctx.restore();
}

// Coolant Lily: a lily pad floating on the river, with a frosty blue bloom that spits coolant.
export function drawCoolantLily(ctx, x, y, s, t, hit, firing) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.5) * 1.5); ctx.scale(s, s);
  // ripples
  ctx.strokeStyle = "rgba(180,230,255,.35)"; ctx.lineWidth = 1.5;
  const ph = (t * 0.6) % 1;
  ctx.beginPath(); ctx.ellipse(0, 26, 30 + ph * 12, 8 + ph * 3, 0, 0, Math.PI * 2); ctx.stroke();
  // pad with a notch
  ctx.fillStyle = hit ? "#fff" : "#2f8f5a";
  ctx.beginPath(); ctx.ellipse(0, 24, 32, 10, 0, 0.25, Math.PI * 2 - 0.05); ctx.lineTo(0, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#1f6b42"; ctx.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = 0.6 + i * 1.1; ctx.beginPath(); ctx.moveTo(0, 24); ctx.lineTo(Math.cos(a) * 26, 24 + Math.sin(a) * 8); ctx.stroke(); }
  // frosty petals
  ctx.translate(0, -2);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.sin(t + i) * 0.03;
    ctx.save(); ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 0, -26);
    g.addColorStop(0, "#d8f4ff"); g.addColorStop(1, firing ? "#ffffff" : "#7fd3ff");
    ctx.fillStyle = hit ? "#fff" : g;
    ctx.beginPath(); ctx.ellipse(0, -16, 7, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  drawMongoFace(ctx, 0.8, 1, Math.sin(t * 0.9 + 4) > 0.97, hit);
  // frost sparkle
  ctx.fillStyle = "rgba(230,250,255,.9)";
  for (let i = 0; i < 3; i++) { const a = t * 1.3 + i * 2.1; ctx.fillRect(Math.cos(a) * 24 - 1, -10 + Math.sin(a) * 14 - 1, 2.5, 2.5); }
  ctx.restore();
}

// A Watt spark puffed out by Thermal Moss: a glowing orange-gold orb with a lightning bolt. Tap it!
export function drawWattSpark(ctx, o) {
  const pulse = 1 + Math.sin(o.phase * 7) * 0.12;
  const fading = !o.collecting && o.life < 2.5 ? 0.45 + 0.55 * Math.abs(Math.sin(o.phase * 14)) : 1;
  ctx.save(); ctx.globalAlpha = fading; ctx.translate(o.x, o.y);
  if (!o.collecting) {
    const k = (o.phase * 1.1) % 1;
    ctx.strokeStyle = `rgba(255, 170, 60, ${0.9 * (1 - k)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 16 + k * 20, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  g.addColorStop(0, "#fffbe0"); g.addColorStop(0.35, "#ffd65a"); g.addColorStop(0.7, "#ff8a2a"); g.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff6c8"; ctx.strokeStyle = "#7a3a00"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(3, -13); ctx.lineTo(-7, 2); ctx.lineTo(-1, 2); ctx.lineTo(-4, 13); ctx.lineTo(7, -3); ctx.lineTo(1, -3); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Lock Drone: Monolith's flying padlock. A squat cobalt drone on two rotors, one amber eye,
// with a heavy padlock hanging under it on a short chain. Over a plant the shackle snaps shut.
export function drawLockDrone(ctx, m) {
  const def = MUSES[m.type];
  const locked = !!m.locking;
  const bob = Math.sin(m.phase * 4) * (locked ? 1.5 : 4);
  const plate = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#a9d8e6" : def.color;
  const amber = def.neon;
  const glow = 0.6 + 0.4 * Math.sin(m.phase * 5);
  ctx.save(); ctx.translate(m.x, m.y); ctx.scale(def.size, def.size);
  // shadow on the ground
  ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(0, 34, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  const by = (locked ? -62 : -38) + bob; // the drone body floats above the lane, higher over a locked plant
  // chain down to the padlock
  const ly = locked ? 6 : 4 + bob * 0.5;
  ctx.strokeStyle = "#9aa0aa"; ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const yy = by + 10 + k * ((ly - by - 18) / 4); ctx.beginPath(); ctx.ellipse(0, yy + 3, 2, 3.2, 0, 0, Math.PI * 2); ctx.stroke(); }
  // padlock: shackle then body
  ctx.strokeStyle = locked ? "#ffd27a" : "#c9ccd4"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, ly - 4, 8, Math.PI, 0); ctx.lineTo(8, locked ? ly + 2 : ly - 8); ctx.moveTo(-8, ly - 4); ctx.lineTo(-8, ly + 2); ctx.stroke();
  ctx.fillStyle = m.flash > 0 ? "#fff" : locked ? "#f0a72a" : "#d89a2a"; ctx.strokeStyle = "#5a3a08"; ctx.lineWidth = 2;
  roundRect(ctx, -12, ly, 24, 20, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#3a2604"; ctx.beginPath(); ctx.arc(0, ly + 8, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(-1.2, ly + 9, 2.4, 6);
  if (locked) { ctx.fillStyle = `rgba(255,190,80,${0.35 * glow})`; ctx.beginPath(); ctx.arc(0, ly + 10, 20, 0, Math.PI * 2); ctx.fill(); }
  // rotor arms and spinning blades
  ctx.strokeStyle = def.dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-24, by - 6); ctx.lineTo(24, by - 6); ctx.stroke();
  const spin = m.phase * 40;
  for (const sx of [-24, 24]) {
    ctx.fillStyle = "#2a2c33"; ctx.fillRect(sx - 2, by - 12, 4, 7);
    ctx.fillStyle = "rgba(200,210,225,.55)";
    ctx.beginPath(); ctx.ellipse(sx, by - 13, 15 * Math.abs(Math.cos(spin + sx)), 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // body: a squat armoured box
  ctx.fillStyle = plate; ctx.strokeStyle = def.dark; ctx.lineWidth = 2.5;
  roundRect(ctx, -18, by - 8, 36, 20, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = `rgba(255,180,60,${0.4 + 0.4 * glow})`; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-14, by + 6); ctx.lineTo(14, by + 6); ctx.stroke();
  // one amber eye, looking left
  ctx.fillStyle = amber; ctx.shadowColor = amber; ctx.shadowBlur = 8 * glow;
  ctx.beginPath(); ctx.ellipse(-8, by + 1, 4.5, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = "#2a1a00"; ctx.beginPath(); ctx.arc(-9.5, by + 1, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (m.hp < m.maxHp && !m.noBar) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; const hy = m.y - (m.locking ? 86 : 66) * MUSES[m.type].size;
    ctx.fillRect(m.x - 18, hy, 36, 5);
    ctx.fillStyle = "#ffb52e"; ctx.fillRect(m.x - 18, hy, 36 * Math.max(0, m.hp / m.maxHp), 5);
  }
}

// Migration Vine: a coil of bright green vine with grabbing tendrils that reach out to the tiles around it,
// and a little arrow-shaped leaf on top ("we're moving out"). Tendrils whip out when it frees a plant.
export function drawMigrationVine(ctx, x, y, s, t, hit, firing, plant) {
  const lash = plant ? Math.min(1, (plant.firing || 0) / 0.35) : firing ? 1 : 0;
  const ready = plant ? plant.timer <= 0 : true;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -8);
  // tendrils curling out in four directions
  ctx.strokeStyle = hit ? "#fff" : "#3fbf5a"; ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.9 + Math.sin(t * 2 + i) * 0.08;
    const len = 30 + lash * 18;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0);
    const ex = Math.cos(a) * len, ey = Math.sin(a) * len;
    ctx.quadraticCurveTo(Math.cos(a + 0.6) * len * 0.6, Math.sin(a + 0.6) * len * 0.6, ex, ey);
    ctx.stroke();
    // curl at the tip
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex + Math.cos(a) * 4, ey + Math.sin(a) * 4, 4, a, a + Math.PI * 1.5); ctx.stroke();
  }
  ctx.lineCap = "butt";
  // leaves along the coil
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + t * 0.4;
    leaf(ctx, Math.cos(a) * 20, Math.sin(a) * 16, 13, 6, a, hit ? "#fff" : "#5be07a", "#2a8a44");
  }
  // ready glow
  if (ready) {
    const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 34);
    g.addColorStop(0, "rgba(140,255,160,.25)"); g.addColorStop(1, "rgba(140,255,160,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
  }
  drawMongoFace(ctx, 0.85, -1, Math.sin(t * 0.9 + 3) > 0.97, hit);
  // a leaf shaped like an arrow: off we go
  ctx.fillStyle = hit ? "#fff" : "#b6ff7a"; ctx.strokeStyle = "#2a6a30"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(30, -38); ctx.lineTo(26, -30); ctx.lineTo(30, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Firewall Gourd: a squat, ribbed copper-orange gourd with heat-sink fins on top and a brick-pattern
// band (it's a firewall). Glowing cracks open up as it takes damage, and it shimmers with heat.
export function drawFirewallGourd(ctx, x, y, s, t, hit, firing, plant) {
  const dmg = plant ? 1 - plant.hp / plant.maxHp : 0;
  const hot = 0.55 + 0.45 * Math.sin(t * 3);
  ctx.save(); ctx.translate(x, y + 4); ctx.scale(s, s);
  // heat shimmer
  ctx.strokeStyle = `rgba(255,170,90,${0.25 + 0.15 * hot})`; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.7 + i / 3) % 1, wx = -14 + i * 14;
    ctx.beginPath(); ctx.moveTo(wx, -44 - ph * 22); ctx.quadraticCurveTo(wx + 5, -50 - ph * 22, wx, -56 - ph * 22); ctx.stroke();
  }
  // shadow
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 32, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // heat-sink fins on top
  ctx.fillStyle = hit ? "#fff" : "#b87333"; ctx.strokeStyle = "#6a3a14"; ctx.lineWidth = 1.5;
  for (let i = -2; i <= 2; i++) { roundRect(ctx, i * 7 - 2.5, -42 + Math.abs(i) * 3, 5, 14, 1.5); ctx.fill(); ctx.stroke(); }
  // ribbed body
  const g = ctx.createRadialGradient(-8, -10, 6, 0, 0, 40);
  g.addColorStop(0, "#ffb15c"); g.addColorStop(0.6, "#e0702a"); g.addColorStop(1, "#9a4115");
  for (const [rx, w] of [[-18, 16], [18, 16], [0, 22]]) {
    ctx.fillStyle = hit ? "#fff" : g; ctx.strokeStyle = "#7a3510"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(rx, 2, w, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // firewall brick band
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 2, 34, 30, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "rgba(120,40,10,.55)"; ctx.fillRect(-36, 16, 72, 14);
  ctx.strokeStyle = "rgba(255,190,120,.6)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-36, 23); ctx.lineTo(36, 23);
  for (let i = -3; i <= 3; i++) { ctx.moveTo(i * 11, 16); ctx.lineTo(i * 11, 23); ctx.moveTo(i * 11 + 5.5, 23); ctx.lineTo(i * 11 + 5.5, 30); }
  ctx.stroke();
  // glowing cracks as it gets chewed
  if (dmg > 0.33) {
    ctx.strokeStyle = `rgba(255,${200 - dmg * 80},80,${0.6 + 0.4 * hot})`; ctx.lineWidth = 2.5; ctx.shadowColor = "#ff8a2a"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(-18, -6); ctx.lineTo(-22, 4); ctx.lineTo(-14, 12);
    if (dmg > 0.66) { ctx.moveTo(24, -18); ctx.lineTo(16, -8); ctx.lineTo(22, 2); ctx.moveTo(-4, 14); ctx.lineTo(4, 6); ctx.lineTo(0, -2); }
    ctx.stroke(); ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.translate(0, -4);
  drawMongoFace(ctx, 0.72, -1, Math.sin(t * 0.8 + 2) > 0.97, hit);
  ctx.restore();
}

// Fan Palm: palm fronds fanning out around a round server-fan grille whose blades spin;
// the blades blur when it gusts.
export function drawFanPalm(ctx, x, y, s, t, hit, firing, plant) {
  const gust = plant ? Math.min(1, (plant.firing || 0) / 0.5) : firing ? 1 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -8);
  // fronds: long feathered leaves fanning up and out
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI + 0.25 + i * ((Math.PI - 0.5) / 6) + Math.sin(t * 2 + i) * 0.05 + gust * Math.sin(t * 30 + i) * 0.06;
    leaf(ctx, 0, 0, 38, 10, a, hit ? "#fff" : i % 2 ? "#3fa86a" : "#2f9058", "#1d5e38");
  }
  // the fan: a steel ring, spinning blades, a hub with Mongo's face
  ctx.fillStyle = "#2a2d35"; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hit ? "#fff" : "#9aa3b0"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.stroke();
  const spin = t * (6 + gust * 30);
  ctx.save(); ctx.rotate(spin);
  ctx.fillStyle = gust > 0.2 ? "rgba(190,230,255,.35)" : "#b9c4d2";
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -6, 19, 4); ctx.quadraticCurveTo(10, 6, 0, 0); ctx.fill();
  }
  ctx.restore();
  if (gust > 0.2) { ctx.strokeStyle = `rgba(200,240,255,${0.5 * gust})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke(); }
  drawMongoFace(ctx, 0.45, 1, Math.sin(t * 0.8 + 4) > 0.97, hit);
  // watt badge
  ctx.fillStyle = "#ffd65a"; roundRect(ctx, 14, -40, 16, 15, 4); ctx.fill();
  ctx.fillStyle = "#4a3000"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("⚡", 22, -28);
  ctx.restore();
}

// Kanopy Leaf: Mongo Labs' breakthrough. A Mongo Leaf under a broad living canopy of big
// gold-green leaves, with a soft ring of clean air shimmering under it.
export function drawKanopyLeaf(ctx, x, y, s, t, hit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -4);
  const g = ctx.createRadialGradient(0, 0, 8, 0, 0, 50);
  g.addColorStop(0, "rgba(190,255,220,.3)"); g.addColorStop(1, "rgba(190,255,220,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();
  // ring of leaves round the face, like a Mongo Leaf
  for (let i = 0; i < 10; i++) leaf(ctx, 0, 0, 30, 8, (i / 10) * Math.PI * 2 + t * 0.15, i % 2 ? "#7bd65a" : "#55b843", "#2f7a2a");
  // the canopy: big broad leaves arching overhead
  ctx.shadowColor = "#e8ff8a"; ctx.shadowBlur = 8 + 4 * Math.sin(t * 2);
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(t * 1.3 + i) * 0.04;
    leaf(ctx, 0, -14, 40, 15, a, hit ? "#fff" : i % 2 ? "#c6e86a" : "#9fd84a", "#5a8a24");
  }
  ctx.shadowBlur = 0;
  // little motes of clean air drifting off
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.4 + i / 5) % 1;
    ctx.fillStyle = `rgba(220,255,230,${0.8 * (1 - ph)})`;
    ctx.beginPath(); ctx.arc(Math.sin(i * 2.3 + t) * 34, -40 - ph * 26 + i * 4, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(0, 4);
  drawMongoFace(ctx, 0.95, 0, Math.sin(t * 0.9 + 1) > 0.97, hit);
  ctx.restore();
}

// The Oracle: Monolith's fortune-telling AI, the Act II boss. A towering robed seer in deep cobalt
// and gold, rising out of a pool of smog. A great gold halo turns behind a crowned hood with two
// burning eyes, tarot cards circle the halo, and two disembodied hands hover either side of a
// gold-caged orb at the centre of her chest. An original design (style cues only).
const TAROT = ["eye", "moon", "star", "tower", "sun"];
function drawTarot(ctx, kind, w, h, gold, glowCol) {
  const card = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  card.addColorStop(0, "#1d1640"); card.addColorStop(1, "#0b0a1e");
  ctx.fillStyle = card; roundRect(ctx, -w / 2, -h / 2, w, h, 1.6); ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 1; roundRect(ctx, -w / 2, -h / 2, w, h, 1.6); ctx.stroke();
  ctx.strokeStyle = "rgba(217,178,76,.5)"; ctx.lineWidth = 0.6; roundRect(ctx, -w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3, 1); ctx.stroke();
  ctx.fillStyle = glowCol; ctx.strokeStyle = glowCol; ctx.lineWidth = 0.9;
  if (kind === "eye") { ctx.beginPath(); ctx.ellipse(0, 0, 3.4, 1.8, 0, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 0.9, 0, Math.PI * 2); ctx.fill(); }
  else if (kind === "moon") { ctx.beginPath(); ctx.arc(0, 0, 3, 0.6, Math.PI * 2 - 0.6); ctx.arc(1.4, 0, 2.2, Math.PI * 2 - 0.9, 0.9, true); ctx.fill(); }
  else if (kind === "star") { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.3 : 3.4, a = -Math.PI / 2 + (i * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
  else if (kind === "tower") { ctx.fillRect(-1.4, -3, 2.8, 6); ctx.beginPath(); ctx.moveTo(-2.2, -3); ctx.lineTo(0, -5); ctx.lineTo(2.2, -3); ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 2.4, Math.sin(a) * 2.4); ctx.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6); ctx.stroke(); } }
}
function drawHand(ctx, t, side, skin, gold) {
  // a long, carved clockwork hand (ivory with brass knuckle pins) with the palm cupped toward the orb (the orb is at -x once flipped),
  // fingers fanned and slowly flexing like she is weaving something in the air
  ctx.save(); ctx.scale(side, 1);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  // wisp of smoke trailing from the wrist, where an arm should be
  const wg = ctx.createLinearGradient(2, 4, 12, 14);
  wg.addColorStop(0, "rgba(150,130,230,.45)"); wg.addColorStop(1, "rgba(150,130,230,0)");
  ctx.fillStyle = wg; ctx.beginPath(); ctx.moveTo(0.5, 3); ctx.quadraticCurveTo(8, 6 + Math.sin(t * 2) * 1.5, 13, 15); ctx.lineTo(9, 16); ctx.quadraticCurveTo(4, 9, -1.5, 5); ctx.closePath(); ctx.fill();
  // palm
  ctx.fillStyle = skin; ctx.strokeStyle = "rgba(20,16,60,.55)"; ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(-1.5, 4.5); ctx.quadraticCurveTo(-3.4, 0, -2.2, -3.6); ctx.lineTo(2.2, -3.2); ctx.quadraticCurveTo(3.2, 0.5, 2, 4.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = gold; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.arc(0, 0.6, 1.6, 0, Math.PI * 2); ctx.stroke();
  // four long fingers, two joints each, tipped with dark claws
  const bases = [[-2, -3.4], [-0.6, -3.7], [0.8, -3.6], [2, -3.2]];
  for (let i = 0; i < 4; i++) {
    const flex = Math.sin(t * 1.5 + i * 0.8) * 0.12;
    const len = [4.2, 4.8, 4.5, 3.6][i];
    let a1 = -2.05 + i * 0.22 + flex;
    const [bx, by] = bases[i];
    const kx = bx + Math.cos(a1) * len, ky = by + Math.sin(a1) * len;
    const a2 = a1 - 0.45 - flex;
    const tx = kx + Math.cos(a2) * len * 0.85, ty = ky + Math.sin(a2) * len * 0.85;
    ctx.strokeStyle = skin; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(tx, ty); ctx.stroke();
    // clockwork joints: a brass pin at every knuckle
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(bx, by, 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(kx, ky, 0.65, 0, Math.PI * 2); ctx.fill();
    // claw
    ctx.fillStyle = "#2a1f55";
    ctx.beginPath(); ctx.moveTo(tx + Math.cos(a2 + 1.57) * 0.55, ty + Math.sin(a2 + 1.57) * 0.55);
    ctx.lineTo(tx + Math.cos(a2 - 0.2) * 1.9, ty + Math.sin(a2 - 0.2) * 1.9);
    ctx.lineTo(tx + Math.cos(a2 - 1.57) * 0.55, ty + Math.sin(a2 - 1.57) * 0.55); ctx.closePath(); ctx.fill();
  }
  // thumb, reaching toward the orb
  const ta = -2.75 + Math.sin(t * 1.2) * 0.1;
  ctx.strokeStyle = skin; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-2.4, 1.5); ctx.lineTo(-2.4 + Math.cos(ta) * 3.6, 1.5 + Math.sin(ta) * 3.6); ctx.lineTo(-2.4 + Math.cos(ta) * 3.6 + Math.cos(ta - 0.5) * 2.6, 1.5 + Math.sin(ta) * 3.6 + Math.sin(ta - 0.5) * 2.6); ctx.stroke();
  // gold bracer cuff with a gem
  ctx.fillStyle = gold; ctx.beginPath(); ctx.ellipse(0.3, 5.2, 3.2, 1.4, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#e0306e"; ctx.beginPath(); ctx.arc(0.3, 5.2, 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
export function drawOracle(ctx, m) {
  const def = MUSES.oracle;
  const t = m.phase;
  const hover = Math.sin(t * 1.4) * 3;
  const hit = m.flash > 0;
  const gold = hit ? "#ffffff" : "#e0b84e", goldDark = "#8c6a1e", teal = hit ? "#fff" : "#2f8f96";
  const neon = def.neon;
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  // flare: 0-1. In battle it is on while she attacks; cutscenes pass glow to light the orb on chosen lines
  const flare = typeof m.glow === "number" ? m.glow : m.attacking ? 1 : 0;
  ctx.save(); ctx.translate(m.x, m.y + 4); ctx.scale(def.size * 0.62, def.size * 0.62);
  // smog boiling up where her feet should be
  for (let k = 0; k < 9; k++) {
    const ph = (t * 0.35 + k / 9) % 1;
    ctx.fillStyle = `rgba(120,118,140,${0.4 * (1 - ph)})`;
    ctx.beginPath(); ctx.ellipse(-36 + k * 9 + Math.sin(t * 0.8 + k) * 5, 34 - ph * 22, 13 + ph * 12, 6 + ph * 5, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.translate(0, hover);
  // ---- the halo, with tarot cards orbiting it ----
  const hx = 0, hy = -92;
  ctx.save(); ctx.translate(hx, hy);
  const hg = ctx.createRadialGradient(0, 0, 10, 0, 0, 48);
  hg.addColorStop(0, `rgba(160,120,255,${0.25 + 0.15 * pulse})`); hg.addColorStop(1, "rgba(160,120,255,0)");
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, 48, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = "#ffe7a0"; ctx.shadowBlur = 10 * pulse;
  ctx.strokeStyle = gold; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = goldDark; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 31, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke();
  // rune ticks turning slowly between the rings
  ctx.save(); ctx.rotate(t * 0.15);
  ctx.strokeStyle = "rgba(224,184,78,.8)"; ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 32); ctx.lineTo(Math.cos(a) * (i % 3 ? 34 : 35.5), Math.sin(a) * (i % 3 ? 34 : 35.5)); ctx.stroke(); }
  ctx.restore();
  // inner orrery: a thin ring and a little planet
  ctx.save(); ctx.rotate(-t * 0.4);
  ctx.strokeStyle = "rgba(120,220,230,.55)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#9ff0ff"; ctx.beginPath(); ctx.arc(24, 0, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // five tarot cards riding the halo, each tilted out along it
  for (let i = 0; i < TAROT.length; i++) {
    const a = t * 0.35 + (i * Math.PI * 2) / TAROT.length;
    const bob = Math.sin(t * 2 + i) * 1.5;
    ctx.save(); ctx.translate(Math.cos(a) * 46, Math.sin(a) * 46 + bob); ctx.rotate(a + Math.PI / 2);
    ctx.shadowColor = neon; ctx.shadowBlur = 6;
    drawTarot(ctx, TAROT[i], 11, 17, gold, i % 2 ? "#9ff0ff" : neon);
    ctx.shadowBlur = 0;
    ctx.restore();
  }
  ctx.restore();
  // ---- the robe ----
  const rg = ctx.createLinearGradient(0, -62, 0, 34);
  rg.addColorStop(0, hit ? "#fff" : "#2c52a8"); rg.addColorStop(0.55, hit ? "#fff" : "#1a2f6e"); rg.addColorStop(1, hit ? "#fff" : "#0b1230");
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.moveTo(-16, -58);
  ctx.bezierCurveTo(-30, -30, -40, 0, -46, 30);
  for (let i = 0; i <= 9; i++) ctx.lineTo(-46 + i * 10.2, 30 + (i % 2 ? 7 : 0) + Math.sin(t * 2.4 + i) * 2.5);
  ctx.bezierCurveTo(40, 0, 30, -30, 16, -58);
  ctx.closePath(); ctx.fill();
  // folds
  ctx.strokeStyle = "rgba(5,10,30,.45)"; ctx.lineWidth = 1.6;
  for (const fx of [-26, -14, 14, 26]) { ctx.beginPath(); ctx.moveTo(fx * 0.4, -40); ctx.quadraticCurveTo(fx * 0.8, -6, fx * 1.2 + Math.sin(t + fx) * 2, 30); ctx.stroke(); }
  // centre panel: teal with a gold border and a diamond pattern
  ctx.fillStyle = hit ? "#fff" : "#1f5f6a";
  ctx.beginPath(); ctx.moveTo(-8, -34); ctx.lineTo(8, -34); ctx.lineTo(13, 30); ctx.lineTo(-13, 30); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = "rgba(224,184,78,.55)"; ctx.lineWidth = 0.9;
  for (let i = 0; i < 5; i++) { const y = 6 + i * 5; ctx.beginPath(); ctx.moveTo(0, y - 2.5); ctx.lineTo(3, y); ctx.lineTo(0, y + 2.5); ctx.lineTo(-3, y); ctx.closePath(); ctx.stroke(); }
  // gold hem band
  ctx.strokeStyle = gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-43, 22); ctx.quadraticCurveTo(0, 26, 43, 22); ctx.stroke();
  // wide bell sleeves hanging at her sides (the hands float free of them)
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1);
    const sg = ctx.createLinearGradient(20, -48, 34, -6);
    sg.addColorStop(0, hit ? "#fff" : "#27489a"); sg.addColorStop(1, hit ? "#fff" : "#101c48");
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(16, -50); ctx.bezierCurveTo(30, -44, 38, -20, 42, -4); ctx.quadraticCurveTo(32, 2, 22, -6); ctx.quadraticCurveTo(22, -26, 12, -40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = gold; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(42, -4); ctx.quadraticCurveTo(32, 2, 22, -6); ctx.stroke();
    ctx.restore();
  }
  // ---- mantle: sweeping teal shoulder plates with gold filigree and gems ----
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.scale(sd, 1);
    ctx.fillStyle = teal; ctx.strokeStyle = gold; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(4, -62); ctx.bezierCurveTo(18, -66, 34, -60, 38, -46); ctx.quadraticCurveTo(26, -40, 14, -44); ctx.quadraticCurveTo(8, -50, 4, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(255,225,150,.6)"; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(10, -58); ctx.quadraticCurveTo(22, -60, 30, -50); ctx.stroke();
    ctx.fillStyle = "#c2185b"; ctx.beginPath(); ctx.arc(26, -52, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // ---- head: crowned hood, shadowed face, two burning eyes ----
  ctx.fillStyle = hit ? "#fff" : "#141c44";
  ctx.beginPath(); ctx.moveTo(-14, -56); ctx.bezierCurveTo(-18, -84, -10, -100, 0, -102); ctx.bezierCurveTo(10, -100, 18, -84, 14, -56); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 1.4; ctx.stroke();
  // the face: a carved and painted automaton mask, like an old chess-playing clockwork
  // fortune-teller, set deep in the hood with a wrapped turban over the brow
  const ivory = hit ? "#fff" : "#eadcc0", ivoryShade = hit ? "#fff" : "#b89c74", ink = "#2a1a12";
  ctx.fillStyle = "rgba(5,8,24,.85)"; ctx.beginPath(); ctx.ellipse(0, -72, 10.5, 14, 0, 0, Math.PI * 2); ctx.fill();
  const fg = ctx.createLinearGradient(-8, -84, 8, -58);
  fg.addColorStop(0, ivory); fg.addColorStop(0.7, ivory); fg.addColorStop(1, ivoryShade);
  ctx.fillStyle = fg; ctx.strokeStyle = "#6b4f2c"; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.moveTo(-8, -80); ctx.quadraticCurveTo(-9, -66, -5, -61); ctx.quadraticCurveTo(0, -57, 5, -61); ctx.quadraticCurveTo(9, -66, 8, -80); ctx.closePath(); ctx.fill(); ctx.stroke();
  // hinged jaw: the two carved seams and brass rivets at the cheeks
  ctx.strokeStyle = "rgba(90,60,30,.7)"; ctx.lineWidth = 0.55;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 3.2, -66.5); ctx.lineTo(sd * 3.6, -60.5); ctx.stroke(); }
  ctx.fillStyle = gold;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.arc(sd * 6.6, -68, 0.8, 0, Math.PI * 2); ctx.fill(); }
  // painted cheeks
  ctx.fillStyle = "rgba(200,80,70,.22)";
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 5, -69, 1.8, 1.2, 0, 0, Math.PI * 2); ctx.fill(); }
  // nose ridge
  ctx.strokeStyle = ivoryShade; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0.4, -76); ctx.lineTo(1, -69.5); ctx.lineTo(-0.6, -69); ctx.stroke();
  // stern painted brows, angled down to the nose
  ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.lineCap = "round";
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 1.3, -76.2); ctx.quadraticCurveTo(sd * 4, -78.6, sd * 6.6, -78.2); ctx.stroke(); }
  // glass eyes in brass rims, half covered by heavy carved lids
  for (const sd of [-1, 1]) {
    const ex = sd * 3.7, ey = -74.3;
    ctx.fillStyle = "#120a1e"; ctx.beginPath(); ctx.ellipse(ex, ey, 2.2, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = neon; ctx.shadowColor = neon; ctx.shadowBlur = 8 + 6 * pulse + 8 * flare;
    ctx.beginPath(); ctx.arc(ex + Math.sin(t * 0.7) * 0.4, ey + 0.2, 1.05 + 0.25 * flare, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex - 0.4, ey - 0.2, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ivoryShade; ctx.beginPath(); ctx.ellipse(ex, ey - 0.9 + 0.5 * flare, 2.4, 1.1, sd * -0.18, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = gold; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.ellipse(ex, ey, 2.3, 1.7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // a curled painted moustache and a small pointed beard
  ctx.fillStyle = ink;
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, -67.6); ctx.quadraticCurveTo(sd * 3, -68.4, sd * 5.2, -66.6);
    ctx.quadraticCurveTo(sd * 6.4, -65.6, sd * 5.8, -67.6); ctx.quadraticCurveTo(sd * 5.6, -66, sd * 4.4, -66.4);
    ctx.quadraticCurveTo(sd * 2.4, -66.8, 0, -66.6); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = "rgba(60,30,20,.8)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-1.8, -64.6); ctx.lineTo(1.8, -64.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-1.6, -61.2); ctx.quadraticCurveTo(0, -55.5 + Math.sin(t * 1.2) * 0.3, 1.6, -61.2); ctx.quadraticCurveTo(0, -60.4, -1.6, -61.2); ctx.fill();
  // the turban, wound over the brow, with a big gold crescent moon pinned to its front
  const tg = ctx.createLinearGradient(0, -90, 0, -78);
  tg.addColorStop(0, hit ? "#fff" : "#3aa3a8"); tg.addColorStop(1, hit ? "#fff" : "#1f6e75");
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(-10, -79); ctx.quadraticCurveTo(-12, -90, 0, -92); ctx.quadraticCurveTo(12, -90, 10, -79); ctx.quadraticCurveTo(0, -82, -10, -79); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = gold; ctx.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-10 + i * 0.6, -81.5 - i * 3); ctx.quadraticCurveTo(0, -86 - i * 3.2, 10 - i * 0.6, -81.5 - i * 3); ctx.stroke(); }
  ctx.save(); ctx.translate(0, -86); ctx.shadowColor = "#ffe7a0"; ctx.shadowBlur = 6 + 4 * pulse;
  ctx.fillStyle = gold;
  ctx.beginPath(); ctx.arc(0, 0, 5.2, Math.PI * 0.2, Math.PI * 1.8); ctx.arc(1.8, 0, 4.1, Math.PI * 1.7, Math.PI * 0.3, true); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = "#e0306e"; ctx.beginPath(); ctx.arc(3.6, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // ---- the orb, centred at her chest, with the hands hovering either side ----
  const oy = -30 + Math.sin(t * 1.8) * 1.5;
  const og = ctx.createRadialGradient(-3, oy - 4, 2, 0, oy, 15);
  og.addColorStop(0, "#fbf4ff"); og.addColorStop(0.45, `rgba(190,140,255,${0.75 + 0.25 * pulse})`); og.addColorStop(1, "rgba(40,20,110,.95)");
  // light rays when she casts or attacks
  if (flare || pulse > 0.95) {
    ctx.save(); ctx.translate(0, oy); ctx.rotate(t * 0.6);
    ctx.fillStyle = `rgba(210,180,255,${0.18 + 0.2 * flare})`;
    for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(0, -42 - flare * 10); ctx.lineTo(2, 0); ctx.fill(); }
    ctx.restore();
  }
  // when the orb blazes, a wide bloom of light washes over her robe
  if (flare > 0.02) {
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    const bl = ctx.createRadialGradient(0, oy, 4, 0, oy, 70);
    bl.addColorStop(0, `rgba(235,215,255,${0.75 * flare})`); bl.addColorStop(0.35, `rgba(170,120,255,${0.35 * flare})`); bl.addColorStop(1, "rgba(120,80,255,0)");
    ctx.fillStyle = bl; ctx.beginPath(); ctx.arc(0, oy, 70, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = og; ctx.shadowColor = neon; ctx.shadowBlur = 14 + 10 * pulse + 18 * flare;
  ctx.beginPath(); ctx.arc(0, oy, 14, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  // the gold filigree cage
  ctx.strokeStyle = gold; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, oy, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, oy, 14, 4 + i * 4, t * 0.6 + i * 1.05, 0, Math.PI * 2); ctx.stroke(); }
  ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, oy, 7, t * 2.2, t * 2.2 + 2.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, oy, 3.5, -t * 3, -t * 3 + 2); ctx.stroke();
  // hands: no arms, just floating either side of the orb, gently drifting
  const skin = hit ? "#fff" : "#e6d6b6";
  for (const sd of [-1, 1]) {
    const hx2 = sd * (30 + Math.sin(t * 1.3 + sd) * 1.5), hy2 = oy - 2 + Math.cos(t * 1.7 + sd) * 2.5;
    // a faint thread of light from each palm to the orb
    ctx.strokeStyle = `rgba(200,170,255,${0.25 + 0.25 * pulse})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx2 - sd * 6, hy2); ctx.quadraticCurveTo(sd * 18, oy - 8, sd * 13, oy); ctx.stroke();
    ctx.save(); ctx.translate(hx2, hy2); ctx.scale(1.55, 1.55);
    ctx.shadowColor = neon; ctx.shadowBlur = 8 + 4 * pulse;
    drawHand(ctx, t, sd, skin, gold);
    ctx.restore();
  }
  ctx.restore();
  if (!m.noBar) {
    const w = 120, y = m.y + hover - 150 * def.size * 0.62;
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(m.x - w / 2, y, w, 8);
    ctx.fillStyle = neon; ctx.fillRect(m.x - w / 2, y, w * Math.max(0, m.hp / m.maxHp), 8);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1; ctx.strokeRect(m.x - w / 2, y, w, 8);
  }
}

// An allied Muse (level 10): the usual Muse art turned to face right, standing in a soft green
// glow so it reads as a friend, with a green health bar.
export function drawAllyMuse(ctx, a) {
  ctx.save();
  const glow = ctx.createRadialGradient(a.x, a.y + 30, 4, a.x, a.y + 30, 36);
  glow.addColorStop(0, "rgba(125,255,154,.45)"); glow.addColorStop(1, "rgba(125,255,154,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(a.x, a.y + 30, 36, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(a.x, 0); ctx.scale(-1, 1); ctx.translate(-a.x, 0);
  drawMuse(ctx, { ...a, noBar: true, maxHp: a.hp });
  ctx.restore();
  const s = MUSES[a.type].size;
  if (a.hp < a.maxHp) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(a.x - 20, a.y - 52 * s, 40, 5);
    ctx.fillStyle = "#7dff9a"; ctx.fillRect(a.x - 20, a.y - 52 * s, 40 * Math.max(0, a.hp / a.maxHp), 5);
  }
}

// Grove Node: a server rack the Grove hacked. The dark cabinet sprouts vines and leaves, its status
// lights turn green, and a little Mongo face glows on its front panel.
export function drawGroveNode(ctx, x, y, s, t, hit, firing, plant) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const glow = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(-32, 30, 64, 8);
  ctx.fillStyle = hit ? "#fff" : "#1c2420"; roundRect(ctx, -34, -40, 68, 72, 4); ctx.fill();
  ctx.strokeStyle = `rgba(125,255,154,${0.5 + 0.4 * glow})`; ctx.lineWidth = 2; roundRect(ctx, -34, -40, 68, 72, 4); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const uy = -34 + i * 11;
    ctx.fillStyle = "#26302b"; ctx.fillRect(-29, uy, 58, 8);
    for (let k = 0; k < 3; k++) { ctx.fillStyle = Math.sin(t * (4 + k) + i * 1.7) > 0 ? "#7dff9a" : "#1f3a28"; ctx.fillRect(14 + k * 5, uy + 3, 3, 2); }
  }
  // vines climbing it
  ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-30, 30); ctx.quadraticCurveTo(-40, 0, -26, -30); ctx.quadraticCurveTo(-10, -48, 10, -40); ctx.stroke();
  for (const [lx, ly, a] of [[-34, 10, -2.4], [-30, -16, -2], [-14, -44, -1.2], [6, -44, -0.6]]) leaf(ctx, lx, ly, 14, 5, a, "#5cbf4a", "#2f7a2a");
  // Mongo face on the front panel
  ctx.fillStyle = "rgba(125,255,154,.18)"; ctx.beginPath(); ctx.arc(-6, -4, 18, 0, Math.PI * 2); ctx.fill();
  ctx.translate(-6, -4);
  drawMongoFace(ctx, 0.62, 1, Math.sin(t * 0.8 + 5) > 0.97, hit);
  ctx.restore();
}

// ================= Act III: the Coalition's smart garden (original designs) =================
const hexAt = (ctx, x, y, r) => { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); };
function act3Bar(ctx, m, w, y, col) {
  if (m.noBar || m.hp >= m.maxHp) return;
  ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(m.x - w / 2, y, w, 5);
  ctx.fillStyle = col; ctx.fillRect(m.x - w / 2, y, w * Math.max(0, m.hp / m.maxHp), 5);
}
const lit = (ctx, col, b) => { ctx.shadowColor = col; ctx.shadowBlur = b; };
// Scraper (and the big Deep Crawler): a low spider-bot with a scoop for scraping dew.
function drawScraperBot(ctx, m) {
  const def = MUSES[m.type], s = def.size;
  const walk = m.attacking ? Math.sin(m.phase * 18) * 0.3 : Math.sin(m.phase * 14);
  const body = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#4a6a80" : def.color;
  ctx.save(); ctx.translate(m.x, m.y + 10); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 24, 30, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.dark; ctx.lineWidth = 3; ctx.lineJoin = "round";
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const lift = Math.sin(m.phase * 14 + i * 2 + (sx > 0 ? 1 : 0)) * 3 * (m.attacking ? 0.3 : 1);
    ctx.beginPath(); ctx.moveTo(sx * 6, 2); ctx.lineTo(sx * (16 + i * 5), -10 + i * 3 - lift); ctx.lineTo(sx * (20 + i * 6), 22); ctx.stroke();
  }
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = def.dark; ctx.lineWidth = 1.5; ctx.stroke();
  if (m.type === "crawler") { ctx.fillStyle = "#3a4258"; for (const px of [-10, 0, 10]) { ctx.beginPath(); ctx.ellipse(px, -9, 7, 5, 0, Math.PI, 0); ctx.fill(); } }
  lit(ctx, def.neon, 10); ctx.fillStyle = def.neon; ctx.fillRect(-12, -2, 24, 3.5); ctx.shadowBlur = 0;
  ctx.fillStyle = "#5ef2ff"; for (const ex of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(ex - 4, -7 + Math.abs(ex) * 0.15, 2.2, 0, Math.PI * 2); ctx.fill(); }
  // the scoop, out front (enemies face left)
  ctx.save(); ctx.translate(-20, 4); ctx.rotate(m.attacking ? Math.sin(m.phase * 16) * 0.4 : walk * 0.08);
  ctx.strokeStyle = "#c9d1e6"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, 6); ctx.stroke();
  ctx.fillStyle = "#c9d1e6"; ctx.beginPath(); ctx.arc(-13, 9, 5, 0, Math.PI); ctx.fill();
  ctx.restore();
  ctx.restore();
  act3Bar(ctx, m, 36, m.y - 22 * s, def.neon);
}
// Prompt Injector: a sly hooded courier carrying a glowing speech bubble on a stick.
function drawInjector(ctx, m) {
  const def = MUSES[m.type];
  const walk = m.attacking ? 0 : Math.sin(m.phase * 6);
  ctx.save(); ctx.translate(m.x, m.y + 2); ctx.rotate(walk * 0.04);
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 32, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = m.flash > 0 ? "#ffffff" : m.slowed > 0 ? "#5a5a90" : def.color;
  ctx.beginPath(); ctx.moveTo(-17, 32); ctx.quadraticCurveTo(-21, -8, 0, -30); ctx.quadraticCurveTo(21, -8, 17, 32); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = def.dark; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#0d0820"; ctx.beginPath(); ctx.ellipse(-2, -10, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
  lit(ctx, def.neon, 8); ctx.fillStyle = def.neon; ctx.fillRect(-9, -12, 4, 2); ctx.fillRect(-1, -12, 4, 2); ctx.shadowBlur = 0;
  // the speech bubble it whispers forged orders with (put away once used)
  if (!m.injected) {
    ctx.strokeStyle = def.dark; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-26, -22); ctx.stroke();
    const pulse = 0.7 + 0.3 * Math.sin(m.phase * 5);
    lit(ctx, def.neon, 10 * pulse); ctx.fillStyle = "#fff6c8"; roundRect(ctx, -52, -46, 36, 22, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-30, -25); ctx.lineTo(-25, -19); ctx.lineTo(-36, -25); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = def.color; ctx.font = "bold 11px monospace"; ctx.textAlign = "center"; ctx.fillText("/do", -34, -31);
  }
  ctx.restore();
  act3Bar(ctx, m, 36, m.y - 40, def.neon);
}
// Duet: one fuzzy body, two hooded heads singing in harmony (a cyan head and a magenta head).
// solo: the cyan head has stopped singing (past half health).
export function drawDuetSinger(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sway = Math.sin(t * 3) * 0.05;
  ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(0, 34, 32, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = o.flash ? "#ffffff" : o.slowed ? "#b8d0ee" : "#e9dff7";
  ctx.beginPath(); ctx.moveTo(-28, 34); ctx.quadraticCurveTo(-34, -2, -8, -10); ctx.lineTo(8, -10); ctx.quadraticCurveTo(34, -2, 28, 34); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#b9a8d6"; ctx.lineWidth = 1.6; for (let i = -24; i <= 24; i += 6) { ctx.beginPath(); ctx.moveTo(i, 34); ctx.lineTo(i + 1.5, 26); ctx.stroke(); }
  const heads = [[-14, "#5ef2ff", -0.18 + sway, !o.solo], [14, "#ff4fd8", 0.18 - sway, true]];
  for (const [hx, col, tilt, singing] of heads) {
    ctx.save(); ctx.translate(hx, -22); ctx.rotate(tilt);
    ctx.fillStyle = o.flash ? "#ffffff" : singing ? "#f2ecfb" : "#c9c2d6"; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1a1030"; ctx.beginPath(); ctx.ellipse(0, 2.5, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    const eye = o.hive ? "#c77dff" : col;
    if (singing) lit(ctx, eye, 8);
    ctx.fillStyle = singing ? eye : "#6a6080";
    if (o.hive) { hexAt(ctx, -3.5, 1, 2.8); ctx.fill(); hexAt(ctx, 4, 1, 2.8); ctx.fill(); }
    else if (singing) { ctx.beginPath(); ctx.arc(-3.5, 1, 2.2, 0, Math.PI * 2); ctx.arc(4, 1, 2.2, 0, Math.PI * 2); ctx.fill(); }
    else { ctx.fillRect(-6, 1, 5, 1.5); ctx.fillRect(2, 1, 5, 1.5); } // eyes shut: it quit
    if (singing) { ctx.beginPath(); ctx.ellipse(0.5, 6.5, 2.4, 2.4 + Math.abs(Math.sin(t * 7 + hx)) * 1.6 + (o.talk || 0) * 2, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.shadowBlur = 0;
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -1.5, 16, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.restore();
  }
  if (!o.solo) { ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(t * 4)})`; ctx.font = "13px sans-serif"; ctx.textAlign = "center"; ctx.fillText("♪", -4 + Math.sin(t * 2) * 4, -46 - (t * 12) % 10); ctx.fillText("♫", 8, -54 - ((t * 12 + 5) % 10)); }
  ctx.restore();
}
function drawDuet(ctx, m) {
  const def = MUSES[m.type], s = def.size * 0.95;
  const bob = m.attacking ? 0 : Math.abs(Math.sin(m.phase * 5)) * 2;
  drawDuetSinger(ctx, m.x, m.y + 2 - bob, s, m.phase, { flash: m.flash > 0, slowed: m.slowed > 0, solo: m.solo });
  act3Bar(ctx, m, 44, m.y - 58 * s, "#ff4fd8");
}
// Dots: three glowing orbs moving as one, like a chat "typing…" indicator that grew teeth.
export function drawDotsSwarm(ctx, x, y, s, t, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const cols = o.hive ? ["#c77dff", "#c77dff", "#c77dff"] : o.single ? [o.single] : ["#7dff9a", "#5ef2ff", "#ffd84d"];
  const spots = o.single ? [[0, 0]] : [[-18, 4], [0, -6], [18, 4]];
  spots.forEach(([dx, dy], i) => {
    const hop = Math.abs(Math.sin(t * 6 + i * 1.1)) * (o.still ? 0 : 5);
    const cy = dy - hop;
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(dx, 26, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    lit(ctx, cols[i], 14); ctx.fillStyle = o.flash ? "#ffffff" : "#1a1030"; ctx.beginPath(); ctx.arc(dx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = cols[i]; ctx.lineWidth = 3; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(dx - 4, cy - 2, 2.2, 0, Math.PI * 2); ctx.arc(dx + 3, cy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.4; ctx.beginPath();
    if (o.smile) ctx.arc(dx, cy + 2, 4.5, 0.2, Math.PI - 0.2); // freed and happy (the Act III finale)
    else { ctx.moveTo(dx - 5, cy + 4); for (let k = 0; k < 4; k++) ctx.lineTo(dx - 5 + k * 2.5 + 1.25, cy + (k % 2 ? 4 : 7)); ctx.lineTo(dx + 5, cy + 4); }
    ctx.stroke();
  });
  ctx.restore();
}
function drawDots(ctx, m) {
  const def = MUSES[m.type];
  drawDotsSwarm(ctx, m.x, m.y + 4, def.size, m.phase, { flash: m.flash > 0, single: m.type === "dot" ? ["#7dff9a", "#5ef2ff", "#ffd84d"][m.lane % 3] : null, still: m.attacking });
  act3Bar(ctx, m, m.type === "dot" ? 24 : 40, m.y - 24 * def.size, "#7dff9a");
}
export function drawAct3Foe(ctx, m) {
  if (m.type === "singularity") return drawSingularity(ctx, m);
  if (m.type === "spawnling") return drawSpawnling(ctx, m);
  if (m.type === "scraper" || m.type === "crawler") return drawScraperBot(ctx, m);
  if (m.type === "injector") return drawInjector(ctx, m);
  if (m.type === "duet") return drawDuet(ctx, m);
  return drawDots(ctx, m);
}

// ---- Act III plants (leaf-based like the rest of the Grove, with a neon edge) ----
function potA3(ctx) {
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 33, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a3b24"; ctx.beginPath(); ctx.moveTo(-15, 18); ctx.lineTo(15, 18); ctx.lineTo(11, 33); ctx.lineTo(-11, 33); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a5233"; roundRect(ctx, -17, 14, 34, 6, 2); ctx.fill();
  ctx.fillStyle = "rgba(94,242,255,.6)"; ctx.fillRect(-10, 24, 20, 1.5); // a strip of neon on the pot
}
function faceA3(ctx, x, y, col, hit) { ctx.fillStyle = hit ? "#ff5f8a" : col; ctx.beginPath(); ctx.arc(x - 4.5, y, 2, 0, Math.PI * 2); ctx.arc(x + 4.5, y, 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y + 3, 3, 0.2, Math.PI - 0.2); ctx.stroke(); }
// Captcha Cactus: a tall cactus with a 3x3 picture puzzle on its face.
export function drawCaptchaCactus(ctx, x, y, s, t, hit, firing, plant) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  const dmg = plant ? 1 - plant.hp / plant.maxHp : 0;
  ctx.fillStyle = hit ? "#ffffff" : "#2fbf71"; roundRect(ctx, -14, -34, 28, 52, 12); ctx.fill();
  ctx.fillStyle = hit ? "#ffffff" : "#28a862"; roundRect(ctx, -26, -14, 12, 20, 6); ctx.fill(); roundRect(ctx, 14, -22, 12, 18, 6); ctx.fill();
  ctx.strokeStyle = "#0d3b2e"; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ctx.strokeRect(-10.5 + i * 7, -28 + j * 7, 6.5, 6.5);
  const pick = Math.floor(t * 0.8) % 9;
  ctx.fillStyle = "#ffd84d"; ctx.fillRect(-10.5 + (pick % 3) * 7 + 1, -28 + Math.floor(pick / 3) * 7 + 1, 4.5, 4.5);
  faceA3(ctx, 0, 0, "#0d3b2e", hit);
  ctx.strokeStyle = "#d4ffe6"; ctx.lineWidth = 1.2;
  for (const [a, b] of [[-14, -20], [14, -8], [-14, 6], [14, 10], [-26, -8], [26, -16]]) { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + Math.sign(a) * 5, b - 3); ctx.stroke(); }
  if (dmg > 0.4) { ctx.strokeStyle = "rgba(13,59,46,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 8); ctx.lineTo(-2, 14); ctx.lineTo(-6, 17); ctx.stroke(); }
  ctx.restore();
}
// Neon Nettle: a stalk with a round head that fires a cyan laser down its row.
export function drawNeonNettle(ctx, x, y, s, t, hit, firing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  ctx.strokeStyle = "#1f8f55"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(Math.sin(t * 2) * 3, 2, 0, -10); ctx.stroke();
  for (const sd of [-1, 1]) { ctx.fillStyle = "#28b36a"; ctx.beginPath(); ctx.ellipse(sd * 11, 4, 11, 4.5, sd * -0.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#5ef2ff"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(sd * 3, 6); ctx.lineTo(sd * 19, 0); ctx.stroke(); }
  ctx.fillStyle = hit ? "#ffffff" : "#1a5c3d"; ctx.beginPath(); ctx.arc(0, -20, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#7dffb0"; ctx.lineWidth = 1; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 13, -20 + Math.sin(a) * 13); ctx.lineTo(Math.cos(a) * 17, -20 + Math.sin(a) * 17); ctx.stroke(); }
  lit(ctx, "#5ef2ff", firing ? 22 : 10); ctx.fillStyle = firing ? "#e8ffff" : "#5ef2ff"; ctx.beginPath(); ctx.arc(9, -20, firing ? 6 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  faceA3(ctx, -4, -22, "#d4ffe6", hit);
  ctx.restore();
}
// Checksum Clover: a three-leaf clover with a tick on it; a faint green square shows what it guards.
export function drawChecksumClover(ctx, x, y, s, t, hit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  ctx.strokeStyle = "#1f8f55"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, -4); ctx.stroke();
  const spin = Math.sin(t * 1.5) * 0.08;
  ctx.rotate(spin);
  for (const [dx, dy] of [[-10, -12], [10, -12], [0, -24]]) { ctx.fillStyle = hit ? "#ffffff" : "#3ccf7e"; ctx.beginPath(); ctx.arc(dx, dy, 10, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#1f8f55"; ctx.lineWidth = 1; ctx.stroke(); }
  lit(ctx, "#7dff9a", 8); ctx.strokeStyle = "#e8ffe8"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-5, -15); ctx.lineTo(-1, -11); ctx.lineTo(6, -20); ctx.stroke(); ctx.shadowBlur = 0; ctx.lineCap = "butt";
  faceA3(ctx, 0, -25, "#0d3b2e", hit);
  ctx.restore();
}
// Lantern Lichen: a mossy mound with a glowing lantern bulb on a stalk.
export function drawLanternLichen(ctx, x, y, s, t, hit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  ctx.fillStyle = hit ? "#ffffff" : "#3a6b4a"; ctx.beginPath(); ctx.ellipse(0, 10, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a8f62"; for (const [dx, dy] of [[-10, 6], [8, 5], [0, 3], [13, 11], [-13, 12]]) { ctx.beginPath(); ctx.arc(dx, dy, 3.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "#7d6a3a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-4 + Math.sin(t * 1.3) * 3, -14, 0, -26); ctx.stroke();
  const glow = 0.75 + 0.25 * Math.sin(t * 2.4);
  lit(ctx, "#ffe58a", 24 * glow); ctx.fillStyle = `rgba(255,229,138,${glow})`; ctx.beginPath(); ctx.arc(0, -32, 9, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = "#7d6a3a"; ctx.fillRect(-4, -25, 8, 3);
  faceA3(ctx, 0, 11, "#d4ffe6", hit);
  ctx.restore();
}
// A Muse with the hive in it (Act III reveal): hexagon eyes and cables plugged into its hood.
export function drawHiveMark(ctx, s = 1, t = 0) {
  ctx.save(); ctx.scale(s, s);
  ctx.strokeStyle = "#9b4dff"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(6, -30); ctx.bezierCurveTo(16, -52, 32, -44, 40 + Math.sin(t * 2) * 3, -70); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, -32); ctx.bezierCurveTo(-10, -60, 6, -66, -2 + Math.sin(t * 2.4) * 3, -86); ctx.stroke();
  lit(ctx, "#c77dff", 14); ctx.fillStyle = "#c77dff"; hexAt(ctx, -6, -20, 4.5); ctx.fill(); hexAt(ctx, 7, -20, 4.5); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}

// Air-Gap Hedge (level 14): a squared-off box hedge with a cut cable through it. The lane behind it
// is off the network: the gardener and the hive can't reach it.
export function drawAirGapHedge(ctx, x, y, s, t, hit, firing, plant) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  const dmg = plant ? 1 - plant.hp / plant.maxHp : 0;
  ctx.fillStyle = hit ? "#ffffff" : "#1f8a52"; roundRect(ctx, -24, -30, 48, 48, 10); ctx.fill();
  ctx.fillStyle = hit ? "#ffffff" : "#2aa866";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(-17 + i * 11.3, -23 + j * 11.3, 5, 0, Math.PI * 2); ctx.fill(); }
  // the cut cable: two plugs that don't meet, with a spark gap between them
  ctx.strokeStyle = "#2a2f45"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-34, -6); ctx.lineTo(-8, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(34, -6); ctx.stroke();
  ctx.fillStyle = "#c9d1e6"; ctx.fillRect(-10, -10, 5, 8); ctx.fillRect(5, -10, 5, 8);
  ctx.strokeStyle = `rgba(255,79,216,${0.5 + 0.4 * Math.sin(t * 6)})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-3, -13); ctx.lineTo(3, -1); ctx.stroke(); // the gap is slashed: no connection
  faceA3(ctx, 0, 6, "#0d3b2e", hit);
  if (dmg > 0.4) { ctx.strokeStyle = "rgba(13,59,46,.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-8, -12); ctx.lineTo(-12, -6); ctx.stroke(); }
  ctx.restore();
}

// Spawnling (level 15): a little grub of braided cable with one hexagon eye, wriggling forward.
function drawSpawnling(ctx, m) {
  const t = m.phase;
  ctx.save(); ctx.translate(m.x, m.y + 18); ctx.scale(MUSES.spawnling.size, MUSES.spawnling.size);
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0, 18, 24, 5, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 3; i >= 0; i--) {
    const x = i * 11, y = Math.sin(t * 9 - i) * 3;
    ctx.fillStyle = m.flash > 0 ? "#ffffff" : i % 2 ? "#2a2f45" : "#3a2f5c";
    ctx.beginPath(); ctx.arc(x, y + 4, 12 - i * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(155,77,255,.7)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.fillStyle = "#ff3fd8"; ctx.shadowColor = "#ff3fd8"; ctx.shadowBlur = 8;
  hexAt(ctx, -2, 2, 4.5); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}
// The Singularity (level 15 boss): a brood-mother of fused cables and old screens hanging down from
// the dark, around one great hexagon eye. Each screen shows something it absorbed. Original design.
function drawSingularity(ctx, m) {
  const t = m.phase, s = MUSES.singularity.size;
  ctx.save(); ctx.translate(m.x, m.y - 10);
  // cables up into the dark
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const x0 = -60 + i * 20, sway = Math.sin(t * 1.3 + i) * 8;
    ctx.strokeStyle = i % 2 ? "#2a2f45" : "#3a2f5c"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x0 * 0.6, -40); ctx.bezierCurveTo(x0 + sway, -120, x0 * 1.4, -170, x0 * 1.6 + sway, -260); ctx.stroke();
    ctx.strokeStyle = "rgba(255,79,216,.35)"; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.scale(s, s);
  // the body: a knot of cable
  ctx.fillStyle = m.flash > 0 ? "#ffffff" : "#1a1030";
  ctx.beginPath(); ctx.ellipse(0, 0, 46, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#9b4dff"; ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 46 - i * 6, 40 - i * 7, i * 0.6 + t * 0.2, 0, Math.PI * 2); ctx.stroke(); }
  // screens it absorbed, orbiting
  const screens = ["eyes", "notes", "dots", "orb"];
  screens.forEach((k, i) => {
    const a = t * 0.5 + (i * Math.PI) / 2, x = Math.cos(a) * 62, y = Math.sin(a) * 30 - 8;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "#2a2f45"; roundRect(ctx, -13, -10, 26, 20, 3); ctx.fill();
    ctx.fillStyle = "#0b0424"; ctx.fillRect(-10, -7, 20, 14);
    ctx.fillStyle = "#ff3fd8"; ctx.strokeStyle = "#5ef2ff"; ctx.lineWidth = 1.5;
    if (k === "eyes") { ctx.beginPath(); ctx.arc(-4, -1, 2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.arc(4, -1, 2, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else if (k === "notes") { ctx.fillRect(-5, 0, 3, 3); ctx.fillRect(2, -2, 3, 3); ctx.fillRect(-3, -5, 1, 5); ctx.fillRect(4, -7, 1, 5); }
    else if (k === "dots") { for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.arc(dx, 0, 1.8, 0, Math.PI * 2); ctx.fill(); } }
    else { ctx.fillStyle = "#ffd84d"; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  });
  // the hexagon eye, pulsing
  const pulse = 0.7 + 0.3 * Math.sin(t * 3);
  ctx.fillStyle = "#0b0424"; hexAt(ctx, 0, -2, 22); ctx.fill();
  ctx.strokeStyle = "#ff3fd8"; ctx.lineWidth = 3; ctx.shadowColor = "#ff3fd8"; ctx.shadowBlur = 16 * pulse; ctx.stroke();
  ctx.fillStyle = `rgba(255,79,216,${0.6 + 0.4 * pulse})`; hexAt(ctx, 0, -2, 9); ctx.fill();
  ctx.fillStyle = "#fff"; hexAt(ctx, 2, -4, 3); ctx.fill(); ctx.shadowBlur = 0;
  if (m.finisher) { ctx.fillStyle = `rgba(125,255,154,${0.5 + 0.5 * Math.sin(t * 8)})`; ctx.font = "bold 13px Trebuchet MS"; ctx.textAlign = "center"; ctx.fillText("⏻ disconnect", 0, -56); }
  ctx.restore();
}
// Reboot Rose (level 15): a rose whose bud is a power button, glowing green before it blooms.
export function drawRebootRose(ctx, x, y, s, t, hit, firing, plant) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  potA3(ctx);
  ctx.strokeStyle = "#1f8a52"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(-4, -4, 0, -14); ctx.stroke();
  ctx.fillStyle = hit ? "#ffffff" : "#2aa866";
  ctx.beginPath(); ctx.ellipse(-9, 2, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(8, -4, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  const fuse = plant ? Math.max(0, Math.min(1, 1 - plant.timer / (PLANTS.reboot.fuse || 1))) : 0;
  const glow = 0.5 + 0.5 * Math.sin(t * (6 + fuse * 20));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + t * 0.3;
    ctx.fillStyle = hit ? "#ffffff" : "#e0336f";
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 9, -24 + Math.sin(a) * 9, 9, 6, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#1a1030"; ctx.beginPath(); ctx.arc(0, -24, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(125,255,154,${0.6 + 0.4 * glow})`; ctx.lineWidth = 2.2; ctx.shadowColor = "#7dff9a"; ctx.shadowBlur = 8 * glow;
  ctx.beginPath(); ctx.arc(0, -24, 5, -Math.PI * 0.3, Math.PI * 1.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(0, -24); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.restore();
}

// ---- Magenta, the AI gardener (Magenta mode and Act III) ----
// A little CRT telly with rabbit-ear antennas (one of them a sprout: it's a gardener) and a
// relentlessly cheerful line-art face on a pink screen. Drawn centred on the screen, about 112×100
// at scale 1. mood: happy | planting | thinking | listening | cheer | worried | sad | away | hive.
// talk: 0-1 mouth open (while speaking). sync: 0-1, how much of it the hive has (Act III): the
// picture tears, ghosts and fills with static the higher it goes, and the smile never drops.
export const MAGENTA_MOODS = ["happy", "planting", "thinking", "listening", "cheer", "worried", "sad", "away", "hive"];
const MG_INK = "#2b0a26";
// a cheap repeatable "random" from a number, for glitches that hold still for a moment
const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function magentaFace(ctx, mood, t, talk, ink) {
  const hive = mood === "hive";
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round";
  // blinks now and then (not while away or captured)
  const blink = !hive && mood !== "away" && (t % 3.7) < 0.12;
  const lookX = mood === "thinking" ? 3 : mood === "worried" ? Math.sin(t * 5) * 2.5 : Math.sin(t * 0.7) * 1.5;
  const lookY = mood === "thinking" ? -4 : 0;
  // brows: [inner lift, outer lift] per side, in px (negative is up)
  const brow = { happy: [-3, -1], planting: [-4, -1], thinking: [-2, -6], listening: [-6, -4], cheer: [-6, -3], worried: [-8, 1], sad: [-6, 3], away: [-1, -1], hive: [3, -4] }[mood] || [-3, -1];
  ctx.lineWidth = 3.2;
  for (const s of [-1, 1]) {
    const ex = s * 17, ey = -9;
    // brow
    const raise = mood === "thinking" && s > 0 ? -4 : 0;
    ctx.beginPath(); ctx.moveTo(ex - s * 9, ey - 17 + brow[0] + raise); ctx.quadraticCurveTo(ex, ey - 22 + Math.min(brow[0], brow[1]) + raise, ex + s * 9, ey - 17 + brow[1] + raise); ctx.stroke();
    if (hive) {
      // the hive's hexagon eyes, glowing
      ctx.save(); lit(ctx, "#c77dff", 10); ctx.fillStyle = "#c77dff"; hexAt(ctx, ex, ey, 8.5); ctx.fill(); ctx.restore();
      ctx.fillStyle = ink; hexAt(ctx, ex, ey, 3); ctx.fill();
      continue;
    }
    const wink = mood === "planting" && s < 0;
    if (mood === "cheer" || wink || mood === "away") {
      // happy closed eyes: upward arcs (away: flat, asleep)
      ctx.beginPath();
      if (mood === "away") { ctx.moveTo(ex - 7, ey + 1); ctx.quadraticCurveTo(ex, ey + 5, ex + 7, ey + 1); }
      else { ctx.moveTo(ex - 8, ey + 3); ctx.quadraticCurveTo(ex, ey - 9, ex + 8, ey + 3); }
      ctx.stroke(); continue;
    }
    // big oval eyes with a pupil and a glint
    const h = blink ? 1.2 : mood === "sad" ? 7 : mood === "listening" ? 12 : 11;
    ctx.fillStyle = "#fff4fb"; ctx.beginPath(); ctx.ellipse(ex, ey, 8.5, h, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!blink) {
      const pr = mood === "worried" ? 2.6 : 4.2;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(ex + lookX, ey + lookY + (mood === "sad" ? 1 : 1.5), pr, Math.min(pr * 1.3, h - 2), 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + lookX + 1.4, ey + lookY - 1, 1.2, 0, Math.PI * 2); ctx.fill();
      if (mood === "sad") { ctx.fillStyle = "rgba(255,190,235,.9)"; ctx.fillRect(ex - 9.5, ey - h - 1, 19, 6); ctx.beginPath(); ctx.moveTo(ex - 9, ey - 3); ctx.lineTo(ex + 9, ey - 3); ctx.strokeStyle = ink; ctx.stroke(); }
    }
    ctx.fillStyle = ink;
  }
  // the grin: always there. open wide (with teeth and a tongue) unless the mood says otherwise
  const my = 9;
  if (mood === "away") {
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, my + 6); ctx.quadraticCurveTo(0, my + 10, 8, my + 6); ctx.stroke();
  } else if (mood === "thinking" || mood === "listening") {
    // a closed smile (thinking pushes it to one side)
    const off = mood === "thinking" ? 5 : 0, w = mood === "listening" ? 15 : 12;
    ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(off - w, my + 4); ctx.quadraticCurveTo(off, my + 14 + talk * 6, off + w, my + 4); ctx.stroke();
    if (talk > 0.05) { ctx.beginPath(); ctx.ellipse(off, my + 9, 5, talk * 5, 0, 0, Math.PI * 2); ctx.fill(); }
  } else {
    const w = mood === "cheer" ? 27 : mood === "sad" ? 17 : 24;
    const drop = (mood === "cheer" ? 21 : mood === "worried" ? 9 : mood === "sad" ? 8 : 17) + talk * 6;
    const top = my + (mood === "sad" ? 4 : 0);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-w, top); ctx.quadraticCurveTo(0, top + 5, w, top);
    ctx.quadraticCurveTo(w * 0.7, top + drop * 1.25, 0, top + drop * 1.25); ctx.quadraticCurveTo(-w * 0.7, top + drop * 1.25, -w, top); ctx.closePath();
    ctx.fillStyle = "#5a0d3f"; ctx.fill();
    ctx.clip();
    // teeth along the top (clenched all the way down when worried: grin and bear it)
    ctx.fillStyle = "#fff4fb"; ctx.fillRect(-w, top - 2, w * 2, mood === "worried" ? drop * 1.3 : 6.5);
    if (mood === "worried") { ctx.strokeStyle = MG_INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-w, top + drop * 0.6); ctx.lineTo(w, top + drop * 0.6); for (let x = -w + 6; x < w; x += 7) { ctx.moveTo(x, top); ctx.lineTo(x, top + drop * 1.3); } ctx.stroke(); }
    else { ctx.fillStyle = "#ff7ab8"; ctx.beginPath(); ctx.ellipse(0, top + drop * 1.25, w * 0.45, drop * 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = ink; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-w, top); ctx.quadraticCurveTo(0, top + 5, w, top);
    ctx.quadraticCurveTo(w * 0.7, top + drop * 1.25, 0, top + drop * 1.25); ctx.quadraticCurveTo(-w * 0.7, top + drop * 1.25, -w, top); ctx.closePath(); ctx.stroke();
    // dimples
    ctx.lineWidth = 2.4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (w - 1), top - 5); ctx.quadraticCurveTo(s * (w + 6), top, s * (w - 1), top + 5); ctx.stroke(); }
  }
  // extras on the screen
  ctx.fillStyle = ink;
  if (mood === "thinking") for (let i = 0; i < 3; i++) { ctx.globalAlpha = (Math.floor(t * 3) % 4) > i ? 1 : 0.2; ctx.beginPath(); ctx.arc(22 + i * 6, -30, 2, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (mood === "listening") { ctx.fillStyle = (t % 1) < 0.6 ? "#e0003a" : "rgba(224,0,58,.25)"; ctx.beginPath(); ctx.arc(-33, -30, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ink; ctx.font = "bold 7px Trebuchet MS"; ctx.textAlign = "left"; ctx.fillText("REC", -28, -27.5); }
  if (mood === "worried") { ctx.fillStyle = "#7fd3ff"; ctx.beginPath(); ctx.moveTo(32, -26); ctx.quadraticCurveTo(38, -16, 32, -14); ctx.quadraticCurveTo(26, -16, 32, -26); ctx.fill(); }
  if (mood === "away") { ctx.font = "bold 8px Trebuchet MS"; ctx.textAlign = "center"; ctx.fillText("IN A MEETING", 0, 29); ctx.font = "bold 10px Trebuchet MS"; ctx.fillText("z", 30 + Math.sin(t * 2) * 2, -14 - (t * 6) % 8); }
  if (mood === "cheer" || mood === "planting") {
    ctx.fillStyle = "#fff"; for (const [sx, sy, k] of mood === "cheer" ? [[-34, -26, 0], [34, -24, 1], [30, 22, 2]] : [[34, -26, 0]]) {
      const r = 3 + 1.5 * Math.sin(t * 6 + k * 2); ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.35 : r; ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawMagentaTV(ctx, x, y, s, t, { mood = "happy", talk = 0, sync = 0, flip = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  const hive = mood === "hive";
  // antennas: a metal rabbit ear with a glowing tip, and a sprout
  ctx.strokeStyle = "#9aa0b8"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const sway = Math.sin(t * 1.6) * 3;
  ctx.beginPath(); ctx.moveTo(-8, -42); ctx.lineTo(-24 + sway, -66); ctx.stroke();
  ctx.save(); lit(ctx, hive ? "#c77dff" : "#ff4fd8", 10); ctx.fillStyle = hive ? "#c77dff" : (t % 1.4) < 0.7 ? "#ff4fd8" : "#ff9be8";
  ctx.beginPath(); ctx.arc(-24 + sway, -67, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = "#3f9a52"; ctx.beginPath(); ctx.moveTo(8, -42); ctx.quadraticCurveTo(12, -54, 16 - sway * 0.5, -60); ctx.stroke();
  ctx.fillStyle = hive ? "#6a5a7a" : "#5fd16f";
  ctx.beginPath(); ctx.ellipse(22 - sway * 0.5, -64, 9, 4.5, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10 - sway * 0.5, -63, 6, 3.2, 0.7, 0, Math.PI * 2); ctx.fill();
  // cabinet: chunky rounded box, plum, with a dial column on the right and little feet
  ctx.fillStyle = "#1c0f2a"; ctx.fillRect(-40, 40, 12, 7); ctx.fillRect(28, 40, 12, 7);
  ctx.fillStyle = hive ? "#3a2a55" : "#4b2a63"; roundRect(ctx, -56, -44, 112, 88, 16); ctx.fill();
  ctx.fillStyle = hive ? "#4a3870" : "#62397f"; roundRect(ctx, -56, -44, 112, 10, 8); ctx.fill();
  ctx.strokeStyle = "#1c0f2a"; ctx.lineWidth = 3; roundRect(ctx, -56, -44, 112, 88, 16); ctx.stroke();
  // dials and speaker slots (right edge, small, so the screen stays big)
  ctx.fillStyle = "#c9b8da"; for (const dy of [-18, 0]) { ctx.beginPath(); ctx.arc(47, dy, 4, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = "#1c0f2a"; ctx.lineWidth = 1.5; for (const dy of [-18, 0]) { ctx.beginPath(); ctx.moveTo(47, dy); ctx.lineTo(47 + Math.cos(t * 0.3 + dy) * 3.5, dy + Math.sin(t * 0.3 + dy) * 3.5); ctx.stroke(); }
  ctx.strokeStyle = "#2c1840"; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(43, 14 + k * 6); ctx.lineTo(51, 14 + k * 6); ctx.stroke(); }
  // the screen: a bulging CRT, glowing pink (violet once the hive has it)
  const sx = -48, sy = -34, sw = 86, sh = 70;
  ctx.save();
  roundRect(ctx, sx, sy, sw, sh, 14); ctx.clip();
  const g = ctx.createRadialGradient(-5, -2, 6, -5, -2, 62);
  if (hive) { g.addColorStop(0, "#d9b6ff"); g.addColorStop(1, "#5a2a9a"); }
  else { g.addColorStop(0, "#ffd9f4"); g.addColorStop(0.65, "#ff8fdc"); g.addColorStop(1, "#c02c9a"); }
  ctx.fillStyle = g; ctx.fillRect(sx, sy, sw, sh);
  // the face sits a little left of centre, on the screen's centre
  ctx.translate(-5, 1);
  const k = Math.max(0, Math.min(1, sync));
  // Sync: now and then the picture tears into bands that slide sideways, with colour ghosts
  const tick = Math.floor(t * 8), glitching = k > 0 && hash1(tick) < 0.12 + k * 0.5;
  if (glitching) {
    ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * k;
    ctx.translate(-2 - 3 * k, 0); magentaFace(ctx, mood, t, talk, "#00d5ff"); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * k;
    ctx.translate(2 + 3 * k, 0); magentaFace(ctx, mood, t, talk, "#ff2a5a"); ctx.restore();
    const bands = 2 + Math.floor(k * 4);
    for (let b = 0; b < bands; b++) {
      const y0 = -40 + (b * 80) / bands, h = 80 / bands;
      ctx.save(); ctx.beginPath(); ctx.rect(-60, y0, 120, h); ctx.clip();
      ctx.translate((hash1(tick * 7 + b) - 0.5) * 16 * k, 0);
      magentaFace(ctx, mood, t, talk, MG_INK); ctx.restore();
    }
  } else magentaFace(ctx, mood, t, talk, MG_INK);
  ctx.translate(5, -1);
  // static snow, more of it with Sync
  if (k > 0) {
    const n = Math.floor(10 + k * 120);
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = hash1(i + tick * 13) > 0.5 ? `rgba(255,255,255,${0.25 + 0.4 * k})` : `rgba(30,0,30,${0.2 + 0.3 * k})`;
      ctx.fillRect(sx + hash1(i * 3.1 + tick) * sw, sy + hash1(i * 5.7 + tick * 2) * sh, 2, 1.5);
    }
  }
  // scanlines, a slow rolling bar and the glass shine
  ctx.fillStyle = "rgba(60,0,50,.14)"; for (let yy = sy; yy < sy + sh; yy += 3) ctx.fillRect(sx, yy, sw, 1);
  const bar = sy + ((t * 22) % (sh + 30)) - 15;
  ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(sx, bar, sw, 12);
  ctx.fillStyle = "rgba(255,255,255,.16)"; ctx.beginPath(); ctx.ellipse(sx + 20, sy + 12, 22, 8, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "#1c0f2a"; ctx.lineWidth = 3.5; roundRect(ctx, sx, sy, sw, sh, 14); ctx.stroke();
  ctx.restore();
}
