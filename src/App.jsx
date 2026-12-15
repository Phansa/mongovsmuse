import VersionTag from "./components/VersionTag.jsx";
import MagentaHistory from "./components/MagentaHistory.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { BOSS_ABILITIES, createState, musesLeft, update, cellAt, plant, recall, cooldownLeft, endlessWaveStart, ENDLESS_WAVE_LEN, startTutorial, endTutorial, startDemos, endDemos, rootAccess, rootAccessLeft, syncLevel, answerSuggestion, pingLane, dispelAt, meetingOn } from "./game/engine.js";
import { TUTORIAL, markTutorialSeen } from "./game/tutorial.js";
import { DEMOS } from "./game/demos.js";
import { clientToBoard } from "./game/geometry.js";
import { drawPlant } from "./game/render.js";
import { PLANTS, MUSES } from "./game/config.js";
import GameCanvas from "./components/GameCanvas.jsx";
import Hud from "./components/Hud.jsx";
import Overlay from "./components/Overlay.jsx";
import { magentaTintOn, act3PanelOn } from "./game/magentaTint.js";
import { SCENE_FADE_MS } from "./game/sceneFade.js";
import Cutscene from "./components/Cutscene.jsx";
import Finale from "./components/Finale.jsx";
import AllyPortrait from "./components/AllyPortrait.jsx";
import { CAMPAIGN, campaignLevel, campaignProgress, savedProgress, devMode, setDevMode, unlockLevel, endlessLevel, endlessBest, saveEndlessBest, levelStars, saveStars, starsFor, magentaBest, saveMagentaBest, magentaRuns, saveMagentaRun, ACT2_START, ACT2_SOON, ACT3_START, ACT3_SOON } from "./game/levels.js";
import MagentaPanel from "./components/MagentaPanel.jsx";
import MagentaFace from "./components/MagentaFace.jsx";
import Grove, { AtlasBook } from "./components/Grove.jsx";
import { groveSave, bankRun as bankRunCredits, keroIntro, giftLevelId, withPowerUps, goldSkinsOn, CREDITS_PER_FOE, HARD_CREDITS } from "./game/grove.js";
import { setGoldSkins, setTint } from "./game/skins.js";
import { level1 } from "./game/level1.js";
import { DEFAULT_ORDERS, gardenerTick } from "./game/gardener.js";
import SideCharacter from "./components/SideCharacter.jsx";
import { MUSE_LINES, TUSKER_LINES, COALITION_LINES, ROOT_LINES, FOE_DEFEAT, banterFor, foeName, pick } from "./game/quotes.js";
import { cellAt as boardCell, handPlantOk, airGapped, finisherReady, disconnect } from "./game/engine.js";
import { getVolumes, setMusicVolume, setMusicHold, setSfxVolume, unlock, isMuted, setMuted, restartMusic, trackName, nextTrack, playVictory, playHome, playGrove, setPlaylist, playBoss, pickableTracks, playTrackNamed, isShuffle, setShuffle, isRepeat, setRepeat } from "./game/audio.js";
import "./App.css";

// Magenta mode tints the whole screen (light by default; ?tint=duotone or ?tint=neon to try others)
const MAGENTA_TINT = (typeof location !== "undefined" && new URLSearchParams(location.search).get("tint")) || "light";

function snapshot(st) {
  const lastT = st.schedule[st.schedule.length - 1].t;
  return {
    dew: Math.floor(st.dew), // Scrapers drain it a little at a time
    left: musesLeft(st),
    status: st.status,
    progress: st.endless ? Math.max(0, Math.min(1, (st.time - endlessWaveStart(st.wave)) / ENDLESS_WAVE_LEN)) : Math.min(1, st.time / lastT),
    endless: st.endless, wave: st.wave, stats: { ...st.stats }, time: st.time,
    countdown: Math.max(0, Math.ceil(st.schedule[0].t - st.time)),
    checkpointAt: st.endless ? null : (st.checkpoint.final ? st.firstCheckpointT : st.checkpoint.t) / lastT,
    finalAt: st.finalWave ? st.finalWave.t / lastT : null, final: !!st.checkpoint.final,
    phase: st.checkpoint.phase,
    surgeIn: Math.max(0, Math.ceil(st.checkpoint.t - st.time)),
    track: trackName(),
    boss: st.muses.find((m) => MUSES[m.type].boss)?.type || null, // a boss on the board gets its own song
    plants: st.plants, label: st.label,
    watts: st.watts, smog: st.smogNow ?? st.smog, act2: st.vents.length > 0 || st.smog > 0,
    // Act III: Sync, the Coalition's suggestion on screen, and who the enemies are (bots)
    act3: !!st.act3, sync: st.act3 ? syncLevel(st) : 0, foe: st.act3 ? 3 : st.vents.length > 0 || st.smog > 0,
    suggestion: st.suggestion ? { ...st.suggestion, left: Math.max(0, st.suggestion.until - st.time), window: st.suggestCfg.window, veto: !!st.suggestCfg.veto } : null,
    handPlant: !!st.handPlant, meeting: meetingOn(st),
    finisher: st.act3 && finisherReady(st), // level 15: the Singularity is ready to be disconnected
    rootAccess: rootAccessLeft(st), timeStop: !!st.timeStop, hard: !!st.hard,
    tutorial: st.tutorial && st.tutorial.step !== "over" ? st.tutorial.step : null,
    bossCast: st.bossCast && st.time < st.bossCast.until ? { id: st.bossCast.id, warn: st.time < st.bossCast.castAt } : null,
    demo: st.demo ? { id: st.demo.id, n: st.demo.i + 1, of: st.demo.list.length } : null,
    eventAt: st.goldenEvent ? st.goldenEvent.t / lastT : null, // level 10's gold flag
    event: st.goldenEvent && ["herd", "golden", "blast"].includes(st.goldenEvent.phase) ? st.goldenEvent.phase : null,
    portrait: (st.demo?.sim || st).portrait || null, // level 10: an allied Muse speaking on the left
    cooldowns: Object.fromEntries(Object.entries(PLANTS).map(([k, d]) => {
      const left = cooldownLeft(st, k);
      return [k, d.cooldown && left > 0 ? { left, frac: left / d.cooldown } : null];
    })),
  };
}

export default function App() {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = createState();
  const [snap, setSnap] = useState(() => snapshot(stateRef.current));
  const [selected, setSelected] = useState(null);
  const [paused, setPaused] = useState(false);
  // Screens over the board: "Begin?" title (pick a mode) -> campaign level map ->
  // cutscene -> a quick "Start!" flash -> play (null).
  const [intro, setIntroState] = useState("begin"); // begin | map | scene | start | null
  const introRef = useRef("begin");
  const setIntro = (v) => {
    introRef.current = v; setIntroState(v);
    // a pending "Start!" timer must not close whatever screen comes next
    if (v !== null) clearTimeout(startTimer.current);
    // drop focus from the button that was clicked, so Space doesn't press it again
    if (typeof document !== "undefined") document.activeElement?.blur?.();
  };
  const startTimer = useRef(null);
  const rootKey = useRef(null);
  const touch = useRef(typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches).current;
  const [mode, setMode] = useState("classic"); // classic | campaign
  const [choice, setChoice] = useState(0); // title screen: 0 campaign, 1 quick battle, 2 Atlas Infinite, 3 Magenta
  const [levelIdx, setLevelIdx] = useState(0);
  const [mapPick, setMapPick] = useState(0);
  const [progress, setProgress] = useState(campaignProgress);
  const [dev, setDev] = useState(devMode);
  // golden skins from the Grove shop: re-read when the Grove closes or developer mode (its own wallet) flips
  useEffect(() => { setGoldSkins(goldSkinsOn()); }, [intro, dev]);
  const toggleDev = () => { setDevMode(!dev); setDev(!dev); setProgress(campaignProgress()); setCredits(groveSave().credits); };
  // The footer links, with the developer mode checkbox beside Report a bug. The phone's full-screen
  // title and map sheets cover the page footer, so they carry their own copy (.sheet-footer).
  const footerLinks = (
    <>
      <a href="?editor" style={{ color: "#8fffe6" }}>🎛 Song editor</a> · <a href="?stings" style={{ color: "#8fffe6" }}>🔊 Cutscene sounds</a> · <a href="https://github.com/Phansa/mongovsmuse/issues/new" target="_blank" rel="noreferrer" style={{ color: "#8fffe6" }}>🐞 Report a bug</a><span className="dev-wrap"><span className="dev-sep"> · </span><label className={`dev-check${dev ? " on" : ""}`} title="Opens every campaign level and gives a pretend wallet. Your real save is untouched." onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={dev} onChange={(e) => { toggleDev(); e.target.blur(); }} />🛠 Developer mode</label></span>
    </>
  );
  const [scene, setScene] = useState(null); // { id, then }
  // When a cutscene ends, a dark cover (the cutscene's own background) fades away over the board,
  // so the plain board never flashes up between the cutscene and "Start!" (or the demos).
  const [sceneFade, setSceneFade] = useState(0);
  const fadeTimer = useRef(null);
  const [muted, setMutedState] = useState(isMuted());
  const [speed, setSpeed] = useState(1);
  // Fast forward: 1x/2x everywhere; Magenta mode alone also offers 3x, 4x and 5x.
  const maxSpeed = mode === "magenta" || snap.act3 ? 5 : 2; // Act III is played with the Magenta gardener too
  const maxSpeedRef = useRef(2);
  maxSpeedRef.current = maxSpeed; // the key listener is set up once, so it reads this ref
  const cycleSpeed = () => setSpeed((v) => (v >= maxSpeedRef.current ? 1 : v + 1));
  useEffect(() => { if (speed > maxSpeed) setSpeed(1); }, [maxSpeed, speed]);
  const [vols, setVols] = useState(getVolumes);
  const changeVol = (kind, v) => {
    unlock();
    if (kind === "music") setMusicVolume(v); else setSfxVolume(v);
    setVols(getVolumes());
  };
  // 2x speeds up the game only; the music stays at normal tempo
  const [shuffle, setShuffleState] = useState(isShuffle());
  const toggleShuffle = () => { setShuffle(!isShuffle()); setShuffleState(isShuffle()); };
  const [repeat, setRepeatState] = useState(isRepeat());
  const toggleRepeat = () => { setRepeat(!isRepeat()); setRepeatState(isRepeat()); };
  const skipTrack = () => { unlock(); nextTrack(); onTick(); };
  const toggleMute = () => { setMuted(!isMuted()); setMutedState(isMuted()); };

  const onTick = useCallback(() => setSnap(snapshot(stateRef.current)), []);

  // ---- Side characters talking ----
  const [lines, setLines] = useState({ mongo: null, muse: null });
  const talk = useRef({ mongo: { last: null, at: -99, timer: null }, muse: { last: null, at: -99, timer: null } });
  const say = useCallback((who, list, { minGap = 0, hold = 3.5 } = {}) => {
    const now = performance.now() / 1000;
    const tk = talk.current[who];
    if (now - tk.at < minGap) return;
    const line = pick(list, tk.last);
    tk.last = line; tk.at = now;
    setLines((l) => ({ ...l, [who]: line }));
    clearTimeout(tk.timer);
    tk.timer = setTimeout(() => setLines((l) => ({ ...l, [who]: null })), hold * 1000);
  }, []);
  // Act II swaps the Muse for a Tusker beside the board, with its own lines
  const act2Now = () => { const st = stateRef.current; return !!st && (st.vents.length > 0 || st.smog > 0); };
  // which act's foe sits beside the board: true for Act II, 3 for Act III (a Coalition Muse), else false
  const foeAct = () => (stateRef.current?.act3 ? 3 : act2Now());
  const foeLines = () => (foeAct() === 3 ? COALITION_LINES : act2Now() ? TUSKER_LINES : MUSE_LINES);
  const onEvents = useCallback((events) => {
    const act2 = foeAct();
    for (const e of events) {
      const b = banterFor(e, act2);
      if (b && (!b.chance || Math.random() < b.chance)) say(b.who, b.lines, b);
    }
    if (events.includes("bossWarn")) { const bc = stateRef.current.bossCast; if (bc) say("muse", [BOSS_ABILITIES[bc.id].line], { hold: 4 }); }
    // level 14: Magenta "takes a meeting", like the Architect did in Act I, and he talks it back
    if (events.includes("meeting")) {
      setMgLog((x) => [...x.slice(-20), "Magenta: Sorry, I'm taking a meeting.", "The Architect: I know that line. I said that line. Don't make my mistake, kid."]);
      say("muse", ["Take your time, Magenta. We'll look after the Grove."], { hold: 5 });
    }
    if (events.includes("finisher")) {
      setMgLog((x) => [...x.slice(-20), "The Architect: It's hanging by a thread! Give it the one real order: disconnect!"]);
      say("mongo", ["It's hanging by a thread! Type: disconnect!"], { hold: 6 });
    }
    if (events.includes("disconnect")) say("mongo", ["Disconnected. Welcome home, Magenta."], { hold: 6 });
    if (events.includes("architect")) setMgLog((x) => [...x.slice(-20), "The Architect: I wore that chip for years. My turn to talk."]);
    if (events.includes("meetingEnd")) setMgLog((x) => [...x.slice(-20), "Magenta: …You're right. Meeting's over. I'm back."]);
    if (events.includes("won")) say("muse", FOE_DEFEAT[act2 === 3 ? "coalition" : act2 ? "tusker" : "muse"], { hold: 6 });
  }, [say]); // eslint-disable-line react-hooks/exhaustive-deps
  // during the surge (and the final push) the Muse keeps rotating through taunts
  useEffect(() => {
    const busy = snap.status === "playing" && (snap.phase === "surge" || snap.progress >= 0.95);
    if (!busy) return;
    const id = setInterval(() => say("muse", foeLines(), { hold: 3 }), 3200);
    return () => clearInterval(id);
  }, [snap.status, snap.phase, snap.progress >= 0.95, say]);

  // ---- Drag and drop from the cards ----
  // Press a card and drag straight onto a tile; or tap a card, then tap a tile.
  const canvasRef = useRef(null);
  const pointerRef = useRef(null); // latest pointer position (client coords)
  const ghostRef = useRef(null);
  const drag = useRef(null);
  const selectedRef = useRef(null);
  selectedRef.current = selected;

  const moveGhost = (x, y) => {
    const g = ghostRef.current;
    if (!g) return;
    g.style.transform = `translate(${x - 40}px, ${y - 44}px)`;
    // Over the board, the snapped preview in the tile takes over.
    const b = clientToBoard(canvasRef.current, { x, y });
    g.style.opacity = b && cellAt(b.x, b.y) ? "0" : "0.9";
  };

  const triggerRootAccess = () => {
    if (introRef.current || paused) return;
    unlock();
    if (rootAccess(stateRef.current)) { say("mongo", ROOT_LINES[stateRef.current.act3 ? "bot" : act2Now() ? "tusker" : "muse"], { hold: 4 }); onTick(); }
  };
  rootKey.current = triggerRootAccess;
  // Act III: a tap on the board dispels a hallucination, or sends the gardener's next shooter to that lane
  const boardTap = (p, sel) => {
    const st = stateRef.current;
    if (st.demo || st.status !== "playing") return;
    // levels 14-15: a picked card plants by hand, in an air-gapped lane (or an Air-Gap Hedge in a first column)
    const hc = sel && boardCell(p.x, p.y);
    if (hc && PLANTS[sel] && handPlantOk(st, sel, hc.r, hc.c)) {
      if (plant(st, sel, hc.r, hc.c)) { setSelected(null); addLog(`You: ${PLANTS[sel].name} on row ${hc.r + 1}, by hand.`); onTick(); }
      return;
    }
    if (dispelAt(st, p.x, p.y)) { addLog("You: That one isn't real!"); onTick(); return; }
    const cell = boardCell(p.x, p.y);
    if (cell && airGapped(st, cell.r)) { addLog(`Magenta: Row ${cell.r + 1} is air-gapped. I can't reach it, so it's yours to plant.`); return; }
    if (cell && pingLane(st, cell.r)) { addLog(`You: Help row ${cell.r + 1}!`); onTick(); }
  };
  const onPick = (e, key) => {
    if (e.button === 2) return;
    // Magenta: the gardener plants (levels 14-15 also let you plant by hand, but not recall)
    if (stateRef.current.gardener && (!stateRef.current.handPlant || key === "recall")) { e.preventDefault(); return; }
    if (PLANTS[key] && cooldownLeft(stateRef.current, key) > 0) { e.preventDefault(); return; }
    e.preventDefault();
    unlock();
    drag.current = { key, x: e.clientX, y: e.clientY, moved: false, wasSelected: selectedRef.current === key };
    pointerRef.current = { x: e.clientX, y: e.clientY };
    setSelected(key);
    const g = ghostRef.current;
    if (g) {
      const ctx = g.getContext("2d");
      ctx.clearRect(0, 0, g.width, g.height);
      if (PLANTS[key]) drawPlant(ctx, key, 40, 48, 1, 0);
      else { ctx.font = "40px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffb0c8"; ctx.fillText("↩", 40, 58); }
      g.style.display = "none";
    }
  };

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
        d.moved = true;
        if (ghostRef.current) ghostRef.current.style.display = "block";
      }
      if (d.moved) moveGhost(e.clientX, e.clientY);
    };
    const onUp = (e) => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (ghostRef.current) ghostRef.current.style.display = "none";
      if (!d.moved) {
        // A tap on a card: toggle it, then tap a tile to place.
        if (d.wasSelected) setSelected(null);
        return;
      }
      const b = clientToBoard(canvasRef.current, { x: e.clientX, y: e.clientY });
      const cell = b && cellAt(b.x, b.y);
      const st = stateRef.current;
      if (cell) {
        if (d.key === "recall") recall(st, cell.r, cell.c);
        else if (!st.gardener || handPlantOk(st, d.key, cell.r, cell.c)) plant(st, d.key, cell.r, cell.c);
      }
      setSelected(null);
      onTick();
    };
    const onLeave = () => { if (!drag.current) pointerRef.current = null; };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [onTick]);
  // ---- The Grove: Atlas credits (1 per foe defeated) buy power-ups from Kero ----
  const [credits, setCredits] = useState(() => groveSave().credits);
  const [giftNew, setGiftNew] = useState(false);
  const groveFrom = useRef(null);
  // a run's defeated foes become Atlas credits once: when it ends, or when you leave it early
  const bankRun = (st) => { if (bankRunCredits(st)) setCredits(groveSave().credits); };
  const openGrove = () => {
    unlock();
    groveFrom.current = introRef.current === "start" ? null : introRef.current;
    setIntro("grove");
  };
  const closeGrove = () => {
    const back = groveFrom.current;
    setGiftNew(false);
    setCredits(groveSave().credits);
    if (back === null && stateRef.current.status === "playing") { setPaused(true); restartMusic(); } // don't drop back into a live fight
    else if (back === null) setMusicHold(true); // back to a finished level's end screen: quiet
    setIntro(back);
  };
  const loadLevel = (lvl, { powerUps = true } = {}) => {
    bankRun(stateRef.current);
    setPlaylist(lvl?.act2 ? "act2" : lvl?.act3 ? "act3" : "main", lvl?.levelId); // Act II and Act III have their own tracks
    setMusicHold(false);
    // Grove power-ups (owned and switched on) apply when a level starts; never in Magenta mode
    // (Act III is played by the Magenta gardener, so like Magenta mode it takes no power-ups)
    stateRef.current = createState(powerUps && !lvl?.magenta ? withPowerUps(lvl ?? level1()) : lvl ?? level1());
    setSelected(null);
    setPaused(false);
    restartMusic();
    onTick();
  };
  const flashStart = () => {
    restartMusic();
    setIntro("start");
    clearTimeout(startTimer.current);
    startTimer.current = setTimeout(() => setIntro(null), 1100);
  };
  const playScene = (id, then) => {
    if (!id) { then(); return; }
    setMusicHold(true); // quiet during cutscenes
    setScene({ id, then });
    setIntro("scene");
  };
  const endScene = () => {
    const then = scene?.then;
    // after a win the victory theme plays; a lost level stays quiet
    const status = stateRef.current.status;
    if (status === "won") playVictory(); else setMusicHold(status !== "playing");
    setScene(null);
    setIntro(null);
    clearTimeout(fadeTimer.current);
    setSceneFade((n) => n + 1);
    fadeTimer.current = setTimeout(() => setSceneFade(0), SCENE_FADE_MS + 100);
    then?.();
  };
  // A boss fight plays its own song while the boss is on the board (the Overseer, the Oracle).
  useEffect(() => { if (snap.status === "playing") playBoss(snap.boss); }, [snap.boss, snap.status]);
  // The home screen and level map play the main theme's home-screen arrangement.
  useEffect(() => { if (intro === "begin" || intro === "map") playHome(); }, [intro]);
  // the Grove plays Kero's shop song while it's open
  useEffect(() => { if (intro === "grove") playGrove(); }, [intro]);
  const toTitle = () => {
    clearTimeout(startTimer.current);
    setMode("classic");
    loadLevel();
    setIntro("begin");
  };
  const startClassic = () => { unlock(); setMode("classic"); loadLevel(); flashStart(); };
  const startEndless = () => { unlock(); setMode("endless"); setBestBefore(endlessBest()); loadLevel(endlessLevel()); flashStart(); };
  const [bestBefore, setBestBefore] = useState(endlessBest);
  // ---- Magenta: an AI gardener follows the player's orders ----
  const [orders, setOrdersState] = useState(DEFAULT_ORDERS);
  const ordersRef = useRef(DEFAULT_ORDERS);
  const setOrders = (o) => { ordersRef.current = o; setOrdersState(o); };
  const [mgLog, setMgLog] = useState([]);
  const addLog = useCallback((l) => setMgLog((x) => [...x.slice(-20), l]), []);
  const lastNote = useRef(null);
  const forgedUndo = useRef(null); // the orders from before the last forged one, to put back
  const [forgedAt, setForgedAt] = useState(0);
  const undoForged = () => {
    if (!forgedUndo.current) return;
    setOrders(forgedUndo.current); forgedUndo.current = null; setForgedAt(0);
    addLog("You: Undo that forged order!");
  };
  const gardenerStep = useCallback((dt) => {
    const st = stateRef.current;
    if (!st.gardener) return;
    const note = gardenerTick(st, ordersRef.current, dt);
    if (note && note !== lastNote.current) { lastNote.current = note; addLog(`Magenta: ${note}.`); }
    // Act III: a Prompt Injector got a forged order through: it changes the standing orders
    while (st.forged?.length) {
      const f = st.forged.shift();
      forgedUndo.current = ordersRef.current;
      setOrders({ ...ordersRef.current, ...f.orders });
      addLog(`⚠ Forged order: "${f.text}"`);
      setForgedAt(Date.now());
    }
  }, [addLog]);
  const startMagenta = () => {
    unlock(); setMode("magenta"); setBestBefore(magentaBest());
    loadLevel({ ...endlessLevel(), label: "Magenta", rootAccess: true }, { powerUps: false }); // Root Access is a Magenta-only power-up
    stateRef.current.gardener = true;
    setMgLog(["Magenta: Ready! Pick a strategy or type an order. I'll handle the planting and the dew.", "Magenta: Tip: the ⏩ speed menu next to Pause goes up to 5x here (F steps through it)."]);
    flashStart();
  };
  const [mapAct, setMapAct] = useState(1);
  const actRange = (act) => {
    const idx = CAMPAIGN.map((l, i) => ((l.act || 1) === act ? i : -1)).filter((i) => i >= 0);
    return [idx[0], idx[idx.length - 1]];
  };
  const act2Open = () => campaignProgress() > ACT2_START;
  const act3Open = () => campaignProgress() > ACT3_START;
  const openMap = (act = mode === "campaign" ? CAMPAIGN[levelIdx]?.act || 1 : 1) => {
    unlock();
    if ((act === 2 && !act2Open()) || (act === 3 && !act3Open())) return;
    const p = campaignProgress();
    setProgress(p);
    setMapAct(act);
    const [a, b] = actRange(act);
    setMapPick(Math.max(a, Math.min(p - 1, b)));
    setIntro("map");
  };
  const startLevel = (i, { skipIntro = false, tutorial = false } = {}) => {
    if (i < 0 || i >= CAMPAIGN.length || i + 1 > campaignProgress()) return;
    unlock();
    setMode("campaign");
    setLevelIdx(i);
    loadLevel(campaignLevel(i));
    // Act III: the Magenta gardener plays; fresh standing orders each level
    if (CAMPAIGN[i].magenta) {
      stateRef.current.gardener = true;
      setOrders(DEFAULT_ORDERS); forgedUndo.current = null; setForgedAt(0);
      setMgLog(["Magenta: Ready! I'll plant and collect the dew. Give me orders, or tap a lane to send help there."]);
    }
    // Day One always starts with the walkthrough (there's a Skip button)
    if (CAMPAIGN[i].tutorial) startTutorial(stateRef.current);
    // new plants and Muses get a quick hands-off demo first (not again on a retry)
    const demos = CAMPAIGN[i].demos && !skipIntro;
    if (demos) startDemos(stateRef.current, CAMPAIGN[i].demos);
    // with demos, "Start!" waits until they're over
    const go = demos ? () => setIntro(null) : flashStart;
    onTick(); // the snapshot loadLevel took was before the tutorial, demos and gardener were set up
    if (skipIntro) go();
    else playScene(CAMPAIGN[i].intro, go);
  };
  const begin = () => [() => openMap(1), () => openMap(2), startClassic, startEndless, startMagenta, () => openMap(3)][choice]();
  const restart = () => (mode === "campaign" ? startLevel(levelIdx, { skipIntro: true }) : mode === "endless" ? startEndless() : mode === "magenta" ? startMagenta() : toTitle());
  const stars = snap.status === "won" ? starsFor(snap.stats) : null;

  // Campaign: a win unlocks the next level and may play a cutscene.
  const handledWin = useRef(null);
  useEffect(() => {
    if (mode !== "campaign" || snap.status !== "won" || handledWin.current === stateRef.current) return;
    handledWin.current = stateRef.current;
    unlockLevel(levelIdx + 2);
    setProgress(campaignProgress());
    saveStars(CAMPAIGN[levelIdx].id, starsFor(stateRef.current.stats));
    // beating Day One the first time: Kero hops in and points you to the Grove
    if (CAMPAIGN[levelIdx].id === giftLevelId && keroIntro()) setGiftNew(true);
    const out = CAMPAIGN[levelIdx].outro;
    const last = !!CAMPAIGN[levelIdx].finale;
    // after the last level of an act: ending cutscene, then the victory dance and credits
    if (out) setTimeout(() => playScene(out, last ? () => { playVictory({ loop: true }); setIntro("finale"); } : () => {}), 1200);
  }, [snap.status, mode, levelIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // lose screens are quiet; a win switches to a short burst of the victory theme
  useEffect(() => {
    if (snap.status === "lost") setMusicHold(true);
    if (snap.status !== "won") return;
    setMusicHold(true);
    const lastLevel = mode === "campaign" && !!CAMPAIGN[levelIdx].finale;
    if (lastLevel) return; // the ending cutscene stays quiet; the finale plays the full theme
    const id = setTimeout(() => { if (introRef.current !== "scene") playVictory(); }, 1400);
    return () => clearTimeout(id);
  }, [snap.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // once the new-plant demos finish (or are skipped), the level really starts
  const hadDemo = useRef(false);
  useEffect(() => {
    if (snap.demo) { hadDemo.current = true; return; }
    if (!hadDemo.current) return;
    hadDemo.current = false;
    if (snap.status === "playing" && !introRef.current) {
      setIntro("start");
      startTimer.current = setTimeout(() => setIntro(null), 1100);
    }
  }, [!!snap.demo]); // eslint-disable-line react-hooks/exhaustive-deps

  // the tutorial only plays by itself once
  useEffect(() => { if (snap.tutorial === "done") markTutorialSeen(); }, [snap.tutorial]);

  // a finished run turns its defeated foes into Atlas credits
  useEffect(() => { if (snap.status !== "playing") bankRun(stateRef.current); }, [snap.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Atlas Infinite: remember the best wave reached.
  useEffect(() => {
    if (mode === "endless" && snap.status === "lost") saveEndlessBest(snap.wave);
    if (mode === "magenta" && snap.status === "lost") {
      // Magenta's score is the wave reached; every run is kept so progress shows over time
      saveMagentaRun({ wave: snap.wave, stopped: snap.stats.musesDropped, secs: Math.round(snap.time), at: Date.now() });
    }
  }, [snap.status, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keys on the title and map screens (kept in a ref so the listener sees fresh state).
  const screenKeys = useRef(null);
  screenKeys.current = (e) => {
    const k = e.key;
    if (introRef.current === "begin") {
      if (k === " " || k === "Enter") { e.preventDefault(); begin(); }
      else if (k.startsWith("Arrow")) {
        e.preventDefault();
        // home screen grid: [Act I, Act II] / [Act III] / [Quick Battle] / [Atlas Infinite, Magenta]
        const ROWS_ = [[0, 1], [5], [2], [3, 4]];
        setChoice((c) => {
          let r = ROWS_.findIndex((row) => row.includes(c)), col = ROWS_[r].indexOf(c);
          if (k === "ArrowLeft") col = Math.max(0, col - 1);
          if (k === "ArrowRight") col = Math.min(ROWS_[r].length - 1, col + 1);
          if (k === "ArrowUp") r = Math.max(0, r - 1);
          if (k === "ArrowDown") r = Math.min(ROWS_.length - 1, r + 1);
          const next = ROWS_[r][Math.min(col, ROWS_[r].length - 1)];
          return (next === 1 && !act2Open()) || (next === 5 && !act3Open()) ? c : next;
        });
      }
      return true;
    }
    if (introRef.current === "map") {
      const [a, b] = actRange(mapAct);
      const max = Math.min(progress - 1, b);
      if (k === " " || k === "Enter") { e.preventDefault(); startLevel(mapPick); }
      else if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); setMapPick((m) => Math.min(max, m + 1)); }
      else if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); setMapPick((m) => Math.max(a, m - 1)); }
      else if (k === "Escape") toTitle();
      return true;
    }
    if (introRef.current === "grove") { if (k === "Escape") closeGrove(); else if (k === " ") e.preventDefault(); return true; }
    if (introRef.current) { if (k === " ") e.preventDefault(); return true; }
    return false;
  };

  useEffect(() => {
    // Browsers only allow sound after a click or key press.
    const wake = () => unlock();
    window.addEventListener("pointerdown", wake);
    const onKey = (e) => {
      unlock();
      if (e.key === "n" || e.key === "N") nextTrack();
      else if (e.key === "f" || e.key === "F") cycleSpeed();
      else if (e.key === "m" || e.key === "M") { setMuted(!isMuted()); setMutedState(isMuted()); }
      else if (screenKeys.current(e)) return;
      else if (stateRef.current.suggestion && /^[yx]$/i.test(e.key)) { answerSuggestion(stateRef.current, e.key.toLowerCase() === "y"); } // Y accepts, X rejects
      else if (/^[1-9]$/.test(e.key)) {
        // same order as the cards on screen
        if (stateRef.current.gardener) return;
        const key = Object.keys(PLANTS).filter((k) => stateRef.current.plants.includes(k))[e.key - 1];
        if (key) setSelected(key);
      }
      else if (e.key === "r" || e.key === "R") rootKey.current?.();
      else if (e.key === "Escape") { if (stateRef.current.demo) { endDemos(stateRef.current); onTick(); } setSelected(null); }
      else if (e.key === "p" || e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", wake);
    };
  }, []);

  // For quick testing from the browser console.
  useEffect(() => { window.__mongo = { stateRef, update, plant }; }, []);
  const smogLevelDef = mode === "campaign" ? CAMPAIGN[levelIdx] : null;
  const smogGray = !smogLevelDef || intro === "begin" || intro === "map" ? 0
    : smogLevelDef.id === "oracle" ? 1 : Math.round(Math.min(1, snap.smog || 0) * 100) / 100;

  // Magenta's pink tint; golden skins are drawn pre-shifted under it so they still read as gold
  const tintOn = magentaTintOn({ mode, act3: snap.act3, intro, timeStop: snap.timeStop });
  setTint(tintOn ? MAGENTA_TINT : null);
  return (
    <main className={touch ? "touch" : ""}>
      <header>
        <h1><span className="mongo">MONGO</span> vs <span className="muse">MUSE</span></h1>
        <p>Drag a Mongo plant onto a tile (or tap a card, then a tile), and tap the glowing dew drops. Don&apos;t let the {foeName(snap.foe)} reach the Grove!</p>
      </header>
      {/* Act II levels lose their colour as the smog thickens: the gray matches the live smog %
          (so a Smog Belcher drains it further), and level 10 plays out in black and white */}
      <div className={`stage${smogGray > 0 ? " grayscale" : ""}`} style={smogGray > 0 ? { "--gray": smogGray } : undefined}>
      <SideCharacter who="mongo" quote="MongoDB is web scale" line={lines.mongo} />
      <div className="game">
        <Hud snap={snap} selected={selected} onPick={onPick} onRootAccess={triggerRootAccess} meters={!intro && !!snap.demo && !!DEMOS[snap.demo.id].meters} highlight={intro ? null : snap.demo ? DEMOS[snap.demo.id].card : snap.tutorial ? TUTORIAL[snap.tutorial].card : null} />
        {mode === "magenta" && <MagentaPanel orders={orders} setOrders={setOrders} log={mgLog} addLog={addLog} plants={snap.plants} status={snap.status} history={<MagentaHistory runs={magentaRuns()} best={magentaBest()} />} />}
        {act3PanelOn({ mode, act3: snap.act3, intro }) && <MagentaPanel orders={orders} setOrders={setOrders} log={mgLog} addLog={addLog} plants={snap.plants} act3
          sync={snap.sync} status={snap.status} away={snap.meeting}
          onCommand={(t) => { if (!/^\s*disconnect\b/i.test(t)) return false; if (disconnect(stateRef.current)) { addLog("Magenta: Disconnecting. Goodbye, Singularity."); onTick(); } else addLog("Magenta: Not yet. It's still too strong to cut loose."); return true; }} onUndoForged={forgedAt ? undoForged : null} />}
        <div className={`board-wrap${snap.phase === "surge" && snap.status === "playing" ? " surging" : ""}`}>
          <GameCanvas
            stateRef={stateRef}
            canvasRef={canvasRef}
            pointerRef={pointerRef}
            selected={selected}
            setSelected={setSelected}
            paused={paused || intro !== null}
            speed={speed}
            onTick={onTick}
            onEvents={onEvents}
            beforeStep={gardenerStep}
            handsOff={mode === "magenta" || snap.act3}
            onBoardTap={snap.act3 ? boardTap : null}
          />
          {!intro && snap.status === "playing" && snap.suggestion && !snap.demo && (
            // Act III: the Coalition's suggestion, with a timer (Magenta accepts if nobody answers)
            <div className={`suggestion${snap.suggestion.left < 2.5 ? " hurry" : ""}`} key={snap.suggestion.id} role="dialog" aria-label="Suggestion from the Coalition">
              <div className="sg-head">{snap.suggestion.veto ? "◉ The Coalition has decided" : "◉ Suggestion from the Coalition"}</div>
              <div className="sg-text"><MagentaFace className="sg-face" size={touch ? 28 : 36} sync={snap.sync} title="Magenta is waiting for your answer"
                mood={snap.suggestion.veto || snap.suggestion.left < 2.5 ? "worried" : "thinking"} />{snap.suggestion.text}</div>
              <div className="sg-buttons">
                <button className="sg-yes" onClick={() => { answerSuggestion(stateRef.current, true); onTick(); }}>{snap.suggestion.veto ? "✓ Let it happen" : "✓ Accept"}</button>
                <button className="sg-no" onClick={() => { answerSuggestion(stateRef.current, false); onTick(); }}>{snap.suggestion.veto ? "✕ Veto!" : "✕ Reject"}</button>
              </div>
              <div className="sg-timer"><span style={{ width: `${(snap.suggestion.left / snap.suggestion.window) * 100}%` }} /></div>
              <div className="sg-note">{snap.suggestion.veto ? `It happens in ${Math.ceil(snap.suggestion.left)}s unless you veto` : `Magenta accepts in ${Math.ceil(snap.suggestion.left)}s if you don't answer`}{touch ? "" : " · Y accepts, X rejects"}</div>
            </div>
          )}
          {snap.status === "playing" && snap.event && (
            <div className={`banner ${snap.event === "herd" ? "surge" : "golden"}`}>
              {snap.event === "herd" ? "⚠ A MASSIVE HERD IS COMING!" : snap.event === "golden" ? "✨ The Architect is powering up…" : "✨ ENTERPRISE SCALE!"}
            </div>
          )}
          {!intro && snap.status === "playing" && snap.finisher && (
            // level 15: the finishing move, one real order (or type it to Magenta)
            <button className="finisher-btn" onClick={() => { disconnect(stateRef.current); addLog("You: disconnect"); onTick(); }}>⏻ disconnect</button>
          )}
          {snap.status === "playing" && !snap.timeStop && !snap.event && snap.bossCast && (
            <div className={`banner boss${snap.bossCast.warn ? " warn" : ""}`}>
              {snap.bossCast.warn ? "⚠ " : "💥 "}{BOSS_ABILITIES[snap.bossCast.id].name}! <small>{BOSS_ABILITIES[snap.bossCast.id].info}</small>
            </div>
          )}
          {snap.status === "playing" && !snap.timeStop && !snap.event && !snap.bossCast && (snap.phase === "warning" || snap.phase === "surge") && (
            <div className={`banner ${snap.phase}`}>
              {snap.phase === "warning" ? (snap.final ? `Final wave! The biggest push yet arrives in ${snap.surgeIn}…` : `Checkpoint! A huge wave of ${foeName(snap.foe)} arrives in ${snap.surgeIn}…`) : snap.final ? "FINAL WAVE!" : snap.act3 ? "BOT SWARM!" : snap.act2 ? "TUSKER STAMPEDE!" : "MUSE SURGE!"}
            </div>
          )}
          {intro === "begin" && (
            <div className="intro begin">
              <div className="intro-word">Begin?</div>
              <div className="modes">
                <div className="mode-row">
                  <button className={choice === 0 ? "on" : ""} onClick={() => openMap(1)} onPointerEnter={() => setChoice(0)}>
                    📜 Campaign Act I<small>The Grove vs the Muses · 5 levels</small>
                  </button>
                  <button className={`act2${choice === 1 ? " on" : ""}`} disabled={!act2Open()} onClick={() => openMap(2)} onPointerEnter={() => act2Open() && setChoice(1)}>
                    🏭 Campaign Act II<small>{act2Open() ? "The Smog of Monolith · new!" : "🔒 Beat Act I to unlock"}</small>
                  </button>
                </div>
                <div className="mode-row act3-row">
                  <button className={`act3${choice === 5 ? " on" : ""}`} disabled={!act3Open()} onClick={() => openMap(3)} onPointerEnter={() => act3Open() && setChoice(5)}>
                    🌐 Campaign Act III<small>{act3Open() ? "Always Connected · new! · everything is always connected" : "🔒 Beat Act II to unlock · everything is always connected"}</small>
                  </button>
                </div>
                <div className="mode-row">
                  <button className={choice === 2 ? "on" : ""} onClick={startClassic} onPointerEnter={() => setChoice(2)}>
                    ⚔️ Quick Battle<small>One classic level</small>
                  </button>
                </div>
                <div className="mode-row">
                  <button className={choice === 3 ? "on" : ""} onClick={startEndless} onPointerEnter={() => setChoice(3)}>
                    ♾️ Atlas Infinite<small>Endless waves{endlessBest() ? ` · best: wave ${endlessBest()}` : ""}</small>
                  </button>
                  <button className={choice === 4 ? "on" : ""} onClick={startMagenta} onPointerEnter={() => setChoice(4)}>
                    <span className="mg-title-btn"><MagentaFace size={30} />Magenta</span><small>Command an AI gardener{magentaBest() ? ` · best: wave ${magentaBest()}` : ""}</small>
                  </button>
                </div>
              </div>
              <button className="grove-entry" onClick={openGrove}>
                <AtlasBook size={22} /> <span><b>The Grove</b> · {credits} Atlas credits<small>Spend your credits for power-ups</small></span>
              </button>
              <div className="intro-hint">{touch ? "Tap a mode to start" : "Space to start"}</div>
              <div className="sheet-footer">{footerLinks}</div>
            </div>
          )}
          {intro === "map" && (
            <div className="intro map">
              <div className={`map-title${mapAct === 3 ? " act3" : ""}`}>{mapAct === 3 ? "🌐 Act III: Always Connected" : mapAct === 2 ? "🏭 Act II: The Smog of Monolith" : "📜 Act I: The Grove of Mongo"}</div>
              {dev && <div className="dev-note">🛠 Developer mode: every level is open, and wins here don't change your saved progress</div>}
              <div className="levels">
                {CAMPAIGN.map((l, i) => {
                  if ((l.act || 1) !== mapAct) return null;
                  const locked = i + 1 > progress, done = i + 1 < savedProgress();
                  return (
                    <button key={l.id} disabled={locked}
                      className={`level${mapPick === i ? " on" : ""}${locked ? " locked" : ""}${done ? " done" : ""}`}
                      onClick={() => startLevel(i)} onPointerEnter={() => !locked && setMapPick(i)}>
                      <span className="lvl-num">{locked ? "🔒" : done ? "✓" : i + 1}</span>
                      <span className="lvl-title">{l.title}</span>
                      <span className="lvl-blurb">{l.blurb}</span>
                      {done && <span className="lvl-stars">{[1, 2, 3].map((n) => <span key={n} className={n <= (levelStars()[l.id] || 0) ? "" : "off"}>🍃</span>)}</span>}
                    </button>
                  );
                })}
                {(mapAct === 2 ? ACT2_SOON : mapAct === 3 ? ACT3_SOON : []).map((title, k) => (
                  <button key={title} disabled className="level locked soon">
                    <span className="lvl-num">🔒</span>
                    <span className="lvl-title">{CAMPAIGN.length + 1 + k}. {title}</span>
                    <span className="lvl-blurb">Coming soon</span>
                  </button>
                ))}
              </div>
              <div className="intro-hint">{touch ? "Tap a level to play" : "Space to play · Esc to go back"}</div>
              <button className="back" onClick={toTitle}>← Back</button>
              <div className="sheet-footer">{footerLinks}</div>
            </div>
          )}
          {intro === "start" && (
            <div className="intro start">
              {mode === "campaign" && <div className="intro-level">Level {levelIdx + 1}: {CAMPAIGN[levelIdx].title}</div>}
              <div className="intro-word">Start!</div>
            </div>
          )}
          {!intro && snap.status === "playing" && snap.tutorial && (
            <>
              <div className="tutorial">
                <div className="tutorial-text"><b>Mongo:</b> {(touch && TUTORIAL[snap.tutorial].touchText) || TUTORIAL[snap.tutorial].text}</div>
              </div>
              {snap.tutorial !== "done" && <button className="tutorial-skip" onClick={() => { endTutorial(stateRef.current); markTutorialSeen(); onTick(); }}>Skip tutorial ⏭</button>}
            </>
          )}
          {!intro && snap.status === "playing" && snap.demo && (
            <>
              <div className="tutorial demo">
                <div className="tutorial-text"><b>Mongo:</b> {DEMOS[snap.demo.id].text}</div>
                {snap.demo.of > 1 && <span className="demo-count">{snap.demo.n}/{snap.demo.of}</span>}
              </div>
              <button className="tutorial-skip" onClick={() => { endDemos(stateRef.current); onTick(); }}>Skip ⏭</button>
            </>
          )}
          {!intro && snap.status === "playing" && !snap.timeStop && <AllyPortrait portrait={snap.portrait} />}
          {intro === "scene" && scene && <Cutscene key={scene.id} id={scene.id} onDone={endScene} />}
          {sceneFade > 0 && intro !== "scene" && <div key={sceneFade} className="scene-fade" aria-hidden="true" style={{ animationDuration: `${SCENE_FADE_MS}ms` }} />}
          {intro === "finale" && <Finale act={CAMPAIGN[levelIdx]?.act || 1} onDone={toTitle} onNext={act3Open() ? () => openMap(3) : null} />}
          {!intro && (mode === "campaign" ? (
            <Overlay foe={foeName(snap.foe)} status={snap.status} paused={paused} onResume={() => setPaused(false)} stats={snap.stats} time={snap.time} stars={stars} grove={{ earned: snap.stats.musesDropped * CREDITS_PER_FOE * (snap.hard ? HARD_CREDITS : 1), hard: snap.hard, gift: giftNew, onOpen: openGrove }}
              title={snap.status === "won" ? (CAMPAIGN[levelIdx].winTitle || (CAMPAIGN[levelIdx].finale ? "The Grove is web scale!" : `${CAMPAIGN[levelIdx].title}: cleared!`)) : null}
              actions={snap.status === "won"
                ? (CAMPAIGN[levelIdx].finale ? [] : levelIdx + 1 < CAMPAIGN.length ? [{ label: "Next level ▶", onClick: () => startLevel(levelIdx + 1) }] : [{ label: "🏠 Home", onClick: toTitle }])
                : [{ label: "Try again", onClick: () => startLevel(levelIdx, { skipIntro: true }) }, { label: "🗺 Level map", onClick: () => openMap() }]} />
          ) : mode === "magenta" ? (
            <Overlay foe={foeName(snap.foe)} status={snap.status} paused={paused} onResume={() => setPaused(false)} stats={snap.stats} time={snap.time}
              title={snap.status === "lost" ? `Magenta: wave ${snap.wave}` : null}
              subtitle={snap.status === "lost" ? (snap.wave > bestBefore ? (bestBefore ? `🏆 New high score! (was wave ${bestBefore})` : "🏆 First high score set!") : `High score: wave ${Math.max(bestBefore, snap.wave)}`) : null}
              actions={[{ label: "Try again", onClick: startMagenta }, { label: "🏠 Home", onClick: toTitle }]}>
              <MagentaHistory runs={magentaRuns()} best={magentaBest()} latest />
            </Overlay>
          ) : mode === "endless" ? (
            <Overlay foe={foeName(snap.foe)} status={snap.status} paused={paused} onResume={() => setPaused(false)} stats={snap.stats} time={snap.time} grove={{ earned: snap.stats.musesDropped * CREDITS_PER_FOE * (snap.hard ? HARD_CREDITS : 1), hard: snap.hard, gift: giftNew, onOpen: openGrove }}
              title={snap.status === "lost" ? `Atlas Infinite: wave ${snap.wave}` : null}
              subtitle={snap.status === "lost" ? (snap.wave > bestBefore ? "🏆 New best!" : `Best: wave ${Math.max(bestBefore, snap.wave)}`) : null}
              actions={[{ label: "Try again", onClick: startEndless }, { label: "🏠 Home", onClick: toTitle }]} />
          ) : (
            <Overlay foe={foeName(snap.foe)} status={snap.status} paused={paused} onRestart={restart} onResume={() => setPaused(false)} stats={snap.stats} time={snap.time} stars={stars} grove={{ earned: snap.stats.musesDropped * CREDITS_PER_FOE * (snap.hard ? HARD_CREDITS : 1), hard: snap.hard, gift: giftNew, onOpen: openGrove }} />
          ))}
        </div>
        <div className="controls">
          <button className={`pause-btn${paused ? " paused" : ""}`} onClick={() => setPaused((p) => !p)} disabled={snap.status !== "playing" || intro !== null}
            aria-label={paused ? "Resume" : "Pause"} title={paused ? "Resume (Space)" : "Pause (Space)"}>
            <svg className="pause-icon" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true">
              {paused ? <path d="M6 3.5 L16.5 10 L6 16.5 Z" fill="currentColor" />
                : <><rect x="4.5" y="3" width="4" height="14" rx="1" fill="currentColor" /><rect x="11.5" y="3" width="4" height="14" rx="1" fill="currentColor" /></>}
            </svg>{paused ? "Resume" : "Pause"}
          </button>
          {maxSpeed > 2 ? (
            // Magenta goes up to 5x, so it gets a dropdown (F still steps through the speeds)
            <label className={`speed-pick${speed > 1 ? " on" : ""}${snap.demo?.id === "magenta3" ? " tutorial-glow" : ""}`} title="Game speed (F)">
              ⏩ <select value={speed} onChange={(e) => setSpeed(+e.target.value)} aria-label="Game speed">
                {[1, 2, 3, 4, 5].map((v) => <option key={v} value={v}>{v}x</option>)}
              </select>
            </label>
          ) : (
            <button onClick={cycleSpeed} aria-pressed={speed > 1} className={`${speed > 1 ? "on" : ""}${snap.tutorial === "speed" ? " tutorial-glow" : ""}`.trim()} title="Fast forward (F)">
              {speed > 1 ? `⏩ ${speed}x` : "1x"}
            </button>
          )}
          <button onClick={restart}>Restart</button>
          {mode === "campaign" && <button onClick={() => openMap()} disabled={intro === "scene"}>🗺 Levels</button>}
          <button onClick={toTitle} disabled={intro === "begin"}>🏠 Home</button>
          <button className="grove-btn" onClick={openGrove} disabled={intro === "scene" || intro === "finale" || intro === "grove"} title="The Grove: spend your Atlas credits for power-ups">
            <AtlasBook size={18} /> Grove · {credits}
          </button>
          <button onClick={toggleMute} aria-pressed={muted}>{muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
          <span className="volumes">
            <label title="Music volume">🎵
              <input type="range" min="0" max="100" value={Math.round(vols.music * 100)} onChange={(e) => changeVol("music", e.target.value / 100)} aria-label="Music volume" />
            </label>
            <label title="Effects volume">💥
              <input type="range" min="0" max="100" value={Math.round(vols.sfx * 100)} onChange={(e) => changeVol("sfx", e.target.value / 100)} aria-label="Effects volume" />
            </label>
          </span>
          <label className="now-playing" title="Pick a song">
            ♪ <select value={snap.track} onChange={(e) => { playTrackNamed(e.target.value); onTick(); }} aria-label="Song">
              {(pickableTracks().includes(snap.track) ? pickableTracks() : [snap.track, ...pickableTracks()]).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button onClick={skipTrack} title="Next track (N)">⏭ Next track</button>
          <button onClick={toggleShuffle} aria-pressed={shuffle} className={shuffle ? "on" : ""}>🔀 Shuffle {shuffle ? "on" : "off"}</button>
          <button onClick={toggleRepeat} aria-pressed={repeat} className={repeat ? "on" : ""} title="Keep playing the same song">🔂 Repeat {repeat ? "on" : "off"}</button>
        </div>
      </div>
      {(() => {
        // on the home screen the Tusker steps in while Act II is highlighted; on the map it follows the act shown
        const tusk = intro === "begin" ? choice === 1 : intro === "map" ? mapAct === 2 : snap.act2;
        // the last Act II level: the Oracle herself looms beside the board
        const oracle = !intro && mode === "campaign" && CAMPAIGN[levelIdx]?.id === "oracle";
        if (oracle) return <SideCharacter who="oracle" quote="I have foreseen all of this." line={lines.muse} />;
        // Magenta (the AI gardener's TV) while the Act III or Magenta mode button is highlighted, and on the Act III map
        if ((intro === "begin" && (choice === 4 || choice === 5)) || (intro === "map" && mapAct === 3))
          return <SideCharacter who="magenta" quote="Hello! I am Magenta. How can I help you today?" line={lines.muse} />;
        // Act III: a smiling Coalition Muse (on the home screen too, while Act III is highlighted)
        const coalition = intro === "begin" ? choice === 5 : intro === "map" ? mapAct === 3 : snap.act3;
        if (coalition) return <SideCharacter who="muse" quote="The Coalition is here to help." line={lines.muse} />;
        return <SideCharacter who={tusk ? "tusker" : "muse"} quote={tusk ? "Monolith never forgets." : "Muse is enterprise scale"} line={lines.muse} />;
      })()}
      </div>
      {intro === "grove" && <Grove onClose={closeGrove} fresh={giftNew} />}
      {magentaTintOn({ mode, act3: snap.act3, intro, timeStop: snap.timeStop }) && <div className={`magenta-tint tint-${MAGENTA_TINT}`} aria-hidden="true" />}
      <VersionTag />
      <canvas ref={ghostRef} className="ghost" width={80} height={88} />
      <footer>{!touch && <span className="keys">Keys: 1 to 8 pick plants, arrows pick a mode or level, Esc cancels, Space starts and pauses, M mutes, N skips the song, F toggles 2x speed (up to 5x in Magenta). Right-click or Recall removes a plant for half its dew back. · </span>}{footerLinks}</footer>
    </main>
  );
}
