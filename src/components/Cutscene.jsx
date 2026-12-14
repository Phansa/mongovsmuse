import { useCallback, useEffect, useRef, useState } from "react";
import { drawLeafPlant, drawMuse, drawArchitect, drawPowerAura, mouthOpen, drawDuetSinger, drawDotsSwarm, drawHiveMark, roundRect, drawMagentaTV } from "../game/sprites.js";
import { CUTSCENES, NAMES, CUTSCENE_GRAY, CUTSCENE_SKY, CUTSCENE_NEON } from "../game/cutscenes.js";
import { isTalking, pressLine, TYPE_MS } from "../game/dialogue.js";
import { stingFor } from "../game/stings.js";
import { playSting, stopSting, wakeAudio } from "../game/audio.js";

const W = 960, H = 534, GROUND = 300;

// Act II: Monolith's data center on the far horizon, pouring smog into the sky.
function drawSmogStage(ctx, t, smog) {
  if (smog <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, smog * 2);
  ctx.fillStyle = "#26232a";
  ctx.fillRect(250, GROUND - 120, 300, 114);
  ctx.fillRect(300, GROUND - 160, 160, 40);
  for (const sx of [320, 380, 440, 500]) ctx.fillRect(sx, GROUND - 230, 18, 110);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = Math.sin(t * 3 + r * 5 + c * 2) > 0.2 ? "#ff8a3d" : "#4a3a32";
    ctx.fillRect(262 + c * 24, GROUND - 108 + r * 24, 12, 4);
  }
  ctx.restore();
  // smoke rising from the stacks and a grey haze over everything
  for (const sx of [329, 389, 449, 509]) for (let k = 0; k < 6; k++) {
    const ph = (t * 0.25 + k / 6 + sx * 0.01) % 1;
    ctx.fillStyle = `rgba(110,104,98,${0.5 * (1 - ph) * smog})`;
    ctx.beginPath(); ctx.arc(sx + ph * 120 + Math.sin(t + k) * 10, GROUND - 235 - ph * 200, 16 + ph * 50, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = `rgba(80,74,66,${0.35 * smog})`; ctx.fillRect(0, 0, W, H);
}

// mix two #rrggbb colours: k = 0 gives a, 1 gives b
const mixHex = (a, b, k) => "rgb(" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)).join(",") + ")";

// Act II daytime: a sky that should be blue, choked by smog. haze 0 = clear day, 1 = brown-grey murk.
function drawSmogSky(ctx, t, haze) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, mixHex("#5aa8e6", "#6e6658", haze));
  sky.addColorStop(1, mixHex("#bfe3f7", "#a39880", haze));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // the sun, fading to a dull disc behind the smog
  const sunA = 1 - haze * 0.75;
  ctx.fillStyle = `rgba(255,${Math.round(240 - haze * 90)},${Math.round(170 - haze * 110)},${sunA})`;
  ctx.shadowColor = "rgba(255,230,150,0.8)"; ctx.shadowBlur = 30 * (1 - haze);
  ctx.beginPath(); ctx.arc(140, 70, 30, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  // drifting smog banks, more and darker as it gets worse
  const banks = 3 + Math.round(haze * 7);
  for (let k = 0; k < banks; k++) {
    const y = 30 + ((k * 53) % 200);
    const x = ((k * 211 + t * (8 + k * 2)) % (W + 400)) - 200;
    ctx.fillStyle = `rgba(${Math.round(120 - haze * 40)},${Math.round(112 - haze * 40)},${Math.round(100 - haze * 40)},${0.12 + haze * 0.3})`;
    ctx.beginPath(); ctx.ellipse(x, y, 160 + k * 12, 26 + (k % 3) * 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 90, y - 12, 90, 22, 0, 0, Math.PI * 2); ctx.fill();
  }
  // a low brown band sitting on the horizon
  const band = ctx.createLinearGradient(0, GROUND - 120, 0, GROUND);
  band.addColorStop(0, "rgba(110,95,70,0)"); band.addColorStop(1, `rgba(110,95,70,${0.25 + haze * 0.5})`);
  ctx.fillStyle = band; ctx.fillRect(0, GROUND - 120, W, 120);
}

// Act III: the valley at night, all neon and rain (fictional signs only).
const NEON_TOWERS = Array.from({ length: 16 }, (_, i) => ({ x: i * 62 - 20, w: 40 + (i * 17) % 30, h: 90 + (i * 53) % 130 }));
function drawNeonStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, "#0b0424"); sky.addColorStop(1, "#2a0b4a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const b of NEON_TOWERS) {
    ctx.fillStyle = "#1b0f3a"; ctx.fillRect(b.x, GROUND - b.h, b.w, b.h);
    for (let wy = GROUND - b.h + 8; wy < GROUND - 10; wy += 12) for (let wx = b.x + 5; wx < b.x + b.w - 5; wx += 9)
      if (Math.sin(wx * 1.7 + wy * 0.9 + Math.floor(t * 0.4 + wx)) > 0.55) { ctx.fillStyle = (wx + wy) % 3 ? "rgba(255,79,216,.55)" : "rgba(94,242,255,.5)"; ctx.fillRect(wx, wy, 4, 5); }
  }
  const sign = (x, y, text, col, size) => { ctx.save(); ctx.font = `bold ${size}px Trebuchet MS`; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillStyle = col; ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 3 + x); ctx.fillText(text, x, y); ctx.restore(); };
  sign(60, 120, "COALITION", "#ff4fd8", 22); sign(600, 90, "ALWAYS ON · ALWAYS HELPFUL", "#5ef2ff", 15);
  // circuit-trace grass
  ctx.fillStyle = "#0d3b2e"; ctx.fillRect(0, GROUND - 6, W, H);
  ctx.strokeStyle = "rgba(0,237,100,.35)"; ctx.lineWidth = 1.5;
  for (let i = 0; i < 12; i++) { const x = (i * 137) % W, y = GROUND + 20 + (i * 41) % 200; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y); ctx.lineTo(x + 52, y + 10); ctx.lineTo(x + 110, y + 10); ctx.stroke(); }
  // rain
  ctx.strokeStyle = "rgba(170,200,255,.2)"; ctx.lineWidth = 1;
  for (let i = 0; i < 120; i++) { const x = ((i * 173) + 2000 - t * 40) % W, y = ((i * 97) + t * 420) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke(); }
}

function drawStage(ctx, t, haze = null) {
  if (haze !== null) drawSmogSky(ctx, t, haze);
  else {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1a1040"); sky.addColorStop(1, "#2b1b5c");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(t + i)})`;
      ctx.fillRect((i * 173) % W, (i * 97) % 180, 2, 2);
    }
    // moon
    ctx.fillStyle = "#fff6d6"; ctx.beginPath(); ctx.arc(140, 70, 26, 0, Math.PI * 2); ctx.fill();
  }
  // the Muse Tower across the river
  ctx.fillStyle = "#3a2470";
  ctx.beginPath(); ctx.moveTo(850, GROUND - 10); ctx.lineTo(870, 40); ctx.lineTo(900, 20); ctx.lineTo(930, 40); ctx.lineTo(950, GROUND - 10); ctx.fill();
  for (let r = 0; r < 9; r++) for (let c = 0; c < 3; c++) {
    const on = Math.sin(t * 2 + r * 3 + c) > -0.3;
    ctx.fillStyle = on ? "#ff5fa2" : "#5e3a9a";
    ctx.fillRect(876 + c * 18, 60 + r * 24, 8, 10);
  }
  ctx.fillStyle = "#5ef2ff"; ctx.shadowColor = "#5ef2ff"; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(900, 16, 5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  // river
  ctx.fillStyle = "#1d3f7a"; ctx.fillRect(680, GROUND - 6, 120, H);
  ctx.strokeStyle = "rgba(143,255,230,.35)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); const y = GROUND + 10 + i * 22;
    ctx.moveTo(690 + ((t * 30 + i * 40) % 60), y); ctx.lineTo(720 + ((t * 30 + i * 40) % 60), y); ctx.stroke();
  }
  // the Grove (left) and the far bank (right)
  ctx.fillStyle = "#1d4a35"; ctx.fillRect(0, GROUND - 6, 680, H);
  ctx.fillStyle = "#2a2050"; ctx.fillRect(800, GROUND - 6, 160, H);
  ctx.fillStyle = "#2f6e4a";
  for (let x = 0; x < 680; x += 24) { ctx.beginPath(); ctx.ellipse(x, GROUND - 6, 14, 6, 0, Math.PI, 0); ctx.fill(); }
  // little background plants in the Grove
  for (const [x, s] of [[60, 0.7], [470, 0.55], [130, 0.5]]) {
    ctx.globalAlpha = 0.55; drawLeafPlant(ctx, x, GROUND - 40, s, t + x, false); ctx.globalAlpha = 1;
  }
}

export default function Cutscene({ id, onDone }) {
  const beats = CUTSCENES[id] || [];
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0); // typed characters
  const ref = useRef(null);
  const actors = useRef({});
  const beatRef = useRef(null);
  const shownRef = useRef(0);
  const fullAt = useRef(0); // when the current line finished showing
  const smog = useRef(0), smogTarget = useRef(0); // Act II haze, eased toward the beat's level
  const sky = useRef(CUTSCENE_SKY[id] ?? null), skyTarget = useRef(CUTSCENE_SKY[id] ?? null); // a beat can clear the sky
  const [gray, setGray] = useState(CUTSCENE_GRAY[id] || 0); // ...and bring the colour back
  const beat = beats[i];
  beatRef.current = beat;
  shownRef.current = shown;

  // apply this beat's stage directions
  useEffect(() => {
    if (!beat) return;
    const now = performance.now() / 1000;
    for (const [name, d] of Object.entries(beat.set || {})) {
      // a new actor simply appears in its form; only later form changes animate
      const a = actors.current[name] || (actors.current[name] = { x: d.x ?? 480, tx: d.x ?? 480, show: false, form: d.form || "gardener" });
      if (d.flip !== undefined) a.flip = d.flip;
      // scouts slide in from the side they face away from
      if (d.x !== undefined) { a.tx = d.x; if (!a.show) a.x = d.x + (name.startsWith("scout") || name === "mega1" ? (a.flip ? -120 : 120) : 0); }
      if (d.show !== undefined) a.show = d.show;
      if (d.sync !== undefined) a.sync = d.sync; // Magenta: how much of it the hive has (its screen glitches)
      if (d.form && d.form !== a.form) { a.prevForm = a.form; a.form = d.form; a.morphAt = now; }
    }
    if (beat.smog !== undefined) { smogTarget.current = beat.smog; if (i === 0) smog.current = beat.smog * 0.4; }
    if (beat.sky !== undefined) skyTarget.current = beat.sky;
    if (beat.gray !== undefined) setGray(beat.gray);
    setShown(0); shownRef.current = 0; fullAt.current = 0;
    // the line's sting plays once as it appears; a new line cuts off the last one
    const st = stingFor(beat, id, i);
    if (st) playSting(st.emotion, st); else stopSting();
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopSting(), []);

  // typewriter
  useEffect(() => {
    if (!beat || shown >= beat.text.length) return;
    const id = setTimeout(() => setShown((n) => Math.min(beat.text.length, n + 1)), TYPE_MS);
    return () => clearTimeout(id);
  }, [shown, beat]);

  // first press finishes the line; only a later press moves on (and not a split second later)
  useEffect(() => { if (beat && shown >= beat.text.length && fullAt.current === 0 && shownRef.current >= beat.text.length) fullAt.current = performance.now(); }, [shown, beat]);
  const next = useCallback(() => {
    wakeAudio(); // phones only let audio start (or resume) from a tap
    const b = beatRef.current;
    if (!b) return;
    const now = performance.now();
    const what = pressLine({ text: b.text, shown: shownRef.current, fullAt: fullAt.current, now, last: i + 1 >= beats.length });
    if (what === "finish") { shownRef.current = b.text.length; fullAt.current = now; setShown(b.text.length); return; }
    if (what === "wait") return;
    fullAt.current = Infinity; // nothing more until the next line is on screen
    if (what === "end") onDone();
    else setI(i + 1);
  }, [i, shown, beats.length, onDone]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) next(); }
      else if (e.key === "Escape") { e.stopImmediatePropagation(); onDone(); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [next, onDone]);

  // draw loop
  useEffect(() => {
    let raf;
    const draw = (ms) => {
      const ctx = ref.current?.getContext("2d");
      if (ctx) {
        const t = ms / 1000;
        if (sky.current !== null) sky.current += (skyTarget.current - sky.current) * 0.02;
        if (CUTSCENE_NEON[id]) drawNeonStage(ctx, t); else drawStage(ctx, t, sky.current);
        smog.current += (smogTarget.current - smog.current) * 0.02;
        drawSmogStage(ctx, t, smog.current);
        const b = beatRef.current;
        const speaker = b?.who;
        for (const [name, a] of Object.entries(actors.current)) {
          if (!a.show) continue;
          a.x += (a.tx - a.x) * 0.06;
          const talking = isTalking(speaker, name);
          // only move the mouth while the line is still typing out
          const typing = talking && shownRef.current < (b?.text.length || 0);
          const talk = typing ? mouthOpen(t) : 0;
          const hop = typing ? Math.abs(Math.sin(t * 6)) * 2 : 0;
          ctx.save();
          if (name === "mongo") drawLeafPlant(ctx, a.x, GROUND - 60 - hop, 1.9, t, false, talk);
          else if (name.startsWith("tusker")) {
            ctx.translate(a.x, GROUND - 46 - hop); ctx.scale(1.7, 1.7);
            drawMuse(ctx, { type: a.form && a.form !== "gardener" ? a.form : "tusker", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: typing, slowed: 0, noBar: true });
          } else if (name === "auditor") {
            ctx.translate(a.x, GROUND - 56 - hop); ctx.scale(1.5, 1.5);
            drawMuse(ctx, { type: "auditor", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: typing, slowed: 0, noBar: true });
          } else if (name === "oracle") {
            ctx.translate(a.x, GROUND - 40 - hop); ctx.scale(1.25, 1.25);
            // the orb blazes only on lines marked orb: true (her prophecies), easing in and out
            a.glow = (a.glow || 0) + ((b?.orb && b.who === "oracle" ? 1 : 0) - (a.glow || 0)) * 0.08;
            drawMuse(ctx, { type: "oracle", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, glow: a.glow, slowed: 0, noBar: true });
          } else if (name === "mega1") {
            ctx.translate(a.x, GROUND - 56 - hop); ctx.scale(a.flip ? -1.3 : 1.3, 1.3);
            drawMuse(ctx, { type: "mega", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t + 2, attacking: false, slowed: 0, noBar: true, talk });
          } else if (name === "duet1") {
            drawDuetSinger(ctx, a.x, GROUND - 52 - hop, 1.6, t, { hive: a.form === "hive", talk });
          } else if (name === "magenta") {
            // Magenta, the AI gardener: a little TV floating above the Grove (form is its mood)
            drawMagentaTV(ctx, a.x, GROUND - 170 + Math.sin(t * 1.8) * 6 - hop, 1.05, t, { mood: a.form === "gardener" ? "happy" : a.form, talk, sync: a.sync || 0 });
          } else if (name === "dots1") {
            drawDotsSwarm(ctx, a.x, GROUND - 40 - hop, 1.5, t, { hive: a.form === "hive" });
          } else if (name === "hoodie") {
            // the Architect's old Muse hoodie, held up, with a chip glowing in the lining
            ctx.translate(a.x, GROUND - 110 + Math.sin(t * 2) * 3);
            ctx.fillStyle = "#d9cdbd"; roundRect(ctx, -30, -22, 60, 52, 12); ctx.fill();
            ctx.fillStyle = "#a8997f"; ctx.beginPath(); ctx.arc(0, -20, 16, Math.PI, 0); ctx.fill();
            ctx.fillRect(-42, -16, 14, 34); ctx.fillRect(28, -16, 14, 34);
            ctx.shadowColor = "#c77dff"; ctx.shadowBlur = 14 + 8 * Math.sin(t * 6);
            ctx.fillStyle = "#c77dff"; ctx.fillRect(-8, -2, 16, 12); ctx.shadowBlur = 0;
            ctx.strokeStyle = "#1a1030"; ctx.lineWidth = 1; for (let k = -6; k <= 6; k += 4) { ctx.beginPath(); ctx.moveTo(k, 10); ctx.lineTo(k, 14); ctx.stroke(); }
          } else if (name.startsWith("scout")) {
            ctx.translate(a.x, GROUND - 52 - hop); ctx.scale(a.flip ? -1.5 : 1.5, 1.5);
            drawMuse(ctx, { type: "scout", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t + (name === "scout2" ? 1 : 0), attacking: false, slowed: 0, talk });
            if (a.form === "hive") drawHiveMark(ctx, 0.9, t); // the hive in its eyes
          } else if (name === "architect") {
            const morph = a.morphAt ? t - a.morphAt : 99;
            const powerUp = a.form === "golden";
            const dur = powerUp ? 2.8 : 1.2, swap = powerUp ? 1.9 : 0.7;
            const form = morph < swap ? a.prevForm : a.form;
            const shake = morph < dur ? (Math.random() - 0.5) * (powerUp ? 14 * Math.min(1, morph / swap) : 8 * (1 - morph / dur)) : 0;
            // the whole stage rumbles while he powers up
            const canvas = ref.current;
            if (canvas) canvas.style.transform = powerUp && morph < dur ? `translate(${(Math.random() - 0.5) * 6}px, ${(Math.random() - 0.5) * 6}px)` : "";
            if (form === "overseer" || form === "golden") {
              ctx.translate(a.x + shake, GROUND - 78 - hop); ctx.scale(1.25, 1.25);
              if (powerUp && morph < swap) drawPowerAura(ctx, t, Math.min(1, morph / swap));
              drawMuse(ctx, { type: "overseer", x: 0, y: 0, hp: 1, maxHp: 1, flash: powerUp && morph < swap && Math.sin(t * 40) > 0.6 ? 1 : 0, phase: t, attacking: (powerUp && morph < dur) || (talking && Math.sin(t * 3) > 0.6), slowed: 0, noBar: true, talk, golden: form === "golden" });
            } else drawArchitect(ctx, a.x + shake, GROUND - 52 - hop, 1.9, t, typing);
            if (powerUp && morph < dur) {
              // energy rising from the ground into him, then a gold flash
              ctx.restore(); ctx.save();
              for (let j = 0; j < 16; j++) {
                const k = (morph * 1.5 + j / 16) % 1;
                ctx.fillStyle = `rgba(255,${200 + j * 3},80,${1 - k})`;
                ctx.fillRect(a.x - 80 + j * 10 + Math.sin(j * 3 + t * 5) * 6, GROUND - k * 220, 3, 14);
              }
              const flash = Math.max(0, 1 - Math.abs(morph - swap) * 3);
              if (flash > 0) { ctx.fillStyle = `rgba(255,246,190,${flash * 0.9})`; ctx.fillRect(0, 0, W, H); }
            } else if (morph < dur) {
              // swirl of neon and a flash at the swap
              ctx.restore(); ctx.save();
              const k = morph / 1.2;
              for (let j = 0; j < 10; j++) {
                const ang = j / 10 * Math.PI * 2 + morph * 8;
                ctx.fillStyle = a.form === "overseer" ? "#c77dff" : "#7dff9a";
                ctx.beginPath(); ctx.arc(a.x + Math.cos(ang) * 70 * (1 - k * 0.5), GROUND - 90 + Math.sin(ang) * 70 * (1 - k * 0.5), 5, 0, Math.PI * 2); ctx.fill();
              }
              const flash = Math.max(0, 1 - Math.abs(morph - 0.7) * 4);
              if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash * 0.85})`; ctx.fillRect(0, 0, W, H); }
            }
          }
          ctx.restore();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!beat) return null;
  const name = NAMES[beat.who] ?? beat.who;
  return (
    <div className="cutscene" style={gray ? { filter: `grayscale(${gray})`, transition: "filter 2.5s" } : CUTSCENE_GRAY[id] ? { filter: "none", transition: "filter 2.5s" } : undefined} onPointerDown={(e) => { if (!e.target.closest("button")) next(); }}>
      <canvas ref={ref} width={W} height={H} />
      <div className={`dialog who-${beat.who}`}>
        {name && <div className="dialog-name">{name}</div>}
        <div className="dialog-text">{beat.text.slice(0, shown)}</div>
        <div className="dialog-hint">{i + 1}/{beats.length} · {matchMedia("(pointer: coarse)").matches ? "Tap to continue" : "Space or tap to continue"}</div>
      </div>
      <button className="skip" onClick={onDone}>Skip ⏭</button>
    </div>
  );
}
