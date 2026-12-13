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
// A Muse: a floating, glitchy hologram spirit with a visor band.
export function drawMuse(ctx, m) {
  const def = MUSES[m.type];
  const s = def.size;
  const bob = Math.sin(m.phase * 2.4) * 5;
  const glitch = Math.random() < 0.04 ? (Math.random() - 0.5) * 8 : 0;
  const x = m.x + glitch, y = m.y - 8 + bob;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  // shadow on lane
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.ellipse(0, 40 - bob / s, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  // body: teardrop with wavy tail
  const grad = ctx.createLinearGradient(0, -36, 0, 34);
  grad.addColorStop(0, m.flash > 0 ? "#ffffff" : def.color);
  grad.addColorStop(1, "rgba(80,40,160,0.05)");
  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(-22, -6);
  ctx.bezierCurveTo(-24, -44, 24, -44, 22, -6);
  for (let i = 0; i <= 6; i++) {
    const px = 22 - (44 * i) / 6;
    const py = 26 + Math.sin(m.phase * 6 + i) * 5 + (i % 2) * 6;
    ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  // scanlines
  ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1;
  for (let ly = -30; ly < 26; ly += 5) {
    ctx.beginPath(); ctx.moveTo(-20, ly); ctx.lineTo(20, ly); ctx.stroke();
  }
  // visor band
  ctx.fillStyle = "#130a2a";
  roundRect(ctx, -25, -22, 34, 15, 7); ctx.fill();
  const sweep = ((m.phase * 30) % 34) - 25;
  ctx.fillStyle = m.attacking ? "#ff4d6d" : "#5ef2ff";
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
  ctx.fillRect(Math.max(-23, sweep), -16, 8, 3);
  ctx.shadowBlur = 0;
  // crown antennae for the big one
  if (m.type === "mega") {
    ctx.strokeStyle = "#ffd1e8"; ctx.lineWidth = 2;
    for (const ax of [-12, 0, 12]) {
      ctx.beginPath(); ctx.moveTo(ax, -34); ctx.lineTo(ax * 1.3, -48); ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(ax * 1.3, -49, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // little zap arms when attacking
  if (m.attacking && Math.sin(m.phase * 18) > 0) {
    ctx.strokeStyle = "#ffe75e"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(-30, 0); ctx.lineTo(-27, 8); ctx.lineTo(-38, 5); ctx.stroke();
  }
  ctx.restore();
  // health bar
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

