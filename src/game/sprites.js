// Original character drawings, made of canvas shapes.
import { MUSES } from "./config.js";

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
export function drawMongoFace(ctx, s, lookX, blink, hit) {
  ctx.save(); ctx.scale(s, s);
  const skin = hit ? "#ffffff" : "#f3d3a4";
  ctx.fillStyle = hit ? "#ffffff" : "#e8bf86";
  ctx.beginPath(); ctx.arc(-15, -15, 8, 0, Math.PI * 2); ctx.arc(15, -15, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(0, 0, 21, 19, 0, 0, Math.PI * 2); ctx.fill();
  // white patch around the right eye
  ctx.fillStyle = "#fffaf0";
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
  ctx.strokeStyle = "#5a3a1e"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-1, 11); ctx.lineTo(5, 11); ctx.stroke();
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
export function stemAndPot(ctx, t) {
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(0, 33, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3f8f3a"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(Math.sin(t * 2) * 4, 18, 0, 6); ctx.stroke();
  leaf(ctx, 0, 24, 18, 6, -0.4, "#5cbf4a", "#2f7a2a");
  leaf(ctx, 0, 26, 18, 6, Math.PI + 0.4, "#5cbf4a", "#2f7a2a");
  ctx.fillStyle = "#6b4a2c";
  ctx.beginPath(); ctx.ellipse(0, 31, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
}

// Mongo Leaf: Mongo's face in a ring of glowing leaves. Makes dew.
export function drawLeafPlant(ctx, x, y, s, t, hit) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -6);
  ctx.rotate(Math.sin(t * 1.5) * 0.06);
  const glow = 0.5 + Math.sin(t * 3) * 0.5;
  ctx.shadowColor = "#b6ff7a"; ctx.shadowBlur = 8 * glow;
  for (let i = 0; i < 10; i++) {
    leaf(ctx, 0, 0, 36, 9, (i / 10) * Math.PI * 2 + t * 0.15, i % 2 ? "#7bd65a" : "#55b843", "#2f7a2a");
  }
  ctx.shadowBlur = 0;
  drawMongoFace(ctx, 1, 0, Math.sin(t * 0.9) > 0.97, hit);
  ctx.restore();
}

// Mongo Pod: Mongo's face on a leafy seed pod that spits seeds.
export function drawPodPlant(ctx, x, y, s, t, hit, firing) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  stemAndPot(ctx, t);
  ctx.translate(0, -4);
  // leafy hood behind the head
  leaf(ctx, -4, -6, 28, 10, -2.3, "#2f9e5a", "#1c6b3b");
  leaf(ctx, -4, -6, 28, 10, -1.6, "#3fb86a", "#1c6b3b");
  leaf(ctx, -4, -6, 26, 9, 2.4, "#2f9e5a", "#1c6b3b");
  // pod snout
  const puff = firing ? 1.25 : 1;
  ctx.fillStyle = "#3fb86a";
  roundRect(ctx, 12, 0, 22 * puff, 14, 7); ctx.fill();
  ctx.fillStyle = "#1c6b3b";
  ctx.beginPath(); ctx.ellipse(12 + 22 * puff, 7, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  drawMongoFace(ctx, 0.95, 1.5, Math.sin(t * 1.1 + 2) > 0.97, hit);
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
  const def = MUSES[m.type];
  const s = def.size;
  const walk = m.attacking ? 0 : Math.sin(m.phase * 6);
  const glitch = Math.random() < 0.03 ? (Math.random() - 0.5) * 6 : 0;
  const fur = m.flash > 0 ? "#ffffff" : def.color;
  const furDark = def.dark;
  ctx.save();
  ctx.translate(m.x + glitch, m.y + 4);
  ctx.scale(s, s);
  ctx.rotate(walk * 0.05);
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
  fuzz(ctx, 0, -18, 19, 19, 24, 0.08); ctx.fill();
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
  for (const ex of [-9, 2]) {
    ctx.beginPath();
    if (m.attacking) { ctx.moveTo(ex - 3, -23); ctx.lineTo(ex + 3, -20); }
    else ctx.arc(ex, -19, 3, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }
  // grin
  ctx.fillStyle = def.neon;
  ctx.beginPath(); ctx.arc(-3.5, -13, 4, 0, Math.PI); ctx.fill();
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
  ctx.restore();
  if (m.hp < m.maxHp) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(m.x - 20, m.y - 52 * s, 40, 5);
    ctx.fillStyle = "#ff5fa2"; ctx.fillRect(m.x - 20, m.y - 52 * s, 40 * (m.hp / m.maxHp), 5);
  }
}

export function drawDrop(ctx, o) {
  const pulse = 1 + Math.sin(o.phase * 5) * 0.08;
  const fading = !o.collecting && o.life < 2 ? 0.5 + 0.5 * Math.sin(o.phase * 20) : 1;
  ctx.save();
  ctx.globalAlpha = fading;
  ctx.translate(o.x, o.y); ctx.scale(pulse, pulse);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "#8fffe6"); g.addColorStop(1, "rgba(60,200,255,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(o.phase);
  ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

