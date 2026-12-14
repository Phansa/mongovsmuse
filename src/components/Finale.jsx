import { useEffect, useRef, useState } from "react";
import { drawLeafPlant, drawMuse, drawArchitect } from "../game/sprites.js";
import { drawPlant } from "../game/render.js";

const W = 960, H = 534;
const DANCERS = ["brace", "twin", "ivy", "root", "shard", "drop", "ttl"];
const CREDITS = [
  ["MONGO vs MUSE", ""],
  ["Starring", ""],
  ["Mongo Leaf", "as itself"],
  ["The Architect", "as the Head Gardener, briefly the Muse Overseer"],
  ["Brace Sprout · Twin Brace", "as the front line"],
  ["Index Ivy", "as the slowdown"],
  ["Replica Set Root", "as the wall (and its replica)"],
  ["Shard Shrub", "as three lanes at once"],
  ["Drop Bloom · TTL Thistle", "as the big red buttons"],
  ["The Muses", "as themselves, at enterprise scale"],
  ["", ""],
  ["Game design", "Phansa"],
  ["Music", "Original breakcore, played live by your browser"],
  ["Built with", "React, Vite and a lot of dew"],
  ["Made with", "Claude"],
  ["", ""],
  ["No Muses were permanently harmed.", "They were rolled back."],
];

// Victory dance -> credits roll -> post-credits tag.
export default function Finale({ onDone }) {
  const [stage, setStage] = useState("dance"); // dance | credits | tag
  const ref = useRef(null);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  useEffect(() => {
    const id = stage === "dance" ? setTimeout(() => setStage("credits"), 7000)
      : stage === "credits" ? setTimeout(() => setStage("tag"), 26000) : null;
    return () => clearTimeout(id);
  }, [stage]);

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
  }, []);

  return (
    <div className="finale" onPointerDown={(e) => { if (!e.target.closest("button")) setStage((s) => (s === "dance" ? "credits" : s)); }}>
      <canvas ref={ref} width={W} height={H} />
      {stage === "dance" && (
        <div className="finale-cheer">
          <div className="cheer-big">THE GROVE IS WEB SCALE!</div>
          <div className="cheer-small">🎉 Hooray! Hooray! Hooray! 🎉</div>
        </div>
      )}
      {stage === "credits" && (
        <div className="credits">
          <div className="credits-roll">
            {CREDITS.map(([a, b], i) => (
              <div key={i} className="credit"><div className="credit-a">{a}</div>{b && <div className="credit-b">{b}</div>}</div>
            ))}
          </div>
        </div>
      )}
      {stage === "tag" && (
        <div className="credits tag">
          <div className="tag-line">Meanwhile, across the river…</div>
          <TagMuse />
          <div className="tag-quote">“The Muse Tower is hiring again. All your Grove are belong to… next quarter.”</div>
          <div className="tag-end">The End?</div>
          <button onClick={onDone}>Back to menu</button>
        </div>
      )}
      <button className="skip" onClick={onDone}>Skip ⏭</button>
    </div>
  );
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
