import { useEffect, useRef, useState } from "react";
import { drawLeafPlant, drawMuse, drawArchitect, drawMagentaTV } from "../game/sprites.js";
import { FINALES } from "../game/credits.js";
import { drawPlant } from "../game/render.js";

const W = 960, H = 534;
const DANCERS = ["brace", "twin", "ivy", "root", "shard", "drop", "ttl"];

// Victory dance -> credits roll -> post-credits tag.
export default function Finale({ onDone, act = 1, onNext }) {
  const F = FINALES[act] || FINALES[1];
  const [stage, setStage] = useState("dance"); // dance | credits | tag
  const ref = useRef(null);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  useEffect(() => {
    const id = stage === "dance" ? setTimeout(() => setStage("credits"), 7000)
      : stage === "credits" ? setTimeout(() => setStage("tag"), F.rollSecs * 1000) : null;
    return () => clearTimeout(id);
  }, [stage, F.rollSecs]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault(); e.stopImmediatePropagation();
        setStage((s) => (s === "dance" ? "credits" : s === "credits" ? "tag" : (onDone(), s)));
      } else if (e.key === "Escape") { e.stopImmediatePropagation(); onDone(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onDone]);

  // confetti + dancing cast
  useEffect(() => {
    let raf;
    const bits = Array.from({ length: 90 }, () => ({
      x: Math.random() * W, y: Math.random() * -H, v: 40 + Math.random() * 80,
      c: ["#00ed64", "#ffe75e", "#ff5fa2", "#5ef2ff", "#c77dff"][Math.floor(Math.random() * 5)], r: Math.random() * 6,
    }));
    let last = performance.now();
    const draw = (ms) => {
      const ctx = ref.current?.getContext("2d");
      const dt = Math.min(0.05, (ms - last) / 1000); last = ms;
      if (ctx) {
        const t = ms / 1000;
        if (act === 2) drawAct2(ctx, t, F.dancers); else drawAct1(ctx, t);
        // confetti
        for (const b of bits) {
          b.y += b.v * dt; b.r += dt * 4; if (b.y > H) { b.y = -10; b.x = Math.random() * W; }
          ctx.save(); ctx.translate(b.x + Math.sin(b.r) * 8, b.y); ctx.rotate(b.r);
          ctx.fillStyle = b.c; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [act]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`finale act${act}`} onPointerDown={(e) => { if (!e.target.closest("button")) setStage((s) => (s === "dance" ? "credits" : s)); }}>
      <canvas ref={ref} width={W} height={H} />
      {stage === "dance" && (
        <div className="finale-cheer">
          <div className="cheer-big">{F.cheer}</div>
          <div className="cheer-small">{F.small}</div>
        </div>
      )}
      {stage === "credits" && (
        <div className="credits">
          <div className="credits-roll" style={{ animationDuration: `${F.rollSecs}s` }}>
            {F.credits.map(([a, b], i) => (
              <div key={i} className="credit"><div className="credit-a">{a}</div>{b && <div className="credit-b">{b}</div>}</div>
            ))}
          </div>
        </div>
      )}
      {stage === "tag" && (
        <div className="credits tag">
          <div className="tag-line">{F.tag.line}</div>
          {F.tag.tv ? <TagTV /> : <TagMuse />}
          <div className="tag-quote">{F.tag.quote}</div>
          <div className="tag-end">{F.tag.end}</div>
          <div className="overlay-actions">
            {F.tag.next && onNext && <button onClick={onNext}>{F.tag.next}</button>}
            <button onClick={onDone}>🏠 Home</button>
          </div>
        </div>
      )}
      <button className="skip" onClick={onDone}>Skip ⏭</button>
    </div>
  );
}

// Act I: a night party under spotlights. Plants in a line, Mongo spinning, the reformed Architect
// cheering and one fan Muse in the corner.
function drawAct1(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#1a1040"); sky.addColorStop(1, "#1d4a35");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // spotlights
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(t * 0.8 + i * 2) * 0.4;
    ctx.save(); ctx.translate(200 + i * 280, 0); ctx.rotate(a);
    ctx.fillStyle = "rgba(255,255,200,.07)";
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(120, H); ctx.lineTo(-120, H); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#235c40"; ctx.fillRect(0, 410, W, H - 410);
  // dancing plants in a line
  DANCERS.forEach((type, i) => {
    const beat = t * 4 + i * 0.7;
    const x = 90 + i * 130 + Math.sin(beat * 0.5) * 10;
    const hop = Math.abs(Math.sin(beat)) * 22;
    ctx.save(); ctx.translate(x, 380 - hop); ctx.rotate(Math.sin(beat) * 0.25);
    drawPlant(ctx, type, 0, 0, 1.1, t + i, { firing: Math.sin(beat) > 0.9 });
    ctx.restore();
  });
  // Mongo front and centre, spinning hops
  ctx.save();
  const mh = Math.abs(Math.sin(t * 3)) * 30;
  ctx.translate(W / 2, 250 - mh); ctx.rotate(Math.sin(t * 3) * 0.3);
  drawLeafPlant(ctx, 0, 0, 2.2, t, false);
  ctx.restore();
  // the reformed Architect cheering, and one fan Muse in the corner
  drawArchitect(ctx, 760, 245 - Math.abs(Math.sin(t * 4)) * 14, 1.6, t * 2, true);
  ctx.save(); ctx.translate(180, 250 - Math.abs(Math.sin(t * 4 + 1)) * 12); ctx.scale(1.4, 1.4);
  drawMuse(ctx, { type: "scout", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: false, slowed: 0 });
  ctx.restore();
}

// Act II: blue sky over the Grove again. The Act II plants dance in the back row; in front, the
// Muses and the golden Architect hold up a vine between them, and Mongo bounces on it like a
// trampoline. Upriver, Monolith's smokestacks stand quiet, with leaves growing up them.
const MONGO_BOUNCE = 1.3; // bounces a second
const FRONT_Y = 440;
function drawAct2(ctx, t, dancers) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#5fb4ff"); sky.addColorStop(0.55, "#bfe6ff"); sky.addColorStop(1, "#e9fbff");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // the sun, back at last, with slowly turning rays
  ctx.save(); ctx.translate(110, 90); ctx.rotate(t * 0.2);
  ctx.fillStyle = "rgba(255,236,140,.35)";
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(90, -16); ctx.lineTo(90, 16); ctx.lineTo(0, 8); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(110, 90, 40, 0, Math.PI * 2); ctx.fill();
  // a couple of white clouds drifting by
  for (const [cx, cy, k] of [[380, 70, 1], [700, 110, 0.8], [900, 55, 0.6]]) {
    const x = ((cx + t * 12 * k) % (W + 200)) - 100;
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath(); ctx.ellipse(x, cy, 46 * k, 16 * k, 0, 0, Math.PI * 2); ctx.ellipse(x + 30 * k, cy - 10 * k, 30 * k, 16 * k, 0, 0, Math.PI * 2); ctx.ellipse(x - 28 * k, cy - 6 * k, 24 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Monolith on the horizon: quiet now, with ivy climbing its smokestacks
  ctx.fillStyle = "#8fa6bd";
  ctx.fillRect(600, 200, 260, 80); ctx.fillRect(640, 170, 90, 30);
  for (const sx of [660, 720, 800]) {
    ctx.fillStyle = "#7a90a8"; ctx.fillRect(sx, 120, 18, 90);
    ctx.fillStyle = "#4fae45";
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.ellipse(sx + (k % 2 ? 16 : 2), 200 - k * 16, 6, 3, k % 2 ? -0.5 : 0.5, 0, Math.PI * 2); ctx.fill(); }
  }
  // the Grove's meadow
  ctx.fillStyle = "#58b85a"; ctx.fillRect(0, 280, W, H - 280);
  ctx.fillStyle = "#3f9b4b"; ctx.fillRect(0, 280, W, 6);
  ctx.fillStyle = "#4aa64e"; ctx.fillRect(0, 400, W, H - 400);
  // back row: the Act II plants line-dancing
  dancers.forEach((type, i) => {
    const beat = t * 4 + i * 0.6;
    const x = 60 + i * (840 / (dancers.length - 1)) + Math.sin(beat * 0.5) * 8;
    const hop = Math.abs(Math.sin(beat)) * 16;
    ctx.save(); ctx.translate(x, 318 - hop); ctx.rotate(Math.sin(beat) * 0.2);
    drawPlant(ctx, type, 0, 0, 0.8, t + i, { firing: Math.sin(beat) > 0.9 });
    ctx.restore();
  });
  // front row: Muses on the left, a Muse and the golden Architect on the right
  const p = (t * MONGO_BOUNCE) % 1, air = 4 * p * (1 - p); // Mongo's height, 0 on the vine, 1 at the top
  const squash = Math.max(0, 1 - air * 4); // the vine dips while Mongo lands on it
  const bob = (k) => Math.abs(Math.sin(t * 4 + k)) * 10;
  const front = [
    { x: 110, y: FRONT_Y - bob(0), draw: (y) => muse("scout", 110, y, 1.4, t, true) },
    { x: 290, y: FRONT_Y - bob(1), draw: (y) => muse("mega", 290, y, 1.15, t + 1, true) },
    { x: 670, y: FRONT_Y - bob(2), draw: (y) => muse("muse", 670, y, 1.3, t + 2, false) },
    { x: 840, y: FRONT_Y - 10 - bob(3), draw: (y) => muse("overseer", 840, y, 0.9, t, false, true) },
  ];
  // the vine they hold between them (the middle span is Mongo's trampoline)
  const hand = (d) => ({ x: d.x, y: d.y - 34 });
  const spans = [[front[0], front[1], 18], [front[1], front[2], 22 + squash * 40], [front[2], front[3], 18]];
  for (const [a, b, sag] of spans) vine(ctx, hand(a), hand(b), sag, t);
  for (const d of front) d.draw(d.y);
  // Mongo, bouncing high off the vine and flipping at the top
  const mx = 480, my = FRONT_Y - 34 + 22 + squash * 40 - 46 - air * 170;
  ctx.save(); ctx.translate(mx, my); ctx.rotate(air > 0.7 ? (p - 0.5) * Math.PI * 4 : 0);
  ctx.scale(1 + squash * 0.12, 1 - squash * 0.1);
  drawLeafPlant(ctx, 0, 0, 1.6, t, false);
  ctx.restore();

  function muse(type, x, y, s, ph, flip, golden = false) {
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
    drawMuse(ctx, { type, x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: ph, attacking: Math.sin(t * 4) > 0.6, slowed: 0, noBar: true, golden });
    ctx.restore();
  }
}

// A leafy vine strung between two points, sagging in the middle.
function vine(ctx, a, b, sag, t) {
  const mx = (a.x + b.x) / 2, my = Math.max(a.y, b.y) + sag * 2;
  ctx.save(); ctx.lineCap = "round";
  ctx.strokeStyle = "#2f7a33"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
  ctx.strokeStyle = "#7bd65a"; ctx.lineWidth = 2; ctx.stroke();
  for (let k = 1; k < 8; k++) {
    const u = k / 8, x = (1 - u) ** 2 * a.x + 2 * u * (1 - u) * mx + u * u * b.x, y = (1 - u) ** 2 * a.y + 2 * u * (1 - u) * my + u * u * b.y;
    ctx.fillStyle = k % 2 ? "#55b843" : "#7bd65a";
    ctx.beginPath(); ctx.ellipse(x, y + 4, 7, 3.5, (k % 2 ? 0.6 : -0.6) + Math.sin(t * 3 + k) * 0.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Act II's tag: Magenta's TV switches on in the dark. Every few seconds the picture glitches and
// something else looks out for a moment.
function TagTV() {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    const draw = (ms) => {
      const c = ref.current, ctx = c?.getContext("2d");
      if (ctx) {
        const t = ms / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        const glitch = t % 4.5 > 4.2;
        drawMagentaTV(ctx, c.width / 2, c.height / 2 + 24, 1.5, t, { mood: glitch ? "hive" : "happy", talk: Math.sin(t * 9) > 0 ? 0.6 : 0, sync: glitch ? 0.8 : 0.05 });
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={260} height={220} />;
}

function TagMuse() {
  const ref = useRef(null);
  useEffect(() => {
    let raf;
    const draw = (ms) => {
      const c = ref.current, ctx = c?.getContext("2d");
      if (ctx) {
        const t = ms / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save(); ctx.translate(c.width / 2, c.height / 2 + 30); ctx.scale(1.6, 1.6);
        drawMuse(ctx, { type: "overseer", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: Math.sin(t * 2) > 0.5, slowed: 0, noBar: true });
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={260} height={220} />;
}
