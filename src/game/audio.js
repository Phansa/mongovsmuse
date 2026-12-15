// Original music and sound effects, synthesized with the Web Audio API.
// The soundtrack is an original hyperactive, glitchy breakcore-style loop:
// chopped breakbeats, pumping supersaw chords, stuttering pitched-up chops
// and abrupt switch-ups. No samples, no vocals.
// Browsers only allow audio after a user gesture, so call unlock() from one.

let ac = null;
let master, musicBus, trackBus, padBus, sfxBus;
// Per-part mixer channels for the current song (rebuilt with each track bus).
export const PARTS = ["kick", "snare", "hats", "bass", "chords", "lead", "vocals", "fx"];
let P = {};
let muted = localStorage.getItem("mvm-muted") === "1";
// Volume sliders (0-1), remembered between visits. The Song Studio ignores them.
const savedVol = (k) => { const v = parseFloat(localStorage.getItem(k)); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; };
let musicVol = savedVol("mvm-music-vol");
let sfxVol = savedVol("mvm-sfx-vol");
function applyVolumes() {
  if (!ac) return;
  musicBus.gain.setTargetAtTime(0.26 * (editorTrack ? 1 : musicVol), ac.currentTime, 0.03);
  sfxBus.gain.setTargetAtTime(0.55 * sfxVol, ac.currentTime, 0.03);
}
export function getVolumes() { return { music: musicVol, sfx: sfxVol }; }
export function setMusicVolume(v) { musicVol = v; localStorage.setItem("mvm-music-vol", String(v)); applyVolumes(); }
export function setSfxVolume(v) { sfxVol = v; localStorage.setItem("mvm-sfx-vol", String(v)); applyVolumes(); }
let musicOn = false;
let timer = null;
let step = 0;
let nextTime = 0;
let intensity = 0; // 0 calm, 1 Muses on the board

let surge = false; // overdrive mode during the checkpoint surge
let tempoScale = 1; // 2 when the game runs at 2x
// the surge adds layers (kicks, snare, siren) but never changes the tempo, so every song stays in time
let liveBpm = null; // a song that speeds up as it plays (smogcore) sets this per step
const stepLen = () => 60 / (liveBpm ?? curTrack().bpm) / 4 / tempoScale;
export function setTempoScale(v) { tempoScale = v; }
const BAR = 16;

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

import { loadTracks } from "./tracks.js";
import { MOTIFS, motifPitch } from "./motifs.js";
import { MAX_BARS } from "./songLength.js";

const TRACKS = loadTracks();
// The in-game playlist leaves out editor-only tracks.
const MAIN_LIST = TRACKS.filter((t) => !t.editorOnly && !t.victory && !t.act2 && !t.act3 && !t.boss && !t.grove);
const ACT2_LIST = TRACKS.filter((t) => t.act2 && !t.boss);
const ACT3_LIST = TRACKS.filter((t) => t.act3 && !t.boss && !t.editorOnly);
let PLAYLIST = MAIN_LIST;
// Act II levels play only the steampunk tracks, Act III levels only the cyberpunk ones (starting
// on that level's own song, track.level); everything else plays the main list.
export function setPlaylist(kind, levelId = null) {
  const next = kind === "act2" && ACT2_LIST.length ? ACT2_LIST : kind === "act3" && ACT3_LIST.length ? ACT3_LIST : MAIN_LIST;
  const own = levelId ? next.findIndex((t) => t.level === levelId) : -1;
  if (next === PLAYLIST && own < 0) return;
  PLAYLIST = next;
  current = own >= 0 ? own : randomStart();
  step = 0;
}
// A random song to start on: never the second part of a two-part song.
function randomStart(except = -1) {
  const ok = PLAYLIST.map((t, i) => i).filter((i) => !PLAYLIST[i].partTwo && i !== except);
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : 0;
}
const VICTORY = TRACKS.find((t) => t.victory);
const HOME = TRACKS.find((t) => t.home);
const GROVE = TRACKS.find((t) => t.grove); // the Grove's shop song, while the shop is open
let special = null; // the victory theme, when it has taken over from the playlist
let specialBars = 0; // stop after this many bars (0 = loop forever)
const curTrack = () => editorTrack || special || PLAYLIST[current];
let editorTrack = null; // when set, the song editor is playing this track on loop
let editorLoop = null; // [fromStep, toStep) when the editor loops one section
const BARS_PER_TRACK = 64; // each song plays 4 times through its 16 bars before the playlist moves on
// Songs are 16 bars unless track.bars says otherwise: any length, in whole sections of 4 bars
// (see MAX_BARS). The song loops after its last bar. A longer song plays fewer times through in
// the game, so every song runs about 64 bars before the next one.
export const songBars = (T) => { const n = Math.round(T?.bars || 16); return Math.max(4, Math.min(MAX_BARS, n - (n % 4))); };
const songPasses = (T) => Math.max(1, Math.round(BARS_PER_TRACK / songBars(T)));
const runBars = (T) => songBars(T) * songPasses(T);
// The chord in a bar: track.prog (one chord per bar) if it has one, else the 4-chord loop.
function chordAt(T, barNo) {
  const lb = barNo % songBars(T), pg = T.prog?.[lb];
  return pg ? [pg[0], pg[1]] : [T.roots[lb % 4], T.shapes[lb % 4]];
}
let current = 0; // set to a random song below, once the helpers exist
// Shuffle is on unless the player turned it off.
let shuffle = localStorage.getItem("mvm-shuffle") !== "0";

// ---- Song editor hooks ----
export function editorPlay(track) {
  unlock();
  if (!ac) return;
  // The studio always plays out loud, even if the game was muted.
  master.gain.cancelScheduledValues(ac.currentTime);
  master.gain.setTargetAtTime(0.8, ac.currentTime, 0.02);
  if (!musicOn) startMusic();
  editorTrack = track;
  applyVolumes();
  step = 0;
  if (ac) { fadeOutTrack(); nextTime = ac.currentTime + 0.05; }
}
// Loop a range of bars [first, last] (0-15, inclusive), or the whole song with null.
export function editorSetLoop(range) {
  editorLoop = range === null ? null : [range[0] * BAR, (range[1] + 1) * BAR];
}

// Audition a single sound from the editor when a note is clicked.
export function audition(kind, value, root = 45) {
  ensureAudio();
  if (!ac) return;
  master.gain.cancelScheduledValues(ac.currentTime);
  master.gain.setTargetAtTime(0.8, ac.currentTime, 0.01);
  if (!trackBus) newTrackBus();
  const t = ac.currentTime + 0.01;
  if (kind === "k") kick(t);
  else if (kind === "s") snare(t);
  else if (kind === "g") snare(t, 0.25, 1.4);
  else if (kind === "bass") reese(midi(root - 12 + value), t, 0.3);
  else if (kind === "vox") vox(midi(root + 12 + value.semis), t, 0.3, value.v, 0.14);
  else if (kind === "hook") tone(P.lead, midi(root + 24 + value), t, 0.25, { type: "square", vol: 0.1 });
  if (!musicOn && muted) master.gain.setTargetAtTime(0, ac.currentTime + 0.5, 0.1);
}

export function editorUpdate(track) { if (editorTrack) { editorTrack = track; applyMix(track); } }
export function editorStop() {
  editorTrack = null;
  applyVolumes();
  stopMusic();
  if (ac && muted) master.gain.setTargetAtTime(0, ac.currentTime, 0.05);
}
// Render a whole song (bar 1 to 16, once, ignoring any loop) into an audio buffer, silently
// and faster than real time: the same engine schedules every note into an OfflineAudioContext.
let rendering = false;
// { passes: n, from: p } renders n passes starting at pass p as the game plays them,
// voices and variations included. Long renders are faster done one pass at a time.
// { bars: [a, b] } renders only bars a to b-1 as the editor plays them (long songs render in pieces).
export async function renderSong(track, { passes = 1, from = 0, bars = null } = {}) {
  const game = !bars && (passes > 1 || from > 0);
  const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Off) return null;
  const keep = { ac, master, musicBus, trackBus, padBus, sfxBus, P, decayFilter, editorTrack, editorLoop, liveBpm, s0Mix, surge, special, tempoScale, noiseBuf };
  let ctx;
  try {
    editorTrack = game ? null : track; editorLoop = null; surge = false; special = game ? track : null; tempoScale = 1;
    const steps = bars ? (bars[1] - bars[0]) * BAR : songBars(track) * BAR * passes;
    // how long one pass lasts (a song may change tempo as it goes)
    let len = 0;
    const first = bars ? bars[0] * BAR : from * songBars(track) * BAR;
    for (let i = first; i < first + steps; i++) {
      const sk = smogcoreAt(track, i);
      const bpm = sk >= 0 && track.smogcore.bpm ? track.smogcore.bpm[0] + (track.smogcore.bpm[1] - track.smogcore.bpm[0]) * sk : track.bpm;
      len += 60 / bpm / 4;
    }
    const rate = 44100, tail = 3;
    ctx = new Off(2, Math.ceil((len + tail + 0.1) * rate), rate);
    ac = ctx; rendering = true; noiseBuf = null;
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
    const drive = ac.createWaveShaper(); drive.curve = crushCurve(2.2);
    musicBus = ac.createGain(); musicBus.gain.value = 0.26;
    musicBus.connect(drive); drive.connect(master);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    s0Mix = null; newTrackBus();
    let t = 0.1;
    for (let i = first; i < first + steps; i++) { scheduleStep(i, t); t += stepLen(); }
  } finally {
    // put the live engine back before the (async) render runs
    ({ ac, master, musicBus, trackBus, padBus, sfxBus, P, decayFilter, editorTrack, editorLoop, liveBpm, s0Mix, surge, special, tempoScale, noiseBuf } = keep);
    rendering = false;
  }
  return ctx.startRendering();
}

// Record what the studio plays (the whole mix, stereo PCM) so it can be saved as a file.
let capture = null;
export function captureStart() {
  if (!ac) return false;
  const proc = ac.createScriptProcessor(4096, 2, 2);
  const sink = ac.createGain(); sink.gain.value = 0; // the processor must reach the output to run; this keeps it silent
  const L = [], R = [];
  proc.onaudioprocess = (e) => {
    L.push(new Float32Array(e.inputBuffer.getChannelData(0)));
    R.push(new Float32Array(e.inputBuffer.getChannelData(e.inputBuffer.numberOfChannels > 1 ? 1 : 0)));
  };
  master.connect(proc); proc.connect(sink); sink.connect(ac.destination);
  capture = { proc, sink, L, R, rate: ac.sampleRate };
  return true;
}
export function captureStop() {
  if (!capture) return null;
  const { proc, sink, L, R, rate } = capture;
  try { master.disconnect(proc); } catch { /* already gone */ }
  proc.disconnect(); sink.disconnect(); proc.onaudioprocess = null;
  capture = null;
  const join = (chunks) => { const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; } return out; };
  return { left: join(L), right: join(R), rate };
}
// Play the song once from the top (no loop) for a recording.
export function editorPlayOnce(track) {
  editorLoop = null;
  editorPlay(track);
}
export function editorPlaying() { return !!editorTrack && musicOn; }
// The step being heard right now (scheduling runs slightly ahead).
export function playheadStep() {
  if (!ac) return -1;
  const ahead = Math.round((nextTime - ac.currentTime) / stepLen());
  return step - ahead;
}
export function trackList() { return TRACKS; }

export function trackName() { return curTrack().name; }
// Switch to the victory theme: a short burst on win screens, or looping for the finale.
export function playVictory({ loop = false } = {}) {
  if (!VICTORY) return;
  musicHold = false;
  stopMusic();
  bossSong = null; special = VICTORY; specialBars = loop ? 0 : 16; surge = false; step = 0;
  if (ac) { applyMix(curTrack()); startMusic(); }
}
// The home screen plays the main theme's bass-free arrangement on loop.
export function playHome() {
  if (!HOME || (special === HOME && musicOn)) return;
  musicHold = false;
  stopMusic();
  bossSong = null; special = HOME; specialBars = 0; surge = false; step = 0;
  if (ac) { applyMix(curTrack()); startMusic(); }
}
// The Grove (Kero's noodle bar) plays its own shop song on loop while it is open.
export function playGrove() {
  if (!GROVE || (special === GROVE && musicOn)) return;
  musicHold = false;
  stopMusic();
  bossSong = null; special = GROVE; specialBars = 0; surge = false; step = 0;
  if (ac) { applyMix(curTrack()); startMusic(); }
}
current = randomStart(); // start on a random song each visit
// Repeat: stay on the current song instead of moving on through the playlist.
let repeat = localStorage.getItem("mvm-repeat") === "1";
export function isRepeat() { return repeat; }
export function setRepeat(v) { repeat = v; localStorage.setItem("mvm-repeat", v ? "1" : "0"); }
export function isShuffle() { return shuffle; }
export function setShuffle(v) { shuffle = v; localStorage.setItem("mvm-shuffle", v ? "1" : "0"); }
// The songs the player can pick right now: the current playlist (Act II levels: the
// steampunk tracks only), plus the home-screen theme while it is playing.
export function pickableTracks() {
  const names = PLAYLIST.map((t) => t.name);
  return special && (special === HOME || special === GROVE) ? [special.name, ...names] : names;
}
export function playTrackNamed(name) {
  if (HOME && name === HOME.name) { playHome(); return; }
  if (GROVE && name === GROVE.name) { playGrove(); return; }
  const i = PLAYLIST.findIndex((t) => t.name === name);
  if (i < 0) return;
  unlock();
  special = null; current = i; step = 0;
  if (!ac || musicHold) return;
  if (musicOn) { fadeOutTrack(); nextTime = ac.currentTime + 0.05; }
  else startMusic();
}
export function nextTrack() {
  special = null;
  // a two-part song always plays its second part next, shuffle or not
  const follow = PLAYLIST[current]?.next ? PLAYLIST.findIndex((t) => t.name === PLAYLIST[current].next) : -1;
  if (follow >= 0) current = follow;
  else if (shuffle) current = randomStart(current);
  else current = (current + 1) % PLAYLIST.length;
  step = 0;
  if (ac) {
    fadeOutTrack();
    nextTime = ac.currentTime + 0.05;
  }
}

export function isMuted() { return muted; }

function crushCurve(amount) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / n) * 2 - 1;
    c[i] = Math.tanh(x * amount);
  }
  return c;
}

// Each song plays into its own gain node, so switching songs can silence
// everything the old one already scheduled (long pads, risers, bass tails).
let decayFilter = null; // a low-pass the "decay" songs close down as the soot rolls in
function newTrackBus() {
  trackBus = ac.createGain();
  decayFilter = ac.createBiquadFilter(); decayFilter.type = "lowpass"; decayFilter.frequency.value = 20000; decayFilter.Q.value = 0.7;
  trackBus.connect(decayFilter); decayFilter.connect(musicBus);
  P = {};
  for (const part of PARTS) { P[part] = ac.createGain(); P[part].connect(trackBus); }
  // pads go through their own gain so the kick can pump them
  padBus = ac.createGain(); padBus.connect(P.chords);
  applyMix(curTrack());
}
// Apply a song's per-part volumes (0 = off, 1 = normal, up to 2).
function applyMix(T) {
  if (!ac || !P.kick) return;
  for (const part of PARTS) {
    const v = T?.mix?.[part] ?? 1;
    P[part].gain.setTargetAtTime(v, ac.currentTime, 0.03);
  }
}

function fadeOutTrack() {
  if (!trackBus) return;
  const old = trackBus;
  old.gain.cancelScheduledValues(ac.currentTime);
  old.gain.setTargetAtTime(0, ac.currentTime, 0.02);
  setTimeout(() => old.disconnect(), 400);
  newTrackBus();
}

function ensureAudio() {
  if (!ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ac.destination);
    // music runs through a soft clipper for that blown-out sound
    const drive = ac.createWaveShaper();
    drive.curve = crushCurve(2.2);
    musicBus = ac.createGain(); musicBus.gain.value = 0.26 * musicVol;
    musicBus.connect(drive); drive.connect(master);
    newTrackBus();
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55 * sfxVol; sfxBus.connect(master);
    watchPageLife();
  }
  resumeAudio();
}

// Phones stop the sound when the player switches to another app. iOS Safari leaves the
// context "interrupted" (not "suspended"), so resume from any state but running, and
// catch the refusal it gives when there's no tap yet: the next tap tries again.
function resumeAudio() {
  if (!ac || rendering || ac.state === "running" || ac.state === "closed") return;
  try { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* needs a tap first */ }
}
let pageLifeWatched = false;
// Set when the page went to the background with sound on. iOS Safari can hand back a
// context that says "running" but stays silent, or that never resumes at all (WebKit
// bugs 263627 and 276016), so on a phone the first tap after coming back throws the old
// context away and builds a fresh one. The song keeps its place: only the sound nodes change.
let leftPage = false;
const touchDevice = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
function rebuildAudio() {
  const old = ac, wasOn = musicOn;
  clearInterval(timer); musicOn = false;
  try { old.close().catch(() => {}); } catch { /* already closed */ }
  ac = null; master = musicBus = trackBus = padBus = sfxBus = decayFilter = null;
  P = {}; noiseBuf = null; reverbBuf = null; stingOut = null; s0Mix = null;
  ensureAudio();
  if (ac && wasOn && !musicHold) startMusic();
}
function watchPageLife() {
  if (pageLifeWatched || typeof document === "undefined") return;
  pageLifeWatched = true;
  // Pause the clock ourselves while hidden, so no notes pile up meanwhile.
  const onHide = () => {
    if (!ac || rendering) return;
    leftPage = true;
    if (ac.state === "running") ac.suspend().catch(() => {});
  };
  const onShow = () => { if (document.visibilityState !== "hidden") resumeAudio(); };
  // iOS only lets a context restart (or a new one start) from a real tap.
  const onTap = () => {
    if (!ac || rendering) return;
    if (leftPage && touchDevice) { leftPage = false; rebuildAudio(); }
    else { leftPage = false; resumeAudio(); }
  };
  document.addEventListener("visibilitychange", () => (document.visibilityState === "hidden" ? onHide() : onShow()));
  window.addEventListener("pagehide", onHide);
  window.addEventListener("pageshow", onShow);
  window.addEventListener("focus", onShow);
  for (const ev of ["touchend", "click", "pointerdown", "keydown"]) window.addEventListener(ev, onTap, { capture: true, passive: true });
}

// While held (during cutscenes) the music stays off, whatever else asks for it.
let musicHold = false;
export function setMusicHold(v) { musicHold = v; if (v) { stopMusic(); special = null; bossSong = null; } }

export function unlock() {
  ensureAudio();
  if (ac && !musicHold) startMusic();
}

export function setMuted(m) {
  muted = m;
  localStorage.setItem("mvm-muted", m ? "1" : "0");
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.05);
}

export function setIntensity(v) { intensity = v; }
export function setSurge(v) { surge = v; }

function tone(bus, freq, t, dur, { type = "square", vol = 0.2, attack = 0.005, slideTo = null, cutoff = 0, detune = 0 } = {}) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  if (cutoff) {
    const f = ac.createBiquadFilter();
    f.type = "lowpass"; f.Q.value = 6;
    f.frequency.setValueAtTime(cutoff * 3, t);
    f.frequency.exponentialRampToValueAtTime(cutoff, t + dur * 0.6);
    o.connect(f); f.connect(g);
  } else o.connect(g);
  g.connect(bus);
  o.start(t); o.stop(t + dur + 0.02);
}

let noiseBuf = null;
function noise(bus, t, dur, { vol = 0.2, freq = 6000, q = 1, sweepTo = 0 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass"; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t); s.stop(t + dur + 0.02);
}

function kick(t, vol = 0.9) {
  tone(P.kick, 160, t, 0.22, { type: "sine", vol, slideTo: 38 });
  // sidechain pump on the pads
  padBus.gain.cancelScheduledValues(t);
  padBus.gain.setValueAtTime(0.15, t);
  padBus.gain.linearRampToValueAtTime(1, t + stepLen() * 3);
}
function snare(t, vol = 0.5, pitch = 1) {
  noise(P.snare, t, 0.16, { vol, freq: 2200 * pitch, q: 0.7 });
  tone(P.snare, 220 * pitch, t, 0.08, { type: "triangle", vol: vol * 0.6, slideTo: 140 * pitch });
}

// Reese bass: two detuned saws plus a sine sub, squelched by a filter and driven hard.
let bassCurve = null;
function reese(freq, t, dur) {
  if (!bassCurve) bassCurve = crushCurve(4);
  const g = ac.createGain(); g.gain.value = 0; // silent until the note starts (the shaper leaks a little DC)
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.32, t + 0.006);
  g.gain.setValueAtTime(0.32, t + dur * 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const f = ac.createBiquadFilter();
  f.type = "lowpass"; f.Q.value = 5;
  f.frequency.setValueAtTime(1400, t);
  f.frequency.exponentialRampToValueAtTime(260, t + Math.min(dur, 0.25));
  const sh = ac.createWaveShaper(); sh.curve = bassCurve;
  const pre = ac.createGain(); pre.gain.value = 0.5;
  for (const det of [-16, 16]) {
    const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = freq; o.detune.value = det;
    o.connect(pre); o.start(t); o.stop(t + dur + 0.02);
  }
  pre.connect(f); f.connect(sh); sh.connect(g);
  const sub = ac.createOscillator(); sub.type = "sine"; sub.frequency.value = freq;
  const sg = ac.createGain(); sg.gain.value = 0.9;
  sub.connect(sg); sg.connect(g); sub.start(t); sub.stop(t + dur + 0.02);
  g.connect(P.bass);
}

// Play the track's bass line (if it has one) on this step, in every section.
function bassStep(T, barNo, s, root, t, STEP) {
  if (!T.bass) return false;
  const col = (barNo % 2) * 16 + s;
  const v = T.bass[col];
  if (v === null || v === undefined) return true;
  let len = 1;
  while (len < 4 && (T.bass[(col + len) % 32] === null || T.bass[(col + len) % 32] === undefined)) len++;
  reese(midi(root - 12 + v), t, STEP * len * 0.95);
  return true;
}

// Play the track's written vocal line (if it has one). Each note is
// { n: chord note 0-3, v: vowel, o: octave shift (optional) }.
function voxStep(T, barNo, s, root, shape, t, STEP) {
  if (!T.vox) return false;
  if (T.vocals === false) return true;
  const col = (barNo % 2) * 16 + s;
  const note = T.vox[col];
  if (!note) return true;
  let len = 1;
  while (len < 4 && !T.vox[(col + len) % 32]) len++;
  vox(midi(root + 12 + 12 * (note.o || 0) + shape[note.n]), t, STEP * len * 0.9, note.v || "ah", 0.13);
  return true;
}
function hat(t, vol = 0.12) { noise(P.hats, t, 0.03, { vol, freq: 9500, q: 2 }); }

function supersaw(rootMidi, shape, t, dur, vol) {
  for (const iv of shape.slice(0, 3)) {
    for (const det of [-18, -7, 0, 7, 18]) {
      tone(padBus, midi(rootMidi + 24 + iv), t, dur, { type: "sawtooth", vol, attack: 0.01, detune: det, cutoff: 3200 });
    }
  }
}

// A synthesized vocal-like chop: a buzzy source through vowel formant filters.
const VOWELS = { ah: [800, 1150, 2900], oh: [450, 800, 2830], ee: [300, 2300, 3000], oo: [330, 700, 2500] };
function vox(freq, t, dur, vowel, vol = 0.12, slideTo = 0, attack = 0.01) {
  const o = ac.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const vib = ac.createOscillator(); const vg = ac.createGain();
  vib.frequency.value = 6; vg.gain.value = freq * 0.01;
  vib.connect(vg); vg.connect(o.frequency);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.7));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  VOWELS[vowel].forEach((f, k) => {
    const bp = ac.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = 9;
    const fg = ac.createGain(); fg.gain.value = [1, 0.6, 0.3][k] * 4;
    o.connect(bp); bp.connect(fg); fg.connect(g);
  });
  g.connect(P.vocals);
  o.start(t); o.stop(t + dur + 0.02);
  vib.start(t); vib.stop(t + dur + 0.02);
}
const VOWEL_SEQ = ["ah", "oh", "ah", "ee", "oo", "ah", "oh", "ee"];

// Spoken callouts ("3, 2, 1") use the browser's built-in speech voice, timed to the beat.
let calloutVoice = null;
function pickVoice() {
  if (calloutVoice || typeof speechSynthesis === "undefined") return calloutVoice;
  const vs = speechSynthesis.getVoices();
  calloutVoice = vs.find((v) => /en/i.test(v.lang) && /male|daniel|fred|alex|google us/i.test(v.name)) || vs.find((v) => /^en/i.test(v.lang)) || null;
  return calloutVoice;
}
export function speak(text, volume = 1) {
  if (typeof speechSynthesis === "undefined" || muted && !editorTrack) return;
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(); if (v) u.voice = v;
  u.rate = 1.35; u.pitch = 0.55; u.volume = Math.max(0, Math.min(1, volume * (editorTrack ? 1 : musicVol)));
  speechSynthesis.speak(u);
}
function calloutStep(T, i, t) {
  if (!T.callouts?.length) return;
  const loopBar = Math.floor(i / BAR) % songBars(T);
  const s = i % BAR;
  for (const c of T.callouts) {
    if (c.bar === loopBar && c.step === s) {
      // speech engines start a little late, so fire slightly early
      const delay = Math.max(0, (t - ac.currentTime) * 1000 - 120);
      const vol = T.mix?.vocals ?? 1;
      if (!rendering) setTimeout(() => speak(c.text, vol), delay); // (the browser's voice can't be recorded into a file)
      // a little punch under each word
      noise(P.fx, t, 0.12, { vol: 0.2, freq: 1200, q: 0.8 });
    }
  }
}

// Steampunk colour for the Act II tracks: clanking pipes, steam hiss, a wheezing organ.
function steamStep(T, i, t, STEP) {
  const st = T.steam, s = i % BAR, barNo = Math.floor(i / BAR);
  const [root, shape] = chordAt(T, barNo);
  const c = st.clank?.[s];
  if (c === "x") { tone(P.hats, 1250, t, 0.06, { type: "square", vol: 0.05 }); tone(P.hats, 1873, t, 0.05, { type: "square", vol: 0.035 }); }
  if (c === "o") { tone(P.fx, 420, t, 0.22, { type: "triangle", vol: 0.16, slideTo: 380 }); tone(P.fx, 633, t, 0.18, { type: "square", vol: 0.04 }); }
  if (st.hiss && s === 0 && barNo % 2 === 0) noise(P.fx, t, STEP * 6, { vol: 0.1, freq: 5000, q: 0.3, sweepTo: 1500 });
  if (st.organ && s === 0) for (const n of shape.slice(0, 3)) tone(P.chords, midi(root + 12 + n), t, STEP * 15, { type: "sawtooth", vol: 0.02, attack: STEP * 3, cutoff: 900, detune: 14 });
  // anvil: heavy foundry strikes ("a" in the 16-step pattern)
  if (st.anvil?.[s] === "a") {
    tone(P.fx, 2350, t, 0.25, { type: "square", vol: 0.035 }); tone(P.fx, 3520, t, 0.18, { type: "triangle", vol: 0.04 });
    tone(P.fx, 180, t, 0.12, { type: "triangle", vol: 0.25, slideTo: 90 }); noise(P.fx, t, 0.05, { vol: 0.25, freq: 2500, q: 1 });
  }
  // factory whistle: a brief blast at the top of the loop and halfway through
  if (st.whistle && s === 0 && barNo % 8 === 0) {
    tone(P.fx, midi(root + 36), t, STEP * 10, { type: "sine", vol: 0.07, attack: 0.08, slideTo: midi(root + 33) });
    tone(P.fx, midi(root + 43), t, STEP * 10, { type: "sine", vol: 0.04, attack: 0.08, slideTo: midi(root + 40) });
    noise(P.fx, t, STEP * 8, { vol: 0.06, freq: 2600, q: 6 });
  }
  // hurdy-gurdy drone: a buzzing, grinding fifth under the chords
  if (st.drone && s % 8 === 0) {
    tone(P.chords, midi(T.roots[0] - 12), t, STEP * 8.2, { type: "sawtooth", vol: 0.03, attack: 0.04, cutoff: 1400, detune: 6 });
    tone(P.chords, midi(T.roots[0] - 5), t, STEP * 8.2, { type: "sawtooth", vol: 0.022, attack: 0.04, cutoff: 1400, detune: -7 });
    noise(P.chords, t, STEP * 0.6, { vol: 0.03, freq: 900, q: 4 }); // the wheel's buzz
  }
  // bellows: filtered air swelling in and out over two bars, like the machine breathing
  if (st.bellows && s === 0 && barNo % 2 === 0) {
    noise(P.fx, t, STEP * 14, { vol: 0.07, freq: 300, q: 0.8, sweepTo: 1500 });
    noise(P.fx, t + STEP * 16, STEP * 14, { vol: 0.05, freq: 1500, q: 0.8, sweepTo: 300 });
  }
  // clockwork chime: a small tarnished bell on the beat (pattern of "c")
  if (st.chime?.[s] === "c") {
    const f = midi(root + 36 + shape[(barNo + s) % shape.length]);
    tone(P.fx, f, t, 0.5, { type: "sine", vol: 0.06 }); tone(P.fx, f * 2.76, t, 0.25, { type: "sine", vol: 0.02 });
  }
  // radio static: a detuned-radio wash that cuts in and out, on the listed bars of the loop (0-based)
  if (st.static?.includes(barNo % songBars(T))) {
    if (s === 0) noise(P.fx, t, STEP * 16, { vol: 0.045, freq: 3200, q: 0.5, sweepTo: 1800 });
    const r = Math.sin(i * 78.233 + 1.7) * 43758.5453, k = r - Math.floor(r);
    if (k < 0.55) noise(P.fx, t, STEP * (0.4 + k), { vol: 0.03 + k * 0.05, freq: 1200 + k * 3000, q: 1.5 }); // crackling bursts
    if (s % 4 === 1 && k > 0.7) tone(P.fx, 900 + k * 2200, t, STEP * 0.8, { type: "sine", vol: 0.012, slideTo: 700 + k * 1600 }); // tuning whine
  }
  // gramophone crackle: a bed of hiss and random pops, like an old record
  if (st.crackle) {
    if (s === 0) noise(P.fx, t, STEP * 16, { vol: 0.025, freq: 3500, q: 0.4 });
    const r = Math.sin(i * 12.9898) * 43758.5453; // deterministic per step
    if (r - Math.floor(r) < 0.45) noise(P.fx, t + STEP * (r - Math.floor(r)), 0.008, { vol: 0.18, freq: 4000, q: 0.7 });
  }
}
// Steam calliope: a breathy, slightly out-of-tune whistle organ.
function calliope(freq, t, dur, vol = 0.07) {
  tone(P.lead, freq, t, dur, { type: "triangle", vol, attack: 0.02 });
  tone(P.lead, freq * 1.004, t, dur, { type: "sine", vol: vol * 0.7, attack: 0.03, detune: 14 });
  tone(P.lead, freq * 2, t, dur * 0.8, { type: "sine", vol: vol * 0.25, attack: 0.02 });
  noise(P.lead, t, Math.min(dur, 0.12), { vol: vol * 0.9, freq: Math.min(9000, freq * 3), q: 3 });
}

// Gear bell: a metallic FM bell (a sine bent by a fast, inharmonic modulator), like a
// struck brass cog. The "gearbell" motif voice and the sparks in Iron Bloom's "smog" sections.
function gearBell(freq, t, dur, vol = 0.06, { ratio = 3.53, depth = 2.2, bus = P.lead } = {}) {
  const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
  c.frequency.value = freq; m.frequency.value = freq * ratio;
  mg.gain.setValueAtTime(freq * depth, t); mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(bus);
  c.start(t); m.start(t); c.stop(t + dur + 0.05); m.stop(t + dur + 0.05);
}

// Rising chord-tone arpeggios (always in key): track.arps = [{ from, to, inst, oct }], bars 0-15.
function arpStep(T, i, t, STEP) {
  const bar = Math.floor(i / BAR) % songBars(T), s = i % BAR;
  if (s % 2) return;
  const [root, shape] = chordAt(T, bar), k = s / 2;
  for (const a of T.arps) {
    if (bar < a.from || bar > a.to) continue;
    const n = shape[k % shape.length] + 12 * Math.floor(k / shape.length);
    motifNote(a.inst || "harp", midi(root + 12 * (a.oct ?? 1) + n), t, STEP * 2);
  }
}

// The leitmotif (or any motif from motifs.js) stamped into a track:
// track.motif = [{ id, bar: 0-15 (start bar, it lasts 2 bars), inst, minor, key?, oct? }]
export function motifNote(inst, freq, t, dur, bus) {
  const b = bus || P.lead;
  if (inst === "fuzz") return fuzzNote(freq, t, dur, b);
  if (inst === "grindorgan") return grindOrgan(freq, t, dur, b);
  if (inst === "whistle") return steamWhistle(freq, t, dur, b);
  if (inst === "robo") return roboVoice(freq, t, dur, VOWEL_SEQ[Math.round(Math.log2(freq) * 12) % VOWEL_SEQ.length]);
  if (inst === "synth") return synthLead(freq, t, dur, b);
  if (inst === "brass") {
    tone(b, freq, t, dur, { type: "sawtooth", vol: 0.06, attack: 0.03, cutoff: 2200 });
    tone(b, freq, t, dur, { type: "sawtooth", vol: 0.04, attack: 0.03, cutoff: 1800, detune: 9 });
  } else if (inst === "musicbox") {
    tone(b, freq * 2, t, Math.min(dur, 0.5), { type: "triangle", vol: 0.12, detune: 20 });
    tone(b, freq * 4, t, 0.12, { type: "sine", vol: 0.03 });
  } else if (inst === "organ") {
    tone(b, freq, t, dur, { type: "sawtooth", vol: 0.045, attack: 0.05, cutoff: 1100, detune: 12 });
    tone(b, freq / 2, t, dur, { type: "square", vol: 0.02, attack: 0.05, cutoff: 700 });
  } else if (inst === "harp") {
    // plucked harp: a bright attack that rings out, with a soft upper partial
    tone(b, freq * 2, t, Math.max(dur, 0.5), { type: "triangle", vol: 0.09 });
    tone(b, freq * 4, t, 0.18, { type: "sine", vol: 0.025 });
    noise(b, t, 0.015, { vol: 0.03, freq: Math.min(9000, freq * 8), q: 2 });
  } else if (inst === "bell") {
    // a bright, in-tune FM bell (harmonic modulator) with a soft octave shimmer
    gearBell(freq * 2, t, Math.max(dur, 0.6), 0.07, { ratio: 2, depth: 1.6, bus: b });
    tone(b, freq * 4, t, 0.25, { type: "sine", vol: 0.015 });
  } else if (inst === "gearbell") {
    // a struck brass cog: an FM bell on odd harmonics (in tune, but metallic), a dull clang under it
    gearBell(freq * 2, t, Math.max(dur * 1.6, 0.3), 0.075, { ratio: 3, depth: 2.4, bus: b });
    gearBell(freq, t, Math.max(dur, 0.18), 0.03, { ratio: 3.53, depth: 1.1, bus: b });
    noise(b, t, 0.02, { vol: 0.05, freq: 4200, q: 4 });
  } else if (inst === "calliope") {
    if (bus) { tone(b, freq, t, dur, { type: "triangle", vol: 0.08, attack: 0.02 }); tone(b, freq * 1.004, t, dur, { type: "sine", vol: 0.05, attack: 0.03 }); noise(b, t, 0.1, { vol: 0.06, freq: Math.min(9000, freq * 3), q: 3 }); }
    else calliope(freq, t, dur, 0.08);
  } else if (inst === "voice") {
    voiceNote(freq, t, dur, VOWEL_SEQ[Math.round(Math.log2(freq) * 12) % VOWEL_SEQ.length]);
  } else if (inst === "pan") {
    // steel pan: a round, slightly hollow FM tone with a strong octave
    gearBell(freq, t, Math.max(dur * 1.4, 0.45), 0.07, { ratio: 2, depth: 0.9, bus: b });
    tone(b, freq * 2, t, Math.max(dur, 0.25), { type: "sine", vol: 0.03 });
  } else if (inst === "kalimba") {
    kalimba(freq * 2, t, 0.065);
  } else if (inst === "marimba") {
    marimba(freq * 2, t, 0.075);
  } else if (inst === "flute") {
    // breathy flute: a sine with gentle vibrato, a touch of triangle and a puff of air
    vibTone(b, freq, t, dur, { type: "sine", vol: 0.075, attack: 0.05, rate: 5, depth: 9 });
    vibTone(b, freq, t, dur, { type: "triangle", vol: 0.02, attack: 0.06, rate: 5, depth: 9 });
    noise(b, t, 0.09, { vol: 0.035, freq: Math.min(9000, freq * 2), q: 2 });
  } else tone(b, freq, t, dur, { type: "square", vol: 0.075 });
}
// How far a "decay" song has rotted, 0 (clear and sunny) to 1 (soot): across the whole
// 64-bar run in the game, across the 16-bar loop in the editor.
function decayAt(i) {
  const bar = Math.floor(i / BAR), L = songBars(curTrack());
  return editorTrack ? (bar % L) / (L - 1) : Math.min(1, bar / (runBars(curTrack()) - 8));
}
// A motif stamp with solo: true has the hook rest under it, so the two never talk over each other.
function soloMotifAt(T, barNo) {
  const b = barNo % songBars(T);
  return (T.motif || []).some((m) => m.solo && (b === m.bar || b === m.bar + 1));
}
function motifStep(T, i, t, STEP) {
  const loopBar = Math.floor(i / BAR) % songBars(T), s = i % BAR;
  const d = T.decay ? decayAt(i) : 0;
  for (const m of T.motif) {
    const def = MOTIFS[m.id || "mongo-vs-muse"];
    if (!def) continue;
    const rel = loopBar - m.bar;
    if (rel !== 0 && rel !== 1) continue;
    const at = rel * 16 + s;
    // m.alt: a different voice on each pass through the song in the game, so it never plays twice the same way
    const inst = m.alt && !editorTrack ? m.alt[Math.floor(Math.floor(i / BAR) / songBars(T)) % m.alt.length] : m.inst;
    const key = (m.key ?? T.roots[0]) + 12 * (m.oct ?? 1);
    // in a decay song the theme turns minor halfway, and starts losing notes near the end
    const minor = T.decay ? d > 0.5 : m.minor;
    for (const nt of def.notes) if (nt.s === at && !(T.decay && d > 0.7 && (nt.s * 7 + i) % 10 < (d - 0.7) * 20)) motifNote(inst || "lead", midi(key + motifPitch(nt.n, minor)), t, STEP * nt.len * 0.95 * (1 + d * 0.6));
  }
}
// Play a motif once from the Song Studio, without touching any track.
export function auditionMotif(id, { key = 57, inst = "lead", minor = false, bpm = 140 } = {}) {
  ensureAudio();
  if (!ac) return;
  master.gain.cancelScheduledValues(ac.currentTime);
  master.gain.setTargetAtTime(0.8, ac.currentTime, 0.01);
  if (!trackBus) newTrackBus();
  const step = 60 / bpm / 4, t0 = ac.currentTime + 0.05;
  for (const nt of MOTIFS[id].notes) motifNote(inst, midi(key + motifPitch(nt.n, minor)), t0 + nt.s * step, step * nt.len * 0.95, musicBus);
}

let s0Mix; // last mix object applied
// "Smogcore": from bar `from` on, the song breaks into breakcore at double time and keeps
// speeding up (bpm[0] to bpm[1]) while the smog chokes it (a closing filter, thickening grit).
// Returns how far into it we are (0-1), or -1 before it starts.
function smogcoreAt(T, i) {
  const sc = T.smogcore;
  if (!sc) return -1;
  const total = editorTrack ? songBars(T) : runBars(T);
  const b = (editorTrack ? (i / BAR) % songBars(T) : i / BAR) - sc.from;
  return b < 0 ? -1 : Math.min(1, b / Math.max(1, total - sc.from - 1));
}
function scheduleStep(i, t) {
  const T = curTrack();
  const sk = smogcoreAt(T, i);
  liveBpm = sk >= 0 && T.smogcore.bpm ? T.smogcore.bpm[0] + (T.smogcore.bpm[1] - T.smogcore.bpm[0]) * sk : null;
  const STEP = stepLen();
  // songs that don't choke the sound open the smog filter back up
  if (!T.decay && sk < 0 && i % BAR === 0 && decayFilter && decayFilter.frequency.value < 19000) decayFilter.frequency.setTargetAtTime(20000, t, 0.3);
  if (s0Mix !== T.mix) { s0Mix = T.mix; applyMix(T); }
  calloutStep(T, i, t);
  if (T.halfTime && sk < 0) return halfTimeStep(T, i, t, STEP);
  if (T.steam && sk < 0) steamStep(T, i, t, STEP); // in smogcore the "smog" section brings its own foundry kit
  if (T.motif?.length) motifStep(T, i, t, STEP);
  if (T.arps) arpStep(T, i, t, STEP);
  if (T.lines) lineStep(T, i, t, STEP);
  if (T.grit) gritStep(T, i, t, STEP);
  if (T.sections.includes("sunrise")) return sunriseStep(T, i, t, STEP);
  if (T.sections.includes("shop")) return shopStep(T, i, t, STEP);
  if (T.sections.includes("battle")) return battleStep(T, i, t, STEP);
  if (T.sections.includes("neon")) return neonStep(T, i, t, STEP);
  if (T.risers) riserStep(T, i, t, STEP);
  const ROOTS = T.roots, SHAPES = T.shapes, SECTIONS = T.sections, HOOK = T.hook;
  const BREAK_A = T.breaks[0], BREAK_B = T.breaks[1];
  const barNo = Math.floor(i / BAR);
  const s = i % BAR;
  const L = songBars(T), lb = barNo % L;
  const chordIdx = lb % 4;
  // In the game, later passes through the song vary: the sections rotate, and the
  // second half lifts up a whole step (the editor always plays the song as written).
  const pass = editorTrack || T.decay ? 0 : Math.floor(barNo / L) % songPasses(T);
  let section = surge ? "drop" : SECTIONS[(Math.floor(lb / 4) + pass) % SECTIONS.length];
  if (T.smogcore) {
    const sc = T.smogcore, b = editorTrack ? lb : barNo;
    if (sk >= 0) {
      section = sc.sections[Math.floor((b - sc.from) / 2) % sc.sections.length];
      if (s === 0 && decayFilter) decayFilter.frequency.setTargetAtTime(15000 - 10000 * sk, t, STEP * 4);
      // the smog: grit and hiss that thicken as it gets worse
      if (rnd(i, 11) < 0.15 + sk * 0.5) noise(P.fx, t + rnd(i, 12) * STEP, 0.02, { vol: 0.04 + sk * 0.06, freq: 2000 + rnd(i, 13) * 5000, q: 0.6 });
      if (s === 0 && b === sc.from) { // the break: a factory whistle and a crash as it kicks into double time
        tone(P.fx, midi(ROOTS[0] + 36), t, STEP * 8, { type: "sine", vol: 0.08, attack: 0.03, slideTo: midi(ROOTS[0] + 31) });
        noise(P.fx, t, 0.8, { vol: 0.25, freq: 6000, q: 0.4 });
      }
      if (s === 8 && b % 4 === 3) noise(P.fx, t, STEP * 8, { vol: 0.08 + sk * 0.1, freq: 400, q: 0.8, sweepTo: 9000 }); // rising steam
    } else if (b === sc.from - 1 && s >= 8) {
      // into the change: a snare roll that speeds up and a riser
      const n = s >= 12 ? 4 : 2;
      for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.18 + (s - 8) * 0.04, 1 + (s - 8) * 0.06);
      if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
    } else if (s === 0 && b === 0 && decayFilter) decayFilter.frequency.setTargetAtTime(20000, t, 0.2);
  }
  // a song with a chord per bar (prog) never lifts its key: its written lines stay in tune
  const pg = T.prog?.[lb];
  const root = pg ? pg[0] : ROOTS[chordIdx] + (pass >= 2 ? 2 : 0);
  const shape = pg ? pg[1] : SHAPES[chordIdx];
  const lastBarOfPhrase = chordIdx === 3;
  if (section === "meadow") return meadowStep(T, i, s, barNo, root, t, STEP);
  if (section === "foundry") return foundryStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "smog") return smogStep(T, i, s, barNo, root, shape, t, STEP, Math.max(0, sk));
  if (section === "title" || section === "anthem") return titleStep(T, section, s, barNo, root, shape, t, STEP);
  if (section === "alarm") return alarmStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "assault") return assaultStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "glitch") return glitchStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "march") return marchStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "oracle") return oracleStep(T, i, s, barNo, root, shape, t, STEP);
  if (section === "ascend") return ascendStep(T, i, s, barNo, root, shape, t, STEP);
  const hasBass = bassStep(T, barNo, s, root, t, STEP);
  const hasVox = section !== "break" && voxStep(T, barNo, s, root, shape, t, STEP);
  const autoVox = T.vocals && !T.vox; // tracks without a written vocal line get automatic chops

  if (section === "breakcore") {
    // frantic chopped breaks: the pattern gets cut up, rolled and re-pitched
    const pattern = barNo % 2 ? BREAK_B : BREAK_A;
    const hit = pattern[s];
    const edit = (barNo * 7 + s * 13) % 11; // deterministic "random" edits
    const lastBar = chordIdx === 3;
    if (s === 0) noise(P.fx, t, 0.5, { vol: 0.18, freq: 7000, q: 0.4 }); // crash
    if (lastBar && s >= 8) {
      // accelerating 32nd/64th snare roll that pitches up into the next phrase
      const n = s >= 12 ? 4 : 2;
      for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.22 + (s - 8) * 0.04, 1 + (s - 8) * 0.08);
    } else if (edit === 3 || edit === 9) {
      snare(t, 0.35); snare(t + STEP / 2, 0.3, 1.3); // 32nd stutter
    } else if (edit === 7 && hit !== "k") {
      snare(t, 0.4, 0.7); // pitched-down chop
    } else {
      if (hit === "k") kick(t);
      else if (hit === "s") snare(t, 0.5, s % 8 === 4 ? 1 : 1.15);
      else if (hit === "g") snare(t, 0.2, 1.4);
      else if (edit === 5) kick(t, 0.6);
      else if (edit % 3 === 0) snare(t, 0.14, 1.5); // ghost fills in the gaps
    }
    hat(t, s % 2 ? 0.08 : 0.13);
    if (s === 14 && chordIdx === 1) noise(P.fx, t, STEP * 2, { vol: 0.25, freq: 300, q: 1, sweepTo: 8000 }); // reverse swell
    // dotted supersaw stabs
    if (s === 0 || s === 3 || s === 6 || s === 10) supersaw(root, shape, t, STEP * 1.2, 0.02);
    const h = soloMotifAt(T, barNo) ? -1 : HOOK[(barNo % 2) * 16 + s];
    if (h >= 0 && s % 2 === 0) tone(P.lead, midi(root + 24 + shape[h]), t, STEP * 0.6, { type: "square", vol: 0.05 });
    return;
  }

  if (section === "break") {
    // half-time breakdown: filtered chords, sparse drums, riser into the drop
    if (s === 0) supersaw(root, shape, t, STEP * 16, 0.018);
    if (s === 0) kick(t, 0.7);
    if (s === 8) snare(t, 0.35);
    if (s % 4 === 2) hat(t, 0.08);
    if (lastBarOfPhrase && s === 0) {
      noise(P.fx, t, STEP * 16, { vol: 0.25, freq: 400, q: 1.2, sweepTo: 9000 });
      tone(P.fx, midi(root + 12), t, STEP * 16, { type: "sawtooth", vol: 0.06, slideTo: midi(root + 36), cutoff: 2000 });
    }
    return;
  }

  // drums: chopped break, with a stutter roll at the end of each phrase
  const pattern = barNo % 2 ? BREAK_B : BREAK_A;
  const hit = pattern[s];
  if (lastBarOfPhrase && s >= 12) {
    snare(t, 0.3 + (s - 12) * 0.08);
    snare(t + STEP / 2, 0.3 + (s - 12) * 0.08);
  } else {
    if (hit === "k") kick(t);
    else if (hit === "s") snare(t);
    else if (hit === "g") snare(t, 0.18);
  }
  if (s % 2 === 1 || intensity > 0 || surge) hat(t, s % 4 === 2 ? 0.16 : 0.09);
  if (surge) {
    // overdrive: four-on-the-floor kicks, double-time snare and a wailing siren
    if (s % 4 === 0 && hit !== "k") kick(t, 0.8);
    if (s % 4 === 2) snare(t, 0.25);
    if (s === 0) tone(P.fx, midi(root + 36), t, STEP * 8, { type: "sawtooth", vol: 0.05, slideTo: midi(root + 41), cutoff: 2500 });
    if (s === 8) tone(P.fx, midi(root + 41), t, STEP * 8, { type: "sawtooth", vol: 0.05, slideTo: midi(root + 36), cutoff: 2500 });
  }

  // sub bass: one long gliding note per half bar (when the track has no bass line)
  if (!hasBass && (s === 0 || s === 8)) {
    tone(P.bass, midi(root - 12 + (s === 8 ? 7 : 0)), t, STEP * 7, { type: "sine", vol: 0.55, slideTo: midi(root - 12 + (s === 8 ? 0 : 0)) });
  }

  if (section === "drop") {
    // pumping supersaw chords on every beat
    if (s % 4 === 0) supersaw(root, shape, t, STEP * 3.5, 0.022);
    // hook chops, pitched up two octaves
    const h = soloMotifAt(T, barNo) ? -1 : HOOK[(barNo % 2) * 16 + s];
    if (h >= 0) {
      if (T.steam?.calliope) calliope(midi(root + 24 + shape[h]), t, STEP * 1.6);
      else if (T.steam?.musicbox) tone(P.lead, midi(root + 36 + shape[h]), t, STEP * 1.8, { type: "triangle", vol: 0.1, detune: 22 });
      else tone(P.lead, midi(root + 24 + shape[h]), t, STEP * 0.9, { type: "square", vol: 0.07 });
    }
    // vocal stab on the downbeat of every other bar
    if (autoVox && s === 0 && barNo % 2 === 0) vox(midi(root + 12 + shape[2]), t, STEP * 3, barNo % 4 ? "oh" : "ah", 0.11);
  } else if (section === "chop") {
    // stuttering vocal-like chops: rapid retriggers that jump pitch up
    if (s % 4 === 0) supersaw(root, shape, t, STEP * 2, 0.014);
    const n = shape[(s * 3) % shape.length];
    const up = s >= 8 ? 12 : 0;
    if (T.vocals) {
      if (hasVox) return;
      // stuttered "ah / oh" chops that jump up at the end of the bar
      if (s % 2 === 0) {
        const stut = s >= 12 ? 0.5 : 1;
        vox(midi(root + 12 + n + up), t, STEP * 1.6 * stut, VOWEL_SEQ[(barNo * 2 + s / 2) % VOWEL_SEQ.length], 0.13, s === 14 ? midi(root + 24 + n + up) : 0);
        if (stut < 1) vox(midi(root + 12 + n + up), t + STEP / 2, STEP * 0.7, "ah", 0.1);
      }
      return;
    }
    tone(P.lead, midi(root + 24 + n + up), t, STEP * 0.45, { type: "triangle", vol: 0.12, slideTo: midi(root + 24 + n + up + 2) });
    if (s % 2 === 0) tone(P.lead, midi(root + 36 + n), t + STEP / 2, STEP * 0.3, { type: "square", vol: 0.05 });
  }
}

// "meadow": no machines. A slow warm pad, a plucked kalimba-like figure and birdsong, which
// sour as the soot rolls in (see decayAt): the filter closes, notes detune and drop out,
// chords turn minor, the plucks slow down, crackle and a low wind creep up, and in the
// last stretch a faint mechanical tick arrives.
const rnd = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
// The home screen's arrangement of the main theme: no bass at all, just pads, a
// music-box arpeggio and light percussion under the leitmotif. "title" is the gentle
// half; "anthem" adds a fuller beat and a counter-line.
function titleStep(T, section, s, barNo, root, shape, t, STEP) {
  const full = section === "anthem";
  if (s === 0) {
    for (const iv of shape.slice(0, 3)) {
      tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "triangle", vol: full ? 0.045 : 0.035, attack: STEP * 3 });
      tone(P.chords, midi(root + 24 + iv), t, STEP * 16, { type: "sine", vol: 0.02, attack: STEP * 4, detune: 7 });
    }
  }
  // music-box arpeggio up and down the chord
  if (s % 2 === 0) {
    const up = [0, 1, 2, 3, 2, 1, 2, 3];
    const n = shape[up[s / 2] % shape.length];
    tone(P.lead, midi(root + 24 + n), t, STEP * 2.2, { type: "triangle", vol: full ? 0.04 : 0.05 });
  }
  // light percussion: soft kick, finger snaps, a shaker
  if (s === 0 || (full && s === 10)) tone(P.kick, 110, t, 0.18, { type: "sine", vol: full ? 0.5 : 0.32, slideTo: 45 });
  if (s === 4 || s === 12) noise(P.snare, t, 0.07, { vol: full ? 0.16 : 0.1, freq: 2200, q: 1.2 });
  if (s % 2 === 1) noise(P.hats, t, 0.03, { vol: s % 4 === 3 ? 0.05 : 0.03, freq: 7500, q: 3 });
  // a counter-line in the anthem half, answering the theme
  if (full && (s === 6 || s === 14)) tone(P.lead, midi(root + 19 + shape[2]), t, STEP * 2, { type: "square", vol: 0.018, cutoff: 2200 });
  // a soft swell into each new phrase, and a shimmer when it lands
  if (barNo % 4 === 3 && s === 8) noise(P.fx, t, STEP * 8, { vol: 0.05, freq: 900, q: 0.7, sweepTo: 5200 });
  if (barNo % 4 === 0 && s === 0) noise(P.fx, t, STEP * 10, { vol: 0.035, freq: 8000, q: 0.5, sweepTo: 4000 });
}

// Where "Last Light Over the Grove" leaves off: the cold mechanical tick, a slow
// heartbeat, a low minor pad behind the gramophone crackle. Part II grows out of it.
// track.halfTime: until the smogcore bar, the song plays at half speed on the same tempo (every
// other step, twice as long), so a slow opening can lead into a fast part without changing tempo.
function halfTimeStep(T, i, t, STEP) {
  const barNo = Math.floor(i / BAR), s = i % BAR, b = editorTrack ? barNo % songBars(T) : barNo;
  const from = T.smogcore?.from ?? songBars(T);
  if (b === from - 1 && s >= 8) { // into the change: a snare roll and a riser
    const n = s >= 12 ? 4 : 2;
    for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.18 + (s - 8) * 0.04, 1 + (s - 8) * 0.06);
    if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
  }
  if (b >= from - 2 && b < from - 1) hat(t, s % 2 ? 0.04 : 0.07); // the full-speed pulse creeps in just before
  if (b === 0 && s === 0 && decayFilter) decayFilter.frequency.setTargetAtTime(20000, t, 0.2);
  if (i % 2) return;
  const j = i / 2, S2 = STEP * 2, hb = Math.floor(j / BAR), hs = j % BAR;
  if (T.steam) steamStep(T, j, t, S2);
  foundryStep(T, j, hs, hb, ...chordAt(T, hb), t, S2);
}
function foundryStep(T, i, s, barNo, root, shape, t, STEP) {
  if (s === 0) for (const iv of shape.slice(0, 3)) tone(P.chords, midi(root + iv), t, STEP * 16, { type: "triangle", vol: 0.05, attack: STEP * 3, cutoff: 900 });
  if (s === 0 || s === 3) tone(P.kick, 70, t, 0.25, { type: "sine", vol: s ? 0.18 : 0.26, slideTo: 40 });
  if (s % 4 === 2) noise(P.hats, t, 0.015, { vol: 0.06, freq: 5200, q: 8 });
  if (s % 2 === 0 && barNo % 4 >= 2) tone(P.lead, midi(root + 12 + shape[(s / 2) % 3]), t, STEP * 1.6, { type: "triangle", vol: 0.035, cutoff: 1500 });
}

// "smog": Iron Bloom's fast half. Breakcore rebuilt every bar from cut-up pieces (no two bars
// alike), a reese bass on safe chord tones, steam-organ stabs on the offbeats, and the foundry's
// own percussion (pistons, anvil, steam hiss), all thickening as the smog gets worse (sk 0-1).
// Bars without the Foundry motif (track.motif) get scattered gear-bell sparks instead.
const SMOG_HALVES = ["k.k.s..k", "k...s.k.", "k.s..ks.", "kk..s..g", "k..ks.k.", "k.g.s.ss", "..k.s..k", "k..k..s."];
const SMOG_BASS = [ // half-bar bass cells: semitones from the chord root (0, fifths, octaves only, so always in key)
  [0, null, null, 0, null, null, 12, null], [0, null, 0, null, -5, null, 0, 7], [0, null, null, null, 12, null, 7, null],
  [0, 0, null, 0, null, 12, null, 0], [-5, null, 0, null, null, 0, 12, null], [0, null, null, 7, null, null, 0, null],
];
function anvilHit(t, vol = 1) {
  tone(P.fx, 2350, t, 0.25, { type: "square", vol: 0.035 * vol }); tone(P.fx, 3520, t, 0.18, { type: "triangle", vol: 0.04 * vol });
  tone(P.fx, 180, t, 0.12, { type: "triangle", vol: 0.22 * vol, slideTo: 90 }); noise(P.fx, t, 0.05, { vol: 0.22 * vol, freq: 2500, q: 1 });
}
function smogStep(T, i, s, barNo, root, shape, t, STEP, sk) {
  const bar = editorTrack ? barNo % songBars(T) : barNo;
  const R = (k) => rnd(barNo, k); // one choice per bar
  const half = s < 8 ? 0 : 1, hs = s % 8;
  const pattern = SMOG_HALVES[Math.floor(R(21 + half) * SMOG_HALVES.length)];
  const phraseEnd = bar % 4 === 3, choke = bar % 8 === 7 && s >= 8 && s < 12;
  // drums
  if (s === 0 && bar % 4 === 0) noise(P.fx, t, 0.6, { vol: 0.18, freq: 7000, q: 0.4 }); // crash on each new phrase
  if (choke) { // the machine chokes: the beat drops out under a blast of steam
    if (s === 8) noise(P.fx, t, STEP * 4, { vol: 0.16 + sk * 0.08, freq: 3000, q: 0.5, sweepTo: 900 });
  } else if (phraseEnd && s >= 12) {
    const n = s >= 14 ? 4 : 2; // a roll that speeds up into the next phrase
    for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.2 + (s - 12) * 0.05, 1 + (s - 12) * 0.07);
  } else {
    const hit = s === 0 ? "k" : pattern[hs];
    const stut = rnd(i, 22) < 0.06 + sk * 0.14, fill = rnd(i, 23) < 0.15 + sk * 0.25;
    if (hit === "k") kick(t, 0.85);
    else if (hit === "s") {
      if (rnd(i, 24) < 0.06) anvilHit(t, 0.8); // now and then the anvil takes the backbeat
      else snare(t, 0.5, 0.95 + rnd(i, 25) * 0.3);
      if (stut) snare(t + STEP / 2, 0.32, 1.2);
    } else if (hit === "g") snare(t, 0.2, 1.4);
    else if (fill) snare(t, 0.12 + rnd(i, 26) * 0.1, 1.3 + rnd(i, 27) * 0.3); // ghosts in the gaps
    else if (stut && hs % 2) kick(t, 0.5);
  }
  if (!choke) {
    hat(t, s % 4 === 2 ? 0.12 : s % 2 ? 0.05 : 0.08);
    if (s % 2 === 1 && rnd(i, 28) < 0.3) noise(P.hats, t, 0.04, { vol: 0.04, freq: 1800, q: 1.5 }); // piston chuff
  }
  if (s === 0 && bar % 4 === 0 && R(29) < 0.5) anvilHit(t, 0.6); // sparing anvil on a downbeat
  // bass: a new cut-up rhythm each half bar, held until the next note
  if (!choke) {
    const cell = SMOG_BASS[Math.floor(R(31 + half) * SMOG_BASS.length)];
    const v = cell[hs];
    if (v !== null) {
      let len = 1;
      while (hs + len < 8 && len < 3 && cell[hs + len] === null) len++;
      reese(midi(root - 12 + v), t, STEP * len * 0.92);
    }
  }
  // steam organ: a pumping chord on the offbeats, choked darker by the smog
  if (s % 4 === 2 && !choke) for (const n of shape.slice(0, 3)) tone(P.chords, midi(root + 12 + n), t, STEP * 1.4, { type: "sawtooth", vol: 0.016, cutoff: 1800 - sk * 900, detune: 10 });
  if (s === 0) for (const n of shape.slice(0, 3)) tone(P.chords, midi(root + n), t, STEP * 15, { type: "triangle", vol: 0.03, attack: STEP * 2, cutoff: 700 });
  // gear-bell sparks where the motif isn't playing
  const loopBar = barNo % songBars(T);
  const motifOn = T.motif?.some((m) => loopBar - m.bar === 0 || loopBar - m.bar === 1);
  if (!motifOn && s % 2 === 0 && rnd(i, 41) < 0.22 + sk * 0.12) gearBell(midi(root + 24 + shape[Math.floor(rnd(i, 42) * shape.length)]), t, STEP * 3, 0.035, { ratio: 3, depth: 1.6 });
  // smog: steam escaping at random, thicker as it gets worse
  if (rnd(i, 43) < 0.03 + sk * 0.04) noise(P.fx, t, STEP * 3, { vol: 0.06, freq: 5000, q: 0.4, sweepTo: 1800 });
}

function meadowStep(T, i, s, barNo, root, t, STEP) {
  const d = decayAt(i);
  const shape = (d > 0.5 && T.decayShapes ? T.decayShapes : T.shapes)[barNo % 4];
  const wob = (k) => (rnd(i, k) - 0.5) * d * 46; // drifting tuning, in cents
  if (s === 0 && decayFilter) decayFilter.frequency.setTargetAtTime(700 + 11000 * Math.pow(1 - d, 2.2), t, STEP * 6);
  if (s === 0) {
    for (const iv of shape.slice(0, 3)) {
      tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "triangle", vol: 0.04, attack: STEP * 4, detune: wob(iv) });
      tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "sine", vol: 0.03, attack: STEP * 5, detune: 6 + wob(iv + 9) });
    }
    tone(P.bass, midi(root - 12), t, STEP * 15, { type: "sine", vol: 0.32, attack: STEP * 2 });
    if (d > 0.15) noise(P.fx, t, STEP * 16, { vol: 0.02 + d * 0.07, freq: 280, q: 0.6, sweepTo: 180 }); // the wind of the smokestacks
  }
  // plucked figure: every 2 steps while it's sunny, every 4 once it's sooty; notes fall away
  const every = d > 0.6 ? 4 : 2;
  if (s % every === 0 && rnd(i, 3) > d * 0.5) {
    const n = shape[((s / 2) + barNo) % shape.length] + (s >= 8 && d < 0.5 ? 12 : 0);
    tone(P.lead, midi(root + 24 + n), t, STEP * (2.6 + d * 2), { type: "triangle", vol: 0.075 * (1 - d * 0.35), detune: wob(1) });
    tone(P.lead, midi(root + 36 + n), t, STEP * 0.8, { type: "sine", vol: 0.025 * (1 - d), detune: wob(2) });
  }
  // birdsong in the sunny first part only
  if (d < 0.4 && (s === 5 || s === 13) && rnd(i, 4) < 0.45 - d) {
    const f = 2400 + rnd(i, 5) * 1400;
    tone(P.fx, f, t, 0.07, { type: "sine", vol: 0.03, slideTo: f * 1.35 });
    tone(P.fx, f * 1.1, t + 0.09, 0.06, { type: "sine", vol: 0.025, slideTo: f * 0.9 });
  }
  // soot: gramophone-like crackle and pops that thicken
  if (rnd(i, 6) < d * 0.7) noise(P.fx, t + rnd(i, 7) * STEP, 0.02, { vol: 0.03 + d * 0.06, freq: 2500 + rnd(i, 8) * 4000, q: 0.6 });
  // a soft heartbeat once the colour starts draining, and finally a cold mechanical tick
  if (d > 0.45 && (s === 0 || s === 3)) tone(P.kick, 70, t, 0.25, { type: "sine", vol: (s ? 0.18 : 0.26) * Math.min(1, (d - 0.45) * 3), slideTo: 40 });
  if (d > 0.78 && s % 4 === 2) noise(P.hats, t, 0.015, { vol: 0.05 * (d - 0.78) * 5, freq: 5200, q: 8 });
  // the handover: in the last few bars the soot world's own instruments arrive (drone, bellows,
  // anvil, chime, whistle, clanks) and a steam calliope takes up the theme, in minor
  const bar = Math.floor(i / BAR);
  const L = songBars(T), handFrom = editorTrack ? L - 4 : runBars(T) - 4;
  if ((editorTrack ? bar % L : bar) >= handFrom) {
    const first = (editorTrack ? bar % L : bar) === handFrom;
    if (s === 0 && decayFilter) decayFilter.frequency.setTargetAtTime(first ? 2500 : 6000, t, STEP * 4);
    steamStep({ ...T, shapes: T.decayShapes || T.shapes, steam: HANDOVER_KIT(first) }, i, t, STEP);
    if (first && s === 8) { // one distant factory whistle as the machines take over
      const r = T.roots[0];
      tone(P.fx, midi(r + 36), t, STEP * 10, { type: "sine", vol: 0.07, attack: 0.08, slideTo: midi(r + 33) });
      tone(P.fx, midi(r + 43), t, STEP * 10, { type: "sine", vol: 0.04, attack: 0.08, slideTo: midi(r + 40) });
      noise(P.fx, t, STEP * 8, { vol: 0.06, freq: 2600, q: 6 });
    }
    if (first && s === 0) {
      const def = MOTIFS["mongo-vs-muse"];
      for (const nt of def.notes) motifNote("calliope", midi(T.roots[0] + 12 + motifPitch(nt.n, true)), t + nt.s * STEP, STEP * nt.len * 0.95);
    }
  }
}
const HANDOVER_KIT = (first) => ({
  drone: true, bellows: true, crackle: true,
  clank: first ? "........x.....x." : "..x...x...x..x..", anvil: first ? "................" : "a...........a...", chime: "c.......c.......",
});

// Written melodies: track.lines = [{ bar: start bar 0-15, inst (or a list, layered), alt?: a voice
// per pass in the game, key?, oct?, notes: [[step from the start bar, semitones above the key, length]] }].
function lineStep(T, i, t, STEP) {
  const bar = Math.floor(i / BAR) % songBars(T), s = i % BAR;
  for (const L of T.lines) {
    const at = (bar - L.bar) * 16 + s;
    if (at < 0) continue;
    const inst = L.alt && !editorTrack ? L.alt[Math.floor(Math.floor(i / BAR) / songBars(T)) % L.alt.length] : L.inst;
    const key = (L.key ?? T.roots[0]) + 12 * (L.oct ?? 1);
    // a swung song plays its off-beat eighths late
    const tt = T.swing && at % 4 === 2 ? t + STEP * T.swing * 2 : t;
    for (const [st, n, len, vowel] of L.notes) if (st === at) for (const v of [].concat(inst)) {
      if (v === "voice" && vowel) voiceNote(midi(key + n), tt, STEP * len * 0.95, vowel);
      else if (v === "robo" && vowel) roboVoice(midi(key + n), tt, STEP * len * 0.95, vowel);
      else motifNote(v, midi(key + n), tt, STEP * len * 0.95);
    }
  }
}

// ---- "sunrise": Act I's sunny breakcore, one section that plays a whole 16-bar arc by itself ----
// Bars 1-4 dawn (kalimba, birdsong, music box; no drums), 5-8 the band arrives (chopped breaks,
// bouncy bass, stabs), 9-12 a half-time bridge with new instruments (marimba, flute, bells),
// 13-16 the full grove (wildest breaks, brass and bells). Every bar cuts its drums and bass
// up afresh, and in the game every pass differs too. Chords come from track.prog (one per bar).
function kalimba(freq, t, vol = 0.055) {
  tone(P.lead, freq, t, 0.55, { type: "triangle", vol });
  tone(P.lead, freq * 4.2, t, 0.07, { type: "sine", vol: vol * 0.18 }); // the tine's bright, slightly off partial
  noise(P.lead, t, 0.012, { vol: vol * 0.4, freq: Math.min(9000, freq * 6), q: 2 });
}
// A sung synth voice (formant chops, no real voices): the note, plus a thin octave-up double
// for that pitched-up digicore sheen. Long notes stutter once at the end.
function voiceNote(freq, t, dur, vowel = "ah", vol = 0.12) {
  vox(freq, t, dur, vowel, vol);
  vox(freq * 2, t, dur * 0.9, vowel === "oo" ? "oh" : vowel, vol * 0.3);
  if (dur > 0.5) vox(freq, t + dur, Math.min(0.12, dur * 0.2), vowel, vol * 0.6);
}
// A soft formant choir: the chord on "oo" or "ah", fading in slowly.
function choir(root, tri, t, dur, vowel = "oo", vol = 0.035) {
  for (const iv of tri) vox(midi(root + 12 + iv), t, dur, vowel, vol, 0, dur * 0.35);
}
function marimba(freq, t, vol = 0.07) {
  tone(P.lead, freq, t, 0.4, { type: "sine", vol });
  tone(P.lead, freq * 4, t, 0.07, { type: "sine", vol: vol * 0.3 });
  tone(P.lead, freq * 9.9, t, 0.025, { type: "sine", vol: vol * 0.08 });
}
function bounceBass(freq, t, dur, vol = 1) {
  tone(P.bass, freq, t, dur, { type: "sine", vol: 0.34 * vol });
  tone(P.bass, freq, t, Math.min(dur, 0.22), { type: "square", vol: 0.05 * vol, cutoff: 700 });
}
function birdsong(i, t, odds) {
  if (rnd(i, 4) >= odds) return;
  const f = 2400 + rnd(i, 5) * 1400;
  tone(P.fx, f, t, 0.07, { type: "sine", vol: 0.028, slideTo: f * 1.35 });
  tone(P.fx, f * 1.1, t + 0.09, 0.06, { type: "sine", vol: 0.022, slideTo: f * 0.9 });
}
// second halves of a bar the breaks can swap in, so the groove never sits still
const SUN_HALVES = ["k.s..ks.", "k..ks.s.", "ks.gk.s.", "k.k.s.gs", "k..gs.ks", ".ks.k.ss"];
const SUN_BASS = [
  [0, null, 12, null, 0, null, 12, null, 0, null, 12, null, 7, null, 12, null],
  [0, null, null, 0, null, 0, 7, null, 12, null, null, 12, null, 7, 0, null],
  [0, 0, null, 12, null, 7, null, 0, null, 0, 12, null, 7, null, 12, 7],
];
function sunriseStep(T, i, t, STEP) {
  // the arc is 16 bars long; a longer sunrise song plays it again (with its own chords from prog)
  const barNo = Math.floor(i / BAR), s = i % BAR, lb = (barNo % songBars(T)) % 16, blk = lb >> 2;
  const pass = editorTrack ? 0 : Math.floor(barNo / songBars(T)) % songPasses(T);
  const [root, shape] = chordAt(T, barNo);
  const R = (k) => rnd(barNo, k); // one choice per bar: different every bar, and every pass
  const tri = shape.slice(0, 3);
  // warm pad, always
  if (s === 0) for (const iv of tri) {
    tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "triangle", vol: blk === 0 ? 0.05 : 0.026, attack: STEP * (blk === 0 ? 4 : 2) });
    tone(P.chords, midi(root + 24 + iv), t, STEP * 16, { type: "sine", vol: 0.016, attack: STEP * 5, detune: 7 });
  }

  // ---- dawn: no band yet ----
  if (blk === 0 && !surge) {
    if (lb === 0 && s === 0) noise(P.fx, t, STEP * 16, { vol: 0.03, freq: 9000, q: 0.5, sweepTo: 4000 }); // first light
    if (s % 2 === 0 && rnd(i, 3) > (lb < 2 ? 0.4 : 0.12)) { // the kalimba wakes up, then fills in
      const ORDER = [0, 2, 1, 3, 2, 1, 3, 2];
      kalimba(midi(root + 24 + shape[ORDER[s / 2]] + (s >= 8 && lb === 3 ? 12 : 0)), t, lb < 2 ? 0.045 : 0.055);
    }
    if (s === 5 || s === 13) birdsong(i, t, 0.45);
    if (lb >= 1 && s === 0) tone(P.bass, midi(root - 12), t, STEP * 15, { type: "sine", vol: 0.26, attack: STEP * 2 });
    if (s === 0) choir(root, tri, t, STEP * 16, "oo", 0.028); // a hummed choir wakes up
    if (lb === 3 && s === 8) vox(midi(root + 12 + tri[0]), t, STEP * 8, "ah", 0.08, midi(root + 24 + tri[0]), STEP * 4); // a voice rising into the band
    if (lb >= 1 || pass) noise(P.hats, t, 0.03, { vol: s % 4 === 2 ? 0.045 : 0.022, freq: 7500, q: 3 }); // shaker
    if (lb >= 2 || pass) {
      if (s === 4 || s === 12) noise(P.snare, t, 0.07, { vol: 0.12, freq: 2200, q: 1.2 }); // finger snaps
      if (s === 0 || s === 10) tone(P.kick, 110, t, 0.18, { type: "sine", vol: 0.4, slideTo: 45 });
    }
    if (pass && s % 2 === 1 && rnd(i, 9) < 0.25) snare(t, 0.1, 1.4); // later passes: ghosts so the energy never drops out
    if (lb === 3) { // into the band: a riser and a snare roll that speeds up
      if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
      if (s >= 12) { const n = s >= 14 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.15 + (s - 12) * 0.07, 1 + (s - 12) * 0.08); }
    }
    return;
  }

  const bridge = blk === 2 && !surge;
  // the last two bars come home: bar 15 eases to half time, bar 16 is nearly the dawn again
  const easing = lb === 14 && !surge, home = lb === 15 && !surge;
  if (s === 0 && (lb === 4 || lb === 8 || lb === 12)) noise(P.fx, t, 0.7, { vol: 0.18, freq: 7000, q: 0.4 }); // crash

  // ---- drums ----
  if (home) {
    // the dawn's own percussion: soft kick, finger snaps, shaker
    if (s === 0 || s === 10) tone(P.kick, 110, t, 0.18, { type: "sine", vol: 0.45, slideTo: 45 });
    if (s === 4 || s === 12) noise(P.snare, t, 0.07, { vol: 0.14, freq: 2200, q: 1.2 });
    noise(P.hats, t, 0.03, { vol: s % 4 === 2 ? 0.045 : 0.022, freq: 7500, q: 3 });
  } else if (easing || (bridge && !(lb === 10 && s >= 8) && lb !== 11)) {
    // half time: big backbeat, ghost snares rattling around it
    if (s === 0 || s === 6 || (s === 11 && R(31) < 0.5)) kick(t, 0.85);
    if (s === 8) snare(t, 0.6, 0.92);
    else if (s % 2 === 1 && rnd(i, 32) < 0.35) snare(t, 0.1 + rnd(i, 33) * 0.08, 1.35);
    if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.11 : 0.06);
  } else if (lb === 11 && s >= 8) {
    // the bridge winds up: a snare roll from 8ths to 32nds, rising in pitch
    const n = s < 12 ? (s % 2 ? 0 : 1) : s < 14 ? 2 : 4;
    for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.2 + (s - 8) * 0.04, 1 + (s - 8) * 0.06);
    if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.22, freq: 300, q: 1, sweepTo: 9000 });
  } else if (lb === 7 && s >= 8) {
    // the band drops out for a beat, then a tom fill brings it back
    if (s >= 12) { tone(P.snare, [240, 200, 165, 135][s - 12], t, 0.16, { type: "triangle", vol: 0.32, slideTo: [240, 200, 165, 135][s - 12] * 0.6 }); snare(t, 0.12 + (s - 12) * 0.05, 1.2); }
  } else {
    const wild = blk === 3 || surge ? 1 : 0.6;
    const second = s >= 8 && R(21) < 0.5 ? SUN_HALVES[Math.floor(R(22) * SUN_HALVES.length)] : null;
    const hit = s === 0 ? "k" : second ? second[s - 8] : T.breaks[barNo % 2][s];
    const stut = rnd(i, 23) < 0.08 * wild, fill = rnd(i, 24) < 0.22 * wild;
    if (hit === "k") kick(t, 0.9);
    else if (hit === "s") {
      snare(t, 0.55, s % 8 === 4 ? 1 : 0.95 + rnd(i, 25) * 0.3);
      if (stut) snare(t + STEP / 2, 0.34, 1.25);
    } else if (hit === "g") snare(t, 0.2, 1.4);
    else if (stut) { snare(t, 0.3, 1.2); snare(t + STEP / 2, 0.26, 1.35); } // 32nd stutter in a gap
    else if (fill) snare(t, 0.1 + rnd(i, 26) * 0.1, 1.3 + rnd(i, 27) * 0.3);
    if (surge && s % 4 === 0 && hit !== "k") kick(t, 0.75);
    hat(t, s % 4 === 2 ? 0.13 : s % 2 ? 0.06 : 0.09);
    if (blk === 3 && s % 4 === 2) noise(P.hats, t, 0.12, { vol: 0.035, freq: 8000, q: 1 }); // open hat, full grove only
  }

  // ---- bass: strong, never a wall ----
  const choke = lb === 7 && s >= 8 && s < 12;
  if (home) {
    if (s === 0) tone(P.bass, midi(root - 12), t, STEP * 15, { type: "sine", vol: 0.3, attack: STEP * 2 });
  } else if (bridge || easing) {
    const BR = [0, null, null, null, null, null, 0, null, 7, null, null, null, 12, null, 7, null];
    const v = BR[s];
    if (v !== null) { let len = 1; while (s + len < 16 && BR[s + len] === null) len++; bounceBass(midi(root - 12 + v), t, STEP * len * 0.92, 0.9); }
  } else if (!choke) {
    const pick = R(41);
    const line = pick < 0.4 && T.bass ? T.bass.slice((barNo % 2) * 16, (barNo % 2) * 16 + 16) : SUN_BASS[Math.floor(pick * 7) % SUN_BASS.length];
    const v = line[s];
    if (v !== null && v !== undefined) { let len = 1; while (s + len < 16 && len < 3 && line[s + len] == null) len++; bounceBass(midi(root - 12 + v), t, STEP * len * 0.92); }
  }

  // ---- chords ----
  if (!bridge && !choke && !easing && !home) {
    const stab = blk === 3 ? s % 4 === 0 || s === 14 : s === 0 || s === 3 || s === 6 || s === 10;
    if (stab) supersaw(root, tri, t, STEP * (blk === 3 ? 2.5 : 1.3), 0.018);
  }

  // ---- bridge colour: a climbing marimba, wind chimes, rising bells into the last part ----
  if (bridge || blk === 2) {
    if (s % 2 === 0) {
      const k = (lb - 8) + s / 2, ext = tri[k % 3] + 12 * Math.floor(k / 3);
      marimba(midi(root + 12 + ext), t, 0.06);
    }
    if (s % 4 === 1 && rnd(i, 51) < 0.22) {
      const PENTA = [0, 2, 4, 7, 9];
      tone(P.fx, midi(T.roots[0] + 36 + PENTA[Math.floor(rnd(i, 52) * 5)]), t, 0.7, { type: "sine", vol: 0.016 });
    }
    if (s === 13) birdsong(i, t, 0.2);
    if (s === 0) choir(root, tri, t, STEP * 16, lb % 2 ? "oh" : "ah", 0.03); // the choir opens up to "ah"
    if (lb === 11 && s >= 8 && s % 2 === 0) vox(midi(root + 24 + tri[(s - 8) / 2 % 3]), t, STEP * 0.8, "ee", 0.07); // "ee-ee-ee" stutter into the finale
    if (lb >= 10 && s >= 8) motifNote("bell", midi(root + 12 + tri[(s - 8) % 3] + 12 * Math.floor((s - 8) / 3)), t, STEP * 1.5);
  }

  // ---- full grove: the start of the song comes back over the band (kalimba, hummed choir, birds) ----
  if (blk === 3) {
    if (s % 2 === 0 && rnd(i, 3) > 0.12) {
      const ORDER = [0, 2, 1, 3, 2, 1, 3, 2];
      kalimba(midi(root + 24 + shape[ORDER[s / 2]] + (s >= 8 && lb % 2 === 0 ? 12 : 0)), t, home ? 0.055 : 0.07);
    }
    if (s === 0) choir(root, tri, t, STEP * 16, "oo", 0.03);
    if (s === 5 || s === 13) birdsong(i, t, home || easing ? 0.5 : 0.35);
  }
  // birds never quite leave: a call now and then over the band too
  if (blk === 1 && s === 13) birdsong(i, t, 0.3);
}

// ---- "shop": the Grove's noodle-bar shop song, one section for the whole song ----
// A laid-back, swung shop groove under the track's written lines: soft kick on 1 and 3, rim
// clicks on 2 and 4, swung shaker, a walking bass, offbeat marimba-and-keys comping, and Kero's
// croaks (track.ribbits). Bars 9-12 are the bridge (brushes only, a sustained pad); the last bar
// drops out under a kalimba pickup into the top. Chords come from track.prog.
// A frog's "ribbit": two buzzy, pulsed syllables (a croak is lots of quick glottal pulses),
// through a nasal formant, the second dipping in pitch. Synthesized, no samples.
function ribbit(t, pitch = 1, vol = 1) {
  for (const [dt, dur, f0, f1, n] of [[0, 0.075, 190, 240, 5], [0.12, 0.1, 250, 175, 7]]) {
    for (let k = 0; k < n; k++) {
      const tt = t + dt + (k * dur) / n, f = (f0 + ((f1 - f0) * k) / n) * pitch;
      tone(P.fx, f, tt, dur / n * 0.8, { type: "sawtooth", vol: 0.11 * vol, cutoff: 1300, attack: 0.002 });
    }
    vox(((f0 + f1) / 2) * pitch * 2, t + dt, dur, dt ? "oh" : "ee", 0.05 * vol);
    noise(P.fx, t + dt, 0.02, { vol: 0.05 * vol, freq: 1100 * pitch, q: 3 });
  }
}
// The shop door's bell as you walk in: two bright dings.
function doorbell(t) {
  for (const [dt, n] of [[0, 96], [0.16, 91]]) {
    gearBell(midi(n), t + dt, 1.1, 0.05, { ratio: 2.76, depth: 1.4, bus: P.fx });
    tone(P.fx, midi(n + 12), t + dt, 0.4, { type: "sine", vol: 0.012 });
  }
}
function shopStep(T, i, t, STEP) {
  const barNo = Math.floor(i / BAR), s = i % BAR, lb = barNo % songBars(T);
  const [root, shape] = chordAt(T, barNo), [nextRoot] = chordAt(T, barNo + 1);
  const sw = s % 4 === 2 ? STEP * (T.swing || 0) * 2 : 0; // swung off-beat eighths
  const bridge = lb >= 8 && lb < 12, last = lb === songBars(T) - 1 && s >= 8;
  if (lb === 0 && s === 0 && (editorTrack || barNo === 0)) doorbell(t); // walking in
  for (const [b, st, pitch] of T.ribbits || []) if (b === lb && st === s) ribbit(t, pitch, b === 10 || b === 11 ? 0.8 : 1);

  // ---- drums: soft and swung ----
  if (!last) {
    if (!bridge && (s === 0 || s === 8 || (s === 14 && barNo % 2))) tone(P.kick, 100, t, 0.16, { type: "sine", vol: 0.55, slideTo: 48 });
    if (bridge && s === 0) tone(P.kick, 90, t, 0.2, { type: "sine", vol: 0.4, slideTo: 45 });
    if (s === 4 || s === 12) { // rim click (a brush swish in the bridge)
      if (bridge) noise(P.snare, t, 0.16, { vol: 0.08, freq: 3000, q: 0.5 });
      else { noise(P.snare, t, 0.025, { vol: 0.22, freq: 1800, q: 6 }); tone(P.snare, 1650, t, 0.02, { type: "square", vol: 0.03 }); }
    }
    if (s % 2 === 0) noise(P.hats, t + sw, 0.035, { vol: s % 4 === 2 ? 0.05 : 0.03, freq: 8000, q: 2.5 }); // shaker
    if (!bridge && s === 15 && rnd(i, 61) < 0.3) noise(P.snare, t, 0.03, { vol: 0.1, freq: 1800, q: 6 }); // a stray rim
  } else if (s === 8) noise(P.fx, t, 0.5, { vol: 0.04, freq: 7000, q: 0.5 }); // a little cymbal swell into the top

  // ---- walking bass: root, chord tones, then a step toward the next chord ----
  if (s % 4 === 0 && !last) {
    const beat = s / 4, toward = nextRoot > root ? -2 : 2;
    const walk = bridge ? [0, null, 7, null] : [0, shape[1], shape[2], nextRoot - root + toward];
    let n = walk[beat];
    if (n !== null) {
      while (root - 12 + n < 36) n += 12;
      while (root - 12 + n > 52) n -= 12;
      // an upright-style walking bass: round sine with a soft triangle edge and a little pluck
      const f = midi(root - 12 + n), len = STEP * (bridge ? 6 : 3.4), v = bridge ? 0.6 : 0.85;
      tone(P.bass, f, t, len, { type: "sine", vol: 0.3 * v, attack: 0.008 });
      tone(P.bass, f * 2, t, Math.min(len, 0.25), { type: "triangle", vol: 0.04 * v, attack: 0.004 });
      noise(P.bass, t, 0.02, { vol: 0.03 * v, freq: 900, q: 1.5 });
    }
  }

  // ---- comping: keys on the beat, marimba on the swung off-beats ----
  const tri = shape.slice(1, 4);
  if (bridge) {
    if (s === 0) for (const iv of shape) tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "triangle", vol: 0.022, attack: STEP * 3 });
  } else if (!last) {
    if (s === 0 || s === 8) for (const iv of tri) tone(P.chords, midi(root + 12 + iv), t, STEP * 1.5, { type: "triangle", vol: 0.03 });
    if (s === 6 || s === 14) for (const iv of tri) marimba(midi(root + 12 + iv), t + sw, 0.028);
  }
  if (last && s >= 8 && s % 2 === 0) kalimba(midi(root + 24 + shape[(s - 8) / 2]), t + sw, 0.06); // pickup into bar 1
  if (lb === 15 && s === 0) choir(root, shape.slice(0, 3), t, STEP * 12, "oo", 0.02);
}

// ---- "battle": Act I's rhythm-battle band, one section for the whole song ----
// A bouncy, punchy sing-off. The melodies are the track's written lines (riffs, and the Muse
// and Mongo trading phrases); this section plays the band under them, and track.battle gives
// each bar a role that decides how it backs them:
//   count  a sung "three, two, one, go!" the first time through (a drum fill on later passes)
//   intro  the band hits; square-lead "arrows" climb into the riff
//   riff   full groove, on-beat stabs        muse   off-beat stabs, busy 16th hats (the Muse sings)
//   mongo  on-beat stabs, open hats          hey    mongo, then the beat drops for a sung "hey!"
//   duet   half time, big chords and a harp  rematch  a breakdown: kick and snaps, pan arpeggio, choir
//   rush   breakcore: stuttered snares, dotted supersaw stabs
//   trade  the two swap every half bar: off-beat then on-beat stabs, crash-free and tight
//   final  the riff's groove with open hats and the biggest fills
//   bounce a trap-style half-time bounce: triplet hat rolls, a sliding 808, a kalimba answering
//   stomp  four on the floor: claps, off-beat bass and open hats, organ stabs
//   anthem full-time duet: pumping supersaws on every beat, an "ah" choir and climbing bells
// A new groove starts with a record scratch.
// The last bar of every 4 rolls into the next. Drums and bass are re-cut every bar.
const BATTLE_ROLES = ["count", "intro", "riff", "riff", "muse", "muse", "mongo", "hey", "muse", "muse", "mongo", "mongo", "duet", "duet", "final", "final"];
const BATTLE_KICKS = ["k.....k...k.....", "k.....k.k.......", "k..k..k...k.....", "k.....k...k..k..", "k.k...k...k...k.", "k.....kk..k....."];
const BATTLE_BASS = [ // one bar each: semitones from the chord root (root, fifth, octaves only, so always in key)
  [0, null, null, 0, null, null, 12, null, 0, null, null, 0, null, 7, null, 12],
  [0, null, 12, null, 0, null, null, 7, null, 0, 12, null, 0, null, 7, null],
  [0, null, null, null, 0, null, 12, 0, null, null, 0, null, 12, null, 7, null],
  [0, null, 0, null, null, 12, null, 0, null, 0, null, null, 7, null, 0, 12],
  [0, null, null, 0, null, null, 0, null, 12, null, null, 7, null, null, 0, null],
];
function clap(t, vol = 0.5) {
  for (const [dt, v] of [[0, 0.7], [0.011, 0.55], [0.023, 1]]) noise(P.snare, t + dt, dt < 0.02 ? 0.02 : 0.14, { vol: vol * v, freq: 1500, q: 0.9 });
  noise(P.snare, t, 0.09, { vol: vol * 0.35, freq: 4500, q: 0.6 });
}
function punchKick(t, vol = 0.95) {
  kick(t, vol);
  tone(P.kick, 2400, t, 0.012, { type: "square", vol: 0.05 * vol }); // the click on top
}
// sub bass with a quick 808-style pitch drop into each note, and a little grit for small speakers
function sub808(freq, t, dur, vol = 1) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(freq * 1.5, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.035);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.006);
  g.gain.setValueAtTime(0.3 * vol, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(P.bass); o.start(t); o.stop(t + dur + 0.02);
  tone(P.bass, freq * 2, t, Math.min(dur, 0.15), { type: "square", vol: 0.035 * vol, cutoff: 900 });
}
function stab(root, tri, t, dur, vol = 0.03) { // a short plucky square chord
  for (const iv of tri) tone(P.chords, midi(root + 24 + iv), t, dur, { type: "square", vol, cutoff: 2600 });
}
// a synth record scratch: a quick band of noise dragged up then back
function scratch(t, STEP) {
  noise(P.fx, t, STEP * 1.2, { vol: 0.2, freq: 700, q: 3, sweepTo: 2600 });
  noise(P.fx, t + STEP * 1.2, STEP * 1.3, { vol: 0.16, freq: 2400, q: 3, sweepTo: 500 });
}
// an 808 that slides from one note to another
function slide808(from, to, t, dur) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + Math.min(dur * 0.6, 0.18));
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.006);
  g.gain.setValueAtTime(0.3, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(P.bass); o.start(t); o.stop(t + dur + 0.02);
}
const BOUNCE_KICKS = ["k......k..k.....", "k.......k.k.....", "k..k......k..k..", "k......k.k......"];
// the newer grooves (bounce, stomp, anthem): drums, bass and chords in one go
function battleGroove(role, i, s, lb, root, tri, t, STEP, R, blockEnd, roll) {
  const fill = blockEnd && s >= 12;
  if (role === "bounce") {
    // half time with a trap swing: kick pattern per bar, the clap on beat 3, triplet hat rolls
    const k = BOUNCE_KICKS[Math.floor(R(51) * BOUNCE_KICKS.length)];
    if (fill) roll(12, 0.16);
    else {
      if (k[s] === "k") punchKick(t);
      if (s === 8) { clap(t, 0.6); snare(t, 0.3, 0.95); }
      if (s === 15 && R(52) < 0.5) snare(t, 0.12, 1.4);
    }
    const trip = s % 4 === 0 && R(53 + s) < (s >= 8 ? 0.55 : 0.3);
    if (trip) for (let k2 = 0; k2 < 3; k2++) hat(t + (STEP * 4 / 3 / 2) * k2, 0.07 - k2 * 0.01); // triplet 32nds
    else if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.1 : 0.07);
    // the 808: long root, slides up to the octave and back
    if (s === 0) sub808(midi(root - 12), t, STEP * 6.5);
    if (s === 7) slide808(midi(root), midi(root - 12), t, STEP * 3);
    if (s === 10 && !fill) sub808(midi(root - 12 + 7), t, STEP * 2);
    if (s === 12 && !blockEnd) slide808(midi(root - 12 + 7), midi(root - 12 + 12), t, STEP * 3.5);
    // a warm pad, and a kalimba answering on the offbeats
    if (s === 0) for (const iv of tri) tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "sawtooth", vol: 0.012, attack: STEP * 3, cutoff: 1400 });
    if ((s === 3 || s === 6 || s === 11 || s === 14) && R(54 + s) < 0.7) kalimba(midi(root + 24 + tri[(s + lb) % 3] + (s > 8 ? 12 : 0)), t, 0.05);
    return;
  }
  if (role === "stomp") {
    // four on the floor, a clap on 2 and 4, off-beat open hats and bass
    if (fill) roll(12, 0.2);
    else {
      if (s % 4 === 0) punchKick(t, s === 0 ? 1 : 0.85);
      if (s === 4 || s === 12) clap(t, 0.6);
      if (s % 4 === 2) noise(P.hats, t, 0.12, { vol: 0.05, freq: 8000, q: 1 });
    }
    hat(t, s % 2 ? 0.05 : 0.08);
    if (s % 4 === 2 && !(blockEnd && s >= 14)) sub808(midi(root - 12 + (s === 14 ? 7 : 0)), t, STEP * 1.6, 0.9);
    // organ stabs on the offbeats, and a music box ticking up through the chord
    if (s % 4 === 2) for (const iv of tri) motifNote("organ", midi(root + 12 + iv), t, STEP * 1.2);
    if (s % 2 === 0 && s >= 8) motifNote("musicbox", midi(root + 12 + tri[(s - 8) / 2 % 3] + 12 * Math.floor((s - 8) / 6)), t, STEP);
    return;
  }
  // anthem: everyone in, full time
  if (s === 0) noise(P.fx, t, 0.6, { vol: 0.16, freq: 7000, q: 0.4 });
  if (fill) roll(12, 0.2);
  else {
    if (s === 0 || s === 6 || s === 8 || (s === 11 && R(55) < 0.5)) punchKick(t);
    if (s === 4 || s === 12) { clap(t, 0.6); snare(t, 0.35, 1); }
  }
  hat(t, s % 4 === 2 ? 0.11 : s % 2 ? 0.05 : 0.08);
  if (s % 4 === 0) supersaw(root, tri, t, STEP * 3.4, 0.02);
  if (s === 0) for (const iv of tri) vox(midi(root + 12 + iv), t, STEP * 16, "ah", 0.035, 0, STEP * 3);
  if (s % 2 === 0) motifNote("bell", midi(root + 12 + tri[(s / 2) % 3] + 12 * Math.floor(s / 6)), t, STEP * 1.5);
  const line = BATTLE_BASS[Math.floor(R(41) * BATTLE_BASS.length)], v = line[s];
  if (v !== null && !(blockEnd && s >= 14)) { let len = 1; while (s + len < 16 && len < 4 && line[s + len] === null) len++; sub808(midi(root - 12 + v), t, STEP * len * 0.92); }
}
function battleStep(T, i, t, STEP) {
  const N = songBars(T);
  const barNo = Math.floor(i / BAR), s = i % BAR, lb = barNo % N;
  const pass = editorTrack ? 0 : Math.floor(barNo / N) % songPasses(T);
  const [root, shape] = chordAt(T, barNo);
  const tri = shape.slice(0, 3);
  const R = (k) => rnd(barNo, k); // one choice per bar: different every bar, and every pass
  let role = (T.battle || BATTLE_ROLES)[lb] || "riff";
  if (surge && (role === "count" || role === "duet" || role === "rematch")) role = "riff";
  if (role === "count" && pass) role = "intro";
  const half = s < 8;
  const muse = role === "muse" || (role === "trade" && half); // whose turn it is to sing
  const blockEnd = lb % 4 === 3;
  const nextRole = (T.battle || BATTLE_ROLES)[(lb + 1) % N];

  // soft pad under everything (fuller in the breakdowns)
  const big = role === "duet" || role === "rematch";
  if (s === 0) for (const iv of tri) tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "triangle", vol: big ? 0.035 : 0.02, attack: STEP * 2 });
  const prev = (T.battle || BATTLE_ROLES)[(lb + N - 1) % N];
  if (s === 0 && role !== "count" && (lb % 4 === 0 || prev === "count") && role !== "rematch") noise(P.fx, t, 0.7, { vol: 0.2, freq: 7000, q: 0.4 }); // crash

  // ---- "three, two, one, go!" ----
  if (role === "count") {
    const CALL = { 0: ["ee", 0], 4: ["oo", 0], 8: ["ah", 0], 12: ["oh", 12] }; // three, two, one... go!
    if (CALL[s]) {
      const [v, up] = CALL[s];
      voiceNote(midi(T.roots[0] + 12 + tri[s === 12 ? 0 : 2] + up), t, STEP * (s === 12 ? 4 : 2.5), v, s === 12 ? 0.15 : 0.12);
      tone(P.fx, midi(T.roots[0] + 36 + (s === 12 ? 12 : 7)), t, 0.09, { type: "square", vol: 0.04 }); // a blip on each count
    }
    if (s % 4 === 0) punchKick(t, s === 12 ? 0.95 : 0.6);
    if (s % 2 === 0) hat(t, 0.06);
    if (s === 12) noise(P.fx, t, STEP * 4, { vol: 0.18, freq: 400, q: 1, sweepTo: 8000 });
    return;
  }

  const roll = (from, n0 = 0.18) => { const n = s >= from + 2 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, n0 + (s - from) * 0.06, 1 + (s - from) * 0.07); };
  // a new groove starts with a record scratch
  if (s === 0 && prev !== role && ["rush", "bounce", "stomp", "anthem"].includes(role)) scratch(t, STEP);
  if (role === "bounce" || role === "stomp" || role === "anthem") return battleGroove(role, i, s, lb, root, tri, t, STEP, R, blockEnd, roll);
  // ---- drums ----
  if (role === "duet") {
    // half time: a big backbeat, and room for the voices
    if (s === 0 || (s === 10 && R(31) < 0.6)) punchKick(t);
    if (s === 8) { clap(t, 0.6); snare(t, 0.35, 0.9); }
    if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.1 : 0.06);
    if (blockEnd && s >= 12) roll(12, 0.15);
  } else if (role === "rematch") {
    // the breakdown: a heartbeat kick, finger snaps, a shaker, then a riser and a roll back in
    if (s === 0 || (s === 10 && lb % 2)) punchKick(t, 0.7);
    if (s === 4 || s === 12) noise(P.snare, t, 0.07, { vol: 0.14, freq: 2200, q: 1.2 });
    noise(P.hats, t, 0.03, { vol: s % 4 === 2 ? 0.045 : 0.022, freq: 7500, q: 3 });
    if (nextRole !== "rematch" && s === 0) noise(P.fx, t, STEP * 16, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
    if (nextRole !== "rematch" && s >= 8) roll(8, 0.1);
  } else if (role === "hey" && s >= 12) {
    // the beat drops out for a beat: a sung "hey!" hands the mic back
    if (s === 12) voiceNote(midi(root + 24 + tri[2]), t, STEP * 2, "ee", 0.13);
    if (s === 14) clap(t, 0.5);
  } else if (blockEnd && s >= 12) {
    roll(12, role === "final" ? 0.22 : 0.18); // a roll that pitches up into the next phrase
    if ((role === "final" || nextRole === "count") && s === 12) noise(P.fx, t, STEP * 4, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
  } else {
    const kicks = lb % 4 === 0 ? BATTLE_KICKS[0] : BATTLE_KICKS[Math.floor(R(21) * BATTLE_KICKS.length)];
    const rush = role === "rush";
    if (kicks[s] === "k") punchKick(t);
    if (s === 4 || s === 12) { clap(t, 0.55); snare(t, 0.3, 1.05); }
    else if (rush && rnd(i, 22) < 0.22) { snare(t, 0.3, 1.2); snare(t + STEP / 2, 0.24, 1.35); } // breakcore stutters
    else if (rush && s % 2 === 1 && rnd(i, 23) < 0.3) snare(t, 0.4, 0.75 + rnd(i, 27) * 0.5); // pitched snare edits
    else if (s % 2 === 1 && rnd(i, 24) < 0.12) snare(t, 0.1, 1.4); // ghost
    // hats: 16ths with accents; busier when the Muse is singing, with 32nd rolls now and then
    const hroll = (muse && s % 8 >= 4 && R(25 + (half ? 0 : 1)) < 0.6) || (s === 14 && R(26) < 0.3);
    if (hroll) { hat(t, 0.08); hat(t + STEP / 2, 0.06); }
    else if (muse || rush || s % 2 === 0 || role === "final") hat(t, s % 4 === 2 ? 0.12 : s % 2 ? 0.05 : 0.08);
    if (s % 4 === 2 && !muse && (role === "mongo" || role === "hey" || role === "final" || role === "trade")) noise(P.hats, t, 0.12, { vol: 0.035, freq: 8000, q: 1 }); // open hat
  }

  // ---- bass ----
  const handover = role === "hey" && s >= 12;
  if (role === "duet") {
    if (s === 0 || s === 10) sub808(midi(root - 12 + (s === 10 ? 7 : 0)), t, STEP * (s === 0 ? 9.5 : 5.5));
  } else if (role === "rematch") {
    if (s === 0) sub808(midi(root - 12), t, STEP * 7, 0.8);
    if (s === 10 && lb % 2) sub808(midi(root - 12 + 7), t, STEP * 5, 0.7);
  } else if (!handover && !(blockEnd && s >= 14)) {
    const line = BATTLE_BASS[Math.floor(R(41) * BATTLE_BASS.length)];
    const v = line[s];
    if (v !== null) { let len = 1; while (s + len < 16 && len < 4 && line[s + len] === null) len++; sub808(midi(root - 12 + v), t, STEP * len * 0.92); }
  }

  // ---- chords: who's singing decides the stabs ----
  if (role === "duet") {
    if (s === 0) supersaw(root, tri, t, STEP * 15, 0.017);
    if (s % 2 === 0) { const k = s / 2 + (lb % 2) * 8; motifNote("harp", midi(root + 12 + tri[k % 3] + 12 * (Math.floor(k / 3) % 2)), t, STEP * 2); }
  } else if (role === "rematch") {
    // a steel-pan arpeggio climbing through the chord, and a soft "oo" choir
    if (s % 2 === 0) { const k = s / 2; motifNote("pan", midi(root + 12 + tri[k % 3] + 12 * Math.floor(k / 3)), t, STEP * 1.6); }
    if (s === 0) for (const iv of tri) vox(midi(root + 12 + iv), t, STEP * 16, "oo", 0.03, 0, STEP * 5);
  } else if (role === "rush") {
    if (s === 0 || s === 3 || s === 6 || s === 10) supersaw(root, tri, t, STEP * 1.2, 0.019); // dotted stabs
  } else if (!handover) {
    if (muse) { if (s % 4 === 2) stab(root, tri, t, STEP * 0.9, 0.028); } // off-beat, needling
    else if (role === "trade" ? s === 8 || s === 11 || s === 14 : s === 0 || s === 3 || s === 6 || s === 10 || (s === 13 && !blockEnd)) stab(root, tri, t, STEP * 1.2, 0.032);
    if (role === "intro" && s >= 8 && s % 2 === 0) tone(P.lead, midi(root + 24 + tri[(s - 8) / 2 % 3] + 12 * Math.floor((s - 8) / 6)), t, STEP * 0.8, { type: "square", vol: 0.045 }); // arrows into the riff
  }
}

// ---- Boss fights: songs of 32-64 bars (track.bars) with a chord per bar (track.prog) ----
// Act I's Overseer battle uses "alarm", "march", "assault" and "glitch"; Act II's Oracle battle uses
// "oracle" and "ascend" (plus "smog" and "foundry"). Each one looks at where it sits in the song,
// so the same section can open quietly at the start and come back harder later on.

// track.risers: bars (0-based) whose second half winds up into the next bar: a riser and a snare roll.
function riserStep(T, i, t, STEP) {
  const lb = Math.floor(i / BAR) % songBars(T), s = i % BAR;
  if (!T.risers.includes(lb) || s < 8) return;
  if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
  if (s >= 12) { const n = s >= 14 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.14 + (s - 12) * 0.06, 1 + (s - 12) * 0.08); }
}

// "alarm": the boss is coming. A dark detuned pad opening up, a sub, a two-tone siren, data ticks
// and glitchy bleeps. At the top of the song only a heartbeat kick; later in the song the full kick
// pounds every beat. Its last bar winds up into the fight.
function alarmStep(T, i, s, barNo, root, shape, t, STEP) {
  const lb = barNo % songBars(T), k = lb % 4, built = lb >= 4, tri = shape.slice(0, 3);
  if (s === 0) {
    tri.forEach((iv, n) => tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "sawtooth", vol: 0.02, attack: STEP * 4, cutoff: 500 + k * 350, detune: n % 2 ? 10 : -10 }));
    tone(P.bass, midi(root - 12), t, STEP * 15, { type: "sine", vol: 0.32, attack: STEP });
  }
  // the siren: the root up to the fifth and back, on the first and third bars
  if (k % 2 === 0 && (s === 0 || s === 8)) tone(P.fx, midi(root + 24 + (s ? 7 : 0)), t, STEP * 8, { type: "sawtooth", vol: 0.028, slideTo: midi(root + 24 + (s ? 0 : 7)), cutoff: 2200 });
  noise(P.hats, t, 0.02, { vol: s % 4 === 0 ? 0.07 : 0.032, freq: 8200, q: 4 }); // data ticks
  if (rnd(i, 61) < 0.16) tone(P.fx, midi(root + 36 + shape[Math.floor(rnd(i, 62) * shape.length)]), t, STEP * 0.5, { type: "square", vol: 0.022 }); // bleeps
  if (built) {
    if (s % 4 === 0) kick(t, 0.85);
    if (s === 4 || s === 12) snare(t, k === 3 ? 0.2 : 0.38, 0.95);
    if (s % 4 === 2) noise(P.hats, t, 0.09, { vol: 0.05, freq: 7000, q: 1 });
  } else if (k >= 1 && (s === 0 || s === 3 || (k === 2 && s === 8))) tone(P.kick, 70, t, 0.25, { type: "sine", vol: s ? 0.2 : 0.3, slideTo: 40 });
  if (k === 2 && s === 0) choir(root, tri, t, STEP * 16, "oo", 0.026);
  if (k === 3) { // into the fight: a riser, a voice sweeping up and a snare roll that speeds up
    if (s === 0) noise(P.fx, t, STEP * 16, { vol: 0.22, freq: 300, q: 1.1, sweepTo: 9000 });
    if (s === 8) vox(midi(root + 12 + tri[0]), t, STEP * 8, "ah", 0.08, midi(root + 24 + tri[0]), STEP * 4);
    if (s >= 8) { const n = s >= 14 ? 4 : s >= 12 ? 2 : 1; for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.16 + (s - 8) * 0.04, 1 + (s - 8) * 0.07); }
  }
}

// "assault": the boss fight at full tilt. Breakcore cut up fresh every bar (the track's breaks with
// swapped-in halves, stutters, ghost fills), a reese bass in new cells each half bar, dotted
// supersaw stabs in a new rhythm each bar, "ah/ee" chops in the gaps. Every 8th bar the beat chokes
// for a moment under a shout; every phrase ends in a roll. The song's last block runs hottest.
const ASSAULT_HALVES = ["k.s..ks.", "k..ks.s.", "ks.gk.s.", "k.k.s.gs", "k..gs.ks", ".ks.k.ss", "k.s.s.ks", "kk.s..s."];
const STAB_RHYTHMS = ["x..x..x...x..x..", "x.x...x.x...x.x.", "x..x..x.x..x..x.", "x...x..x..x.x...", "x..x...x.x..x..."];
function assaultStep(T, i, s, barNo, root, shape, t, STEP) {
  const L = songBars(T), lb = barNo % L, k = lb % 4, tri = shape.slice(0, 3);
  const R = (q) => rnd(barNo, q), half = s < 8 ? 0 : 1, hs = s % 8;
  const hot = lb >= L - 4 || surge ? 1 : 0.65;
  const choke = lb % 8 === 7 && s >= 8 && s < 12;
  if (s === 0 && k === 0) noise(P.fx, t, 0.7, { vol: 0.2, freq: 7000, q: 0.4 }); // crash
  if (choke) {
    if (s === 8) { vox(midi(root + 24 + tri[2]), t, STEP * 3.5, "ah", 0.12); noise(P.fx, t, STEP * 4, { vol: 0.12, freq: 600, q: 0.8, sweepTo: 7000 }); }
  } else if (k === 3 && s >= 12) {
    const n = s >= 14 ? 4 : 2;
    for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.22 + (s - 12) * 0.05, 1 + (s - 12) * 0.08);
  } else {
    const swap = R(20 + half) < 0.55 ? ASSAULT_HALVES[Math.floor(R(22 + half) * ASSAULT_HALVES.length)] : null;
    const hit = s === 0 ? "k" : swap ? swap[hs] : T.breaks[barNo % 2][s];
    const stut = rnd(i, 23) < 0.09 * hot, fill = rnd(i, 24) < 0.22 * hot;
    if (hit === "k") kick(t, 0.9);
    else if (hit === "s") { snare(t, 0.55, s % 8 === 4 ? 1 : 0.95 + rnd(i, 25) * 0.3); if (stut) snare(t + STEP / 2, 0.34, 1.25); }
    else if (hit === "g") snare(t, 0.2, 1.4);
    else if (stut) { snare(t, 0.3, 1.2); snare(t + STEP / 2, 0.26, 1.35); }
    else if (fill) snare(t, 0.1 + rnd(i, 26) * 0.1, 1.3 + rnd(i, 27) * 0.3);
    if (surge && s % 4 === 0 && hit !== "k") kick(t, 0.75);
  }
  if (!choke) {
    hat(t, s % 4 === 2 ? 0.13 : s % 2 ? 0.06 : 0.09);
    if (hot === 1 && s % 4 === 2) noise(P.hats, t, 0.12, { vol: 0.035, freq: 8000, q: 1 }); // open hat when it's hottest
    const cell = SMOG_BASS[Math.floor(R(31 + half) * SMOG_BASS.length)], v = cell[hs];
    if (v !== null) { let len = 1; while (hs + len < 8 && len < 3 && cell[hs + len] === null) len++; reese(midi(root - 12 + v), t, STEP * len * 0.92); }
    if (STAB_RHYTHMS[Math.floor(R(33) * STAB_RHYTHMS.length)][s] === "x") supersaw(root, tri, t, STEP * 1.3, 0.019);
  }
  // formant chops answering in the gaps (synth vowels, no real voices)
  if (T.vocals && !choke && s % 4 === 3 && rnd(i, 34) < 0.3) vox(midi(root + 24 + tri[Math.floor(rnd(i, 35) * 3)]), t, STEP * 0.8, ["ah", "ee", "oh"][Math.floor(rnd(i, 36) * 3)], 0.08);
}

// "glitch": a stuck record. Each half bar repeats a slice of the break (1, 2 or 4 steps long),
// creeping up in pitch, with stuttering formant chops on chord tones and a sub that retriggers on
// the slices. The last bar of the block rolls faster and faster into what comes next.
function glitchStep(T, i, s, barNo, root, shape, t, STEP) {
  const k = barNo % 4, tri = shape.slice(0, 3);
  const half = s < 8 ? 0 : 1, hs = s % 8;
  const slice = [1, 2, 2, 4][Math.floor(rnd(barNo * 2 + half, 70) * 4)];
  const rep = Math.floor(hs / slice), first = hs % slice === 0;
  const src = T.breaks[barNo % 2][half * 8 + (hs % slice)];
  const lift = 1 + rep * 0.05;
  if (s === 0) supersaw(root, tri, t, STEP * 2.5, 0.02);
  if (s === 0 && k === 0) noise(P.fx, t, 0.5, { vol: 0.18, freq: 7000, q: 0.4 });
  if (k === 3 && s >= 8) {
    const n = s >= 14 ? 3 : s >= 12 ? 2 : 1; // the stutter speeds up into the next part, gently
    for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.11 + (s - 8) * 0.018, 1 + (s - 8) * 0.07);
    if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.11, freq: 400, q: 1, sweepTo: 9000 });
  } else {
    // a kick slice only booms on its first hit; its repeats turn into light ticks, so the stuck
    // record never becomes a row of low thumps
    if (s === 0 || (src === "k" && rep === 0)) kick(t, 0.85);
    else if (src === "k") snare(t, 0.12, 1.4 + rep * 0.05);
    else if (src === "s") snare(t, 0.5, lift);
    else if (src === "g") snare(t, 0.22, 1.4 * lift);
    else if (first) snare(t, 0.12, 1.5);
    hat(t, first ? 0.1 : 0.05);
  }
  // stuttering chops: the same vowel retriggered on each slice
  if (first || slice === 4 && hs % 2 === 0) {
    const n = tri[Math.floor(rnd(barNo * 2 + half, 71) * 3)];
    vox(midi(root + 24 + n), t, STEP * Math.min(slice, 2) * 0.8, ["ah", "ee", "oh", "ee"][rep % 4], 0.09);
  }
  if (first && hs % 4 === 0 && rnd(i, 72) < 0.8) reese(midi(root - 12 + (rep % 2 ? 12 : 0)), t, STEP * 3.6);
  if (s % 2 === 1 && rnd(i, 73) < 0.25) tone(P.fx, midi(root + 36 + shape[Math.floor(rnd(i, 74) * shape.length)]), t, STEP * 0.4, { type: "square", vol: 0.02 }); // bit bleeps
}

// ---- Grit: overdriven, industrial voices (the Oracle's battle) ----
// Oscillators pushed hard through a waveshaper and a closing low-pass, like an amp turned all the
// way up in a factory. All pitched voices stay on chord tones or the written notes, so in key.
const gritCurves = {};
function gritCurve(drive, steps = 0) {
  const key = drive + ":" + steps;
  if (gritCurves[key]) return gritCurves[key];
  const n = 2049, c = new Float32Array(n); // odd length: silence maps exactly to 0 (no DC)
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    let y = Math.tanh(x * drive) + 0.12 * Math.tanh(x * drive * 3); // hard clip with a little extra snarl
    if (steps) y = Math.round(y * steps) / steps; // crunch: a few bits only
    c[i] = y / 1.12;
  }
  return (gritCurves[key] = c);
}
function driven(bus, freqs, t, dur, { type = "sawtooth", vol = 0.05, drive = 8, steps = 0, cutoff = 2600, q = 1.2, attack = 0.004, detune = 9, scoop = 0, tail = 0.8 } = {}) {
  const pre = ac.createGain(); pre.gain.value = 0.55 / Math.sqrt(freqs.length);
  const sh = ac.createWaveShaper(); sh.curve = gritCurve(drive, steps); sh.oversample = "2x";
  const f = ac.createBiquadFilter(); f.type = "lowpass"; f.Q.value = q;
  f.frequency.setValueAtTime(cutoff * 1.8, t); f.frequency.exponentialRampToValueAtTime(cutoff, t + Math.min(dur, 0.2));
  const g = ac.createGain(); g.gain.value = 0; // silent until the note starts
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + dur * tail); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const fr of freqs) for (const det of [-detune, detune]) {
    const o = ac.createOscillator(); o.type = type; o.detune.value = det;
    if (scoop) { o.frequency.setValueAtTime(fr * Math.pow(2, -scoop / 12), t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.06); } // a guitarist's bend up into the note
    else o.frequency.value = fr;
    o.connect(pre); o.start(t); o.stop(t + dur + 0.03);
  }
  pre.connect(sh); sh.connect(f); f.connect(g); g.connect(bus);
}
// Distorted power chord (root, fifth, octave): "x" a palm-muted chug, "X" an open chord left ringing.
function chug(root, t, dur, open, vol = 1) {
  const fr = [midi(root - 12), midi(root - 5), midi(root)];
  if (open) driven(P.chords, fr, t, dur, { vol: 0.17 * vol, drive: 9, cutoff: 2300, detune: 7, tail: 0.6 });
  else driven(P.chords, fr, t, dur, { vol: 0.19 * vol, drive: 11, cutoff: 750, q: 2.5, detune: 5, tail: 0.3 });
}
// Fuzz lead: a screaming, overdriven saw that scoops up into each note.
function fuzzNote(freq, t, dur, bus = P.lead) {
  driven(bus, [freq], t, dur, { vol: 0.13, drive: 6, cutoff: 3200, q: 2, detune: 8, scoop: 1, tail: 0.85 });
  tone(bus, freq / 2, t, dur, { type: "square", vol: 0.03, attack: 0.01, cutoff: 900 }); // body
}
// Steam whistle, played as a tune: a pure, slightly wavering whistle that scoops up into each note,
// a breathy fifth above it and the hiss of the steam pushing through.
function steamWhistle(freq, t, dur, bus = P.lead) {
  const d = Math.max(dur, 0.12);
  vibTone(bus, freq, t, d, { type: "sine", vol: 0.1, attack: 0.04, rate: 6.5, depth: 12 });
  tone(bus, freq * 0.96, t, 0.07, { type: "sine", vol: 0.05, slideTo: freq }); // the scoop
  vibTone(bus, freq * 1.5, t, d * 0.9, { type: "sine", vol: 0.022, attack: 0.06, rate: 6.5, depth: 12 });
  vibTone(bus, freq * 2, t, d * 0.8, { type: "triangle", vol: 0.012, attack: 0.05, rate: 6.5, depth: 12 });
  noise(bus, t, d, { vol: 0.05, freq: Math.min(9000, freq * 1.3), q: 9 });
  noise(bus, t, 0.08, { vol: 0.06, freq: 5000, q: 0.6 }); // the valve opening
}
// Grind organ: the cathedral's pipes through a blown amp, with a crunchy low octave.
function grindOrgan(freq, t, dur, bus = P.lead) {
  driven(bus, [freq, freq * 2], t, dur, { type: "square", vol: 0.075, drive: 4, cutoff: 2000, attack: 0.03, detune: 12, tail: 0.85 });
  driven(bus, [freq / 2], t, dur, { type: "sawtooth", vol: 0.045, drive: 5, steps: 6, cutoff: 900, attack: 0.03, detune: 4, tail: 0.85 });
}
// Sheet metal and chains: a struck plate (inharmonic partials) and a short rattle.
function metalHit(t, vol = 1) {
  for (const [f, v] of [[317, 0.045], [529, 0.036], [861, 0.03], [1377, 0.021], [2213, 0.015]]) tone(P.fx, f, t, 0.35, { type: "square", vol: v * vol, cutoff: 3000 });
  noise(P.fx, t, 0.09, { vol: 0.3 * vol, freq: 3800, q: 2.5 });
}
function chainRattle(t, STEP, vol = 1) {
  for (let q = 0; q < 5; q++) noise(P.fx, t + q * STEP * 0.33 * (1 + q * 0.12), 0.03, { vol: (0.13 - q * 0.02) * vol, freq: 5200 + q * 400, q: 3 });
}
// A distorted kick layer that thumps under the clean one.
function dirtKick(t, vol = 1) { driven(P.kick, [110], t, 0.18, { type: "sine", vol: 0.16 * vol, drive: 7, cutoff: 1800, detune: 0, tail: 0.2 }); }
// A crunchy, bit-reduced snare layer.
function crushSnare(t, vol = 1) {
  noise(P.snare, t, 0.12, { vol: 0.1 * vol, freq: 1600, q: 0.5 });
  driven(P.snare, [185], t, 0.09, { type: "square", vol: 0.05 * vol, drive: 10, steps: 4, cutoff: 4000, detune: 30, tail: 0.2 });
}
// Factory work, scattered: steam whistles of different sizes (pitched on chord tones, so in key),
// pistons, a ratchet winding, hammers on a far-off line, steam venting. Deterministic per step.
function whistle(freq, t, dur, vol = 0.05) {
  tone(P.fx, freq * 0.97, t, dur, { type: "sine", vol, attack: 0.05, slideTo: freq });
  tone(P.fx, freq * 1.5, t, dur * 0.9, { type: "sine", vol: vol * 0.35, attack: 0.06, slideTo: freq * 1.5 * 1.01 });
  noise(P.fx, t, dur, { vol: vol * 0.9, freq: Math.min(9000, freq * 1.2), q: 8 }); // the steam through it
}
function factoryStep(T, i, s, bar, root, shape, t, STEP, dens) {
  const r = (k) => rnd(i, k);
  if ((s === 6 || s === 14) && r(111) < 0.22 * dens) { // a whistle, short toot or long blast
    const n = shape[Math.floor(r(112) * 3)], f = midi(root + (r(113) < 0.5 ? 24 : 36) + n);
    if (r(114) < 0.5) { whistle(f, t, STEP * 1.2, 0.16); whistle(f, t + STEP * 2, STEP * 1.2, 0.144); } else whistle(f, t, STEP * 5, 0.176);
  }
  if (s % 2 === 0 && r(115) < 0.12 * dens) { // piston: a chuff and a thud
    noise(P.fx, t, 0.07, { vol: 0.4, freq: 1400, q: 1.2, sweepTo: 600 }); tone(P.fx, 95, t, 0.09, { type: "triangle", vol: 0.44, slideTo: 60 });
  }
  if (s === 2 && r(116) < 0.12 * dens) for (let q = 0; q < 6; q++) noise(P.fx, t + q * STEP * 0.25, 0.012, { vol: 0.32, freq: 3000 + q * 250, q: 6 }); // a ratchet winding
  if (s % 4 === 1 && r(117) < 0.1 * dens) { const h = t + STEP * 0.5; tone(P.fx, 1900, h, 0.12, { type: "square", vol: 0.08, cutoff: 2600 }); noise(P.fx, h, 0.03, { vol: 0.36, freq: 2600, q: 3 }); } // a hammer down the line
  if (s === 10 && r(118) < 0.1 * dens) noise(P.fx, t, STEP * 5, { vol: 0.26, freq: 6000, q: 0.4, sweepTo: 1800 }); // steam venting
}
// track.grit = { chug: [{ from, to, r: [16-step rhythms, one per bar in turn] }], metal: [[from, to]],
//   factory: [[from, to, density]] }
// Loop bars, 0-based. In a rhythm, "x" is a palm-muted chug, "X" an open ring with a dirty kick.
function gritStep(T, i, t, STEP) {
  const G = T.grit, L = songBars(T), bar = Math.floor(i / BAR) % L, s = i % BAR;
  const [root] = chordAt(T, bar);
  for (const c of G.chug || []) {
    if (bar < c.from || bar > c.to) continue;
    const r = c.r[(bar - c.from) % c.r.length], h = r[s];
    if (h !== "x" && h !== "X") continue;
    let len = 1; while (s + len < 16 && r[s + len] === "." && len < 6) len++;
    if (h === "X") { chug(root, t, STEP * len * 0.98, true, c.vol); dirtKick(t, 0.8); } else chug(root, t, STEP * Math.min(len, 1.5) * 0.9, false, c.vol);
  }
  const [, shape] = chordAt(T, bar);
  for (const [from, to, d = 1] of G.factory || []) if (bar >= from && bar <= to) factoryStep(T, i, s, bar, root, shape, t, STEP, d);
  for (const [from, to, v = 1] of G.metal || []) {
    if (bar < from || bar > to) continue;
    if (s === 0 && bar % 4 === 0) chainRattle(t, STEP, v);
    if ((s === 4 || s === 12) && rnd(i, 101) < 0.55) metalHit(t, 0.7 * v);
    if (s % 4 === 3 && rnd(i, 102) < 0.18) metalHit(t + STEP * 0.5, 0.35 * v);
    if (s === 8) crushSnare(t, v);
  }
}

// "march": the Overseer's army on the move, before the breakcore. A straight, heavy beat (a kick on
// every beat, claps on two and four, open hats on the offbeats), an octave bass that rolls in a new
// cell each bar and pumping supersaw stabs on the offbeats. It grows over its run of blocks: the
// first block is only kick, an offbeat bass and a filtered pad opening up; the next adds the stabs and 16th
// ticks; the last adds formant "hey" shouts and ghost claps. The last bar before a different section
// winds up with a riser and a roll.
const MARCH_BASS = [ // one bar of 8ths: semitones from the root (roots, fifths and octaves, always in key)
  [0, 12, 0, 12, 0, 12, 7, 12], [0, 0, 12, 0, 7, 0, 12, 7], [0, 12, 7, 12, 0, 12, 7, 0], [0, 7, 12, 7, 0, 7, 12, 19],
];
function marchStep(T, i, s, barNo, root, shape, t, STEP) {
  const L = songBars(T), lb = barNo % L, k = lb % 4, blk = Math.floor(lb / 4), tri = shape.slice(0, 3);
  let run = 0; // how many march blocks came straight before this one
  while (run < 3 && T.sections[(blk - run - 1 + T.sections.length) % T.sections.length] === "march" && blk - run - 1 >= 0) run++;
  const lvl = surge ? 2 : Math.min(2, run);
  const windup = k === 3 && T.sections[(blk + 1) % T.sections.length] !== "march";
  const roll = windup && s >= 8;
  // drums
  if (s % 4 === 0 && !(roll && s >= 12)) kick(t, lvl ? 0.95 : 0.75);
  if ((s === 4 || s === 12) && !roll) { snare(t, lvl ? 0.42 : 0.32, 0.9); noise(P.hats, t, 0.06, { vol: 0.05, freq: 1800, q: 0.8 }); }
  if (s % 4 === 2) noise(P.hats, t, 0.11, { vol: lvl ? 0.06 : 0.045, freq: 7500, q: 1 }); // open hat on the offbeat
  if (lvl >= 1 && s % 2 === 1) noise(P.hats, t, 0.02, { vol: 0.03, freq: 9000, q: 3 }); // 16th ticks
  if (lvl >= 2 && !roll && rnd(i, 81) < 0.18 && s % 4 !== 0) snare(t, 0.1, 1.35); // ghost claps
  if (s === 0 && k === 0) noise(P.fx, t, 0.6, { vol: lvl ? 0.16 : 0.1, freq: 7000, q: 0.4 }); // crash
  if (roll) { // into the next part: a roll that speeds up and a riser
    const n = s >= 14 ? 4 : s >= 12 ? 2 : 1;
    for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.16 + (s - 8) * 0.04, 1 + (s - 8) * 0.07);
  }
  if (windup && s === 0) noise(P.fx, t, STEP * 16, { vol: 0.2, freq: 300, q: 1.1, sweepTo: 9000 });
  else if (!windup && k === 3 && lvl >= 1 && s >= 14) snare(t, 0.22, 1.1); // a little pickup each phrase
  // bass: 8ths in a new cell each bar, ducking under the kick (only the offbeats in the first block)
  if (s % 2 === 0 && (lvl >= 1 || s % 4 === 2)) {
    const cell = MARCH_BASS[Math.floor(rnd(barNo, 82) * MARCH_BASS.length)], v = cell[s / 2];
    reese(midi(root - 12 + v), t + (s % 4 === 0 ? STEP * 0.15 : 0), STEP * (s % 4 === 0 ? 1.4 : 1.7));
  }
  // chords: a filtered pad opening up in the first block, then pumping offbeat stabs
  if (lvl === 0) {
    if (s === 0) tri.forEach((iv, n) => tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "sawtooth", vol: 0.02, attack: STEP * 2, cutoff: 700 + k * 450, detune: n % 2 ? 9 : -9 }));
  } else if (s % 4 === 2 || (lvl >= 2 && s === 15)) supersaw(root, tri, t, STEP * 1.4, 0.018);
  // the Overseer's shouts: formant "hey!" chops (synth vowels, no real voices)
  if (T.vocals && lvl >= 2 && (s === 6 || (k % 2 && s === 14))) vox(midi(root + 12 + tri[s === 6 ? 2 : 1]), t, STEP * 1.2, s === 6 ? "ah" : "ee", 0.09);
}

// "oracle": the Oracle's cathedral. A wheezing pipe organ and a formant choir ("oo" while she is
// still a voice in the smog, "ah" once the drums land), a long reese under them, and huge half-time
// drums: kick, a snare doubled by the anvil, toms rolling down at the end of each phrase. At the very
// top of the song there are no drums yet, only timpani-like booms. The song's last bar falls away to
// organ and crackle so it loops back cleanly.
function oracleStep(T, i, s, barNo, root, shape, t, STEP) {
  const L = songBars(T), lb = barNo % L, k = lb % 4, tri = shape.slice(0, 3);
  const intro = lb < 4 && !surge, end = lb === L - 1 && s >= 8;
  if (s === 0) {
    tri.forEach((iv) => {
      tone(P.chords, midi(root + 12 + iv), t, STEP * 16, { type: "sawtooth", vol: 0.02, attack: STEP * 2, cutoff: 1300, detune: 12 });
      tone(P.chords, midi(root + iv), t, STEP * 16, { type: "square", vol: 0.012, attack: STEP * 2, cutoff: 650 });
    });
    choir(root, tri, t, STEP * 16, intro ? "oo" : "ah", intro ? 0.03 : 0.036);
  }
  if (intro) {
    if (s === 0 || (k >= 2 && s === 8)) { tone(P.kick, 62, t, 0.6, { type: "sine", vol: 0.42, slideTo: 38 }); dirtKick(t, 0.5); } // timpani boom, blown out
    if (s === 0 && k % 2 === 1) metalHit(t + STEP * 6, 0.35); // a distant plate struck somewhere in the foundry
    if (s === 0) tone(P.bass, midi(root - 12), t, STEP * 15, { type: "sine", vol: 0.3, attack: STEP * 2 });
    if (k === 3 && s >= 8) { // into the drums
      if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.2, freq: 300, q: 1, sweepTo: 9000 });
      const n = s >= 14 ? 4 : s >= 12 ? 2 : 1; for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.14 + (s - 8) * 0.04, 0.9 + (s - 8) * 0.05);
    }
    if (s % 4 === 2) noise(P.hats, t, 0.015, { vol: 0.05, freq: 5200, q: 8 }); // the clock ticks
    return;
  }
  if (end) { if (s === 8) noise(P.fx, t, STEP * 8, { vol: 0.06, freq: 2000, q: 0.5, sweepTo: 600 }); return; }
  if (s === 0 && k === 0) { noise(P.fx, t, 1, { vol: 0.2, freq: 6000, q: 0.4 }); anvilHit(t, 0.5); }
  // bass: the root held, pushed to the fifth late in the bar
  if (s === 0) reese(midi(root - 12), t, STEP * 9.5);
  if (s === 10) reese(midi(root - 12 + 7), t, STEP * 2.6);
  if (s === 13) reese(midi(root - 12), t, STEP * 2.6);
  // half-time drums
  if (k === 3 && s >= 12) { // a tom run down into the next phrase
    const f = [196, 165, 131, 110][s - 12];
    tone(P.snare, f, t, 0.22, { type: "triangle", vol: 0.34, slideTo: f * 0.6 }); snare(t, 0.12 + (s - 12) * 0.05, 0.8);
  } else {
    if (s === 0 || s === 6 || (s === 11 && rnd(barNo, 81) < 0.5) || (s === 14 && rnd(barNo, 82) < 0.3)) { kick(t, 0.95); dirtKick(t, 0.7); }
    if (s === 8) { snare(t, 0.65, 0.85); anvilHit(t, 0.45); crushSnare(t, 0.8); }
    else if (s % 2 === 1 && rnd(i, 83) < 0.28) snare(t, 0.09 + rnd(i, 84) * 0.08, 1.3);
    if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.1 : 0.05);
  }
  // prophecy glints: gear bells high above, now and then
  if ((s === 4 || s === 12) && rnd(i, 85) < 0.45) gearBell(midi(root + 36 + tri[Math.floor(rnd(i, 86) * 3)]), t, STEP * 4, 0.03, { ratio: 3, depth: 1.4 });
}

// "ascend": the Muses join the Grove. The Act I band breaks through the smog: pumping supersaws,
// a driving breakbeat cut up fresh every bar, an octave-bouncing reese, an "ah" choir, formant
// chops in the gaps and bright bells climbing at the end of each phrase. Steam still hisses under it.
function ascendStep(T, i, s, barNo, root, shape, t, STEP) {
  const k = barNo % 4, tri = shape.slice(0, 3), R = (q) => rnd(barNo, q);
  if (s === 0 && k === 0) noise(P.fx, t, 0.8, { vol: 0.2, freq: 7000, q: 0.4 });
  if (s === 0) choir(root, tri, t, STEP * 16, "ah", 0.032);
  if (s % 4 === 0) supersaw(root, tri, t, STEP * 3.4, 0.017);
  if (k === 3 && s >= 12) {
    const n = s >= 14 ? 4 : 2; for (let q = 0; q < n; q++) snare(t + (STEP / n) * q, 0.22 + (s - 12) * 0.05, 1 + (s - 12) * 0.08);
  } else {
    const swap = s >= 8 && R(91) < 0.5 ? SUN_HALVES[Math.floor(R(92) * SUN_HALVES.length)] : null;
    const hit = s === 0 ? "k" : swap ? swap[s - 8] : T.breaks[barNo % 2][s];
    if (hit === "k") kick(t, 0.9);
    else if (hit === "s") { snare(t, 0.55, 1); if (rnd(i, 93) < 0.08) snare(t + STEP / 2, 0.3, 1.25); }
    else if (hit === "g") snare(t, 0.2, 1.4);
    else if (rnd(i, 94) < 0.18) snare(t, 0.1, 1.35);
    if (s % 4 === 0 && hit !== "k") kick(t, 0.6); // four on the floor underneath: the march of the Muses
  }
  hat(t, s % 4 === 2 ? 0.13 : s % 2 ? 0.06 : 0.09);
  const BOUNCE = [0, null, 12, null, 0, null, 12, 7, 0, null, 12, null, 0, 7, 12, null];
  if (BOUNCE[s] !== null) reese(midi(root - 12 + BOUNCE[s]), t, STEP * (BOUNCE[s + 1] === null ? 1.8 : 0.9));
  if (s % 4 === 3 && rnd(i, 95) < 0.3) vox(midi(root + 24 + tri[Math.floor(rnd(i, 96) * 3)]), t, STEP * 0.8, ["ah", "oh", "ee"][Math.floor(rnd(i, 97) * 3)], 0.075);
  if (k === 3 && s < 12 && s % 2 === 0) motifNote("bell", midi(root + 12 + tri[(s / 2) % 3] + 12 * Math.floor(s / 6)), t, STEP * 1.5);
  if (s === 0 && barNo % 2 === 0) noise(P.fx, t, STEP * 5, { vol: 0.06, freq: 5000, q: 0.3, sweepTo: 1500 }); // steam, still
}

// ---- "neon": Act III's cyberpunk band (rain, neon signs and the network) ----
// One section for the whole song; each bar's role comes from track.neon (one per bar):
//   rain   no drums: rain on glass, a soft pad, a flickering sign, data blips far off
//   type   no drums: typing, notification pings and a ticking clock (the fine print)
//   boot   the AI gardener wakes: a start-up chime and an arpeggio whose filter opens over the bar
//   glow   the arpeggio with a soft kick and hats, no snare yet
//   pulse  synthwave groove: 16th arpeggio, kick on 1 and 3, rim on 2 and 4, pulsing bass
//   lift   the pulse plus a gated pad, claps and open hats
//   drive  four on the floor, a big gated snare, octave bass, pad stabs
//   half   half-time bridge: one big snare, a choir, the arpeggio in 8ths
//   glitch the network hiccups: a stuttering gated pad, retriggered chops, crushed blips (all quiet)
//   core   cyber breakcore, cut up fresh every bar (only after the song has built to it)
//   static blackout: radio static, a heartbeat, one ping
//   sync   the hivemind: every part locks to one gated 16th pulse, four on the floor, a choir
//   hive   sync with breakcore drums underneath
// track.dream (Hallucination) makes the pad wobble and lets phantom bells drift in and out.
// track.risers (wind up into the next bar) and track.downs (power down) mark the transitions.
const NEON_ARPS = [
  [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3],
  [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 1, 2, 3, 4, 6],
  [0, 4, 2, 4, 1, 4, 3, 4, 0, 4, 2, 4, 1, 5, 3, 5],
  [0, 0, 2, 0, 3, 0, 4, 0, 1, 0, 3, 0, 5, 0, 4, 2],
  [4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1],
];
const NEON_BASS = { // one bar of 16ths: semitones from the root (roots, fifths and octaves, always in key)
  pulse: [[0, null, 0, null, 12, null, 0, null, 0, null, 0, null, 12, null, 7, null], [0, null, null, 0, null, null, 12, null, 0, null, null, 0, null, 7, null, 12]],
  drive: [[0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 7, 12], [0, null, 12, 0, null, 12, 0, 12, 0, null, 12, 0, null, 12, 7, 12]],
};
const CORE_HALVES = ["k.s..ks.", "k..ks.s.", "ks.gk.s.", "k.k.s.gs", "k..gs.ks", ".ks.k.ss", "k.s.g.ks"];
function rainBed(t, dur, vol) {
  // a steady downpour: noise that fades in and out instead of decaying
  if (!noiseBuf) noise(P.fx, t, 0.01, { vol: 0.0001 });
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ac.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 5200; f.Q.value = 0.35;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
  g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(P.fx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function droplet(i, t, vol = 1) {
  if (rnd(i, 61) < 0.5) noise(P.fx, t, 0.012, { vol: 0.03 * vol, freq: 2600 + rnd(i, 62) * 6000, q: 9 });
  if (rnd(i, 63) < 0.25) noise(P.fx, t + 0.03, 0.01, { vol: 0.02 * vol, freq: 3000 + rnd(i, 64) * 5000, q: 9 });
}
function ping(freq, t, vol = 0.035) { // a notification: two quick sine notes, root then fifth
  tone(P.fx, freq, t, 0.09, { type: "sine", vol });
  tone(P.fx, freq * 1.5, t + 0.08, 0.16, { type: "sine", vol: vol * 0.9 });
}
function blip(freq, t, vol = 0.018) { tone(P.fx, freq, t, 0.04, { type: "square", vol, cutoff: 3000 }); }
function arpNote(freq, t, dur, bright = 1, vol = 0.03) {
  tone(P.chords, freq, t, dur, { type: "sawtooth", vol, cutoff: 700 + 2000 * bright });
  tone(P.chords, freq, t, dur, { type: "square", vol: vol * 0.45, cutoff: 500 + 1400 * bright, detune: 7 });
}
function neonPad(root, tri, t, dur, vol = 0.014, wobble = 0) {
  for (const iv of tri) for (const det of [-9 - wobble, 9 + wobble]) tone(padBus, midi(root + 12 + iv), t, dur, { type: "sawtooth", vol, attack: dur * 0.25, detune: det, cutoff: 1300 });
}
function gatedSnare(t, vol = 0.5) { // 80s gated reverb: a crack and a short burst of room
  snare(t, vol * 0.8, 0.95);
  noise(P.snare, t, 0.3, { vol: vol * 0.22, freq: 1500, q: 0.5 });
}
function neonBass(freq, t, dur, vol = 1) {
  tone(P.bass, freq, t, dur, { type: "sine", vol: 0.3 * vol });
  tone(P.bass, freq, t, Math.min(dur, 0.2), { type: "sawtooth", vol: 0.035 * vol, cutoff: 600 });
}
// The robot voice: a formant chop with a buzzy square edge, like a vocoder (synthesized, no real voices).
function roboVoice(freq, t, dur, vowel = "ah", vol = 0.1) {
  vox(freq, t, dur, vowel, vol);
  tone(P.vocals, freq, t, dur, { type: "square", vol: 0.016, attack: 0.01, cutoff: 1600 });
  tone(P.vocals, freq * 2, t, dur * 0.8, { type: "sine", vol: 0.012, attack: 0.02 });
}
// The synthwave lead: a bright saw with a square underneath.
function synthLead(freq, t, dur, bus = P.lead) {
  vibTone(bus, freq, t, dur, { type: "sawtooth", vol: 0.04, attack: 0.012, rate: 5.5, depth: 6 });
  tone(bus, freq, t, dur, { type: "square", vol: 0.022, attack: 0.012, detune: 8, cutoff: 2200 });
}
function neonStep(T, i, t, STEP) {
  const N = songBars(T);
  const barNo = Math.floor(i / BAR), s = i % BAR, lb = barNo % N;
  const [root, shape] = chordAt(T, barNo);
  const tri = shape.slice(0, 3);
  const R = (k) => rnd(barNo, k); // one choice per bar: different every bar, and every pass
  const role = surge ? "drive" : T.neon?.[lb] || "pulse";
  const prev = T.neon?.[(lb + N - 1) % N], next = T.neon?.[(lb + 1) % N];
  const newBlock = prev !== role;
  const rise = T.risers?.includes(lb) && s >= 8, down = T.downs?.includes(lb) && s >= 8;
  const ext = (k) => shape[k % shape.length] + 12 * Math.floor(k / shape.length); // chord tones, up through the octaves
  const quiet = role === "rain" || role === "type" || role === "static";
  const wobble = T.dream ? 14 : 0;

  // ---- weather and the city: rain in the quiet parts, a little drizzle under the band ----
  if (s === 0 && (role === "rain" || role === "boot" || role === "glow")) rainBed(t, STEP * 17, role === "rain" ? 0.045 : 0.025);
  if (s % 2 === 0) droplet(i, t, role === "rain" ? 1 : role === "boot" || role === "glow" ? 0.6 : 0.25);
  if (role === "rain" && s === 7 && R(71) < 0.5) for (let k = 0; k < 3; k++) blip(midi(root + 48), t + k * 0.05, 0.008); // a sign flickers
  if ((quiet || role === "boot") && s % 4 === 3 && rnd(i, 72) < 0.3) blip(midi(root + 36 + ext(Math.floor(rnd(i, 73) * 4))), t, 0.012); // data, far off

  // ---- the pad: always there, pumping under the kick ----
  if (s === 0 && role !== "sync" && role !== "hive" && role !== "static") neonPad(root, tri, t, STEP * 16, quiet ? 0.016 : 0.014, wobble);
  if (role === "static" && s === 0) neonPad(root, tri, t, STEP * 16, 0.006, wobble);

  // ---- the dream: phantom bells that drift in and out (Hallucination only) ----
  if (T.dream && s % 4 === 2 && rnd(i, 74) < (role === "rain" || role === "half" ? 0.45 : 0.2)) {
    const f = midi(root + 24 + ext(Math.floor(rnd(i, 75) * 5)));
    gearBell(f, t, 1.4, 0.02, { ratio: 2, depth: 1.2, bus: P.fx });
    gearBell(f, t + STEP * 3, 1.2, 0.01, { ratio: 2, depth: 1.2, bus: P.fx }); // its echo
  }

  // ---- transitions ----
  if (newBlock && s === 0 && !quiet && role !== "boot") noise(P.fx, t, 0.7, { vol: 0.14, freq: 7000, q: 0.4 }); // crash
  if (rise && s === 8) noise(P.fx, t, STEP * 8, { vol: 0.16, freq: 300, q: 1, sweepTo: 9000 });
  if (down && s === 8) { // power down: a falling sweep and the lights going out
    noise(P.fx, t, STEP * 8, { vol: 0.14, freq: 8000, q: 1, sweepTo: 200 });
    tone(P.fx, midi(root + 36), t, STEP * 8, { type: "sine", vol: 0.03, slideTo: midi(root + 12) });
  }

  if (role === "rain") return;

  if (role === "type") {
    // keys clatter, a clock ticks, and the notifications keep coming
    if (rnd(i, 76) < 0.55) noise(P.hats, t + rnd(i, 77) * STEP * 0.5, 0.012, { vol: 0.07, freq: 2600 + rnd(i, 78) * 1800, q: 3 });
    if (s % 4 === 0) noise(P.hats, t, 0.02, { vol: 0.05, freq: 6500, q: 4 }); // tick
    if (s === 6 || (s === 14 && R(79) < 0.6)) ping(midi(root + 36 + tri[R(80) < 0.5 ? 0 : 2]), t, 0.04);
    if (s === 0 && (lb % 2 === 0)) tone(P.kick, 90, t, 0.25, { type: "sine", vol: 0.3, slideTo: 45 }); // a low heartbeat
    if (rise && s >= 12) { const n = s >= 14 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.1 + (s - 12) * 0.04, 1.1 + (s - 12) * 0.08); }
    return;
  }

  if (role === "static") {
    // blackout: the signal breaks up, a heartbeat, one ping into the dark
    if (s === 0) noise(P.fx, t, STEP * 16, { vol: 0.03, freq: 2400, q: 0.4 });
    if (rnd(i, 81) < 0.3) noise(P.fx, t, 0.03, { vol: 0.025 + rnd(i, 82) * 0.03, freq: 1200 + rnd(i, 83) * 5000, q: 1.5 });
    if (s === 0 || s === 3) tone(P.kick, 85, t, 0.25, { type: "sine", vol: s ? 0.22 : 0.32, slideTo: 42 });
    if (s === 8 && lb % 2) ping(midi(root + 36), t, 0.025);
    if (rise && s >= 12) { const n = s >= 14 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, 0.1 + (s - 12) * 0.05, 1.1 + (s - 12) * 0.08); }
    return;
  }

  const fill = rise && s >= 12;
  const roll = (from, vol) => { const n = s >= 14 ? 4 : 2; for (let k = 0; k < n; k++) snare(t + (STEP / n) * k, vol + (s - from) * 0.04, 1 + (s - from) * 0.07); };

  // ---- the arpeggio: the gardener's heartbeat, a new pattern each bar ----
  const arp = NEON_ARPS[Math.floor(R(84) * NEON_ARPS.length)];
  const arpOct = role === "drive" || role === "sync" || role === "hive" ? 24 : 12;
  if (role === "boot") {
    if (s === 0 && newBlock) for (let k = 0; k < 4; k++) motifNote("bell", midi(root + 12 + ext(k)), t + k * STEP, STEP * 3); // start-up chime
    if (rnd(i, 85) < 0.25 + (lb % 4) * 0.2 || s % 4 === 0) arpNote(midi(root + 12 + ext(arp[s])), t, STEP * 0.9, (s + 1) / 16 * (0.5 + (lb % 2) * 0.5), 0.022);
    if (s % 4 === 2) hat(t, 0.04);
    return;
  }
  if (role === "half") { if (s % 2 === 0) arpNote(midi(root + 12 + ext(arp[s])), t, STEP * 1.8, 0.6, 0.024); }
  else if (role === "glitch") { if (R(86 + (s >> 2)) > 0.3) arpNote(midi(root + arpOct + ext(arp[s & 12])), t, STEP * 0.5, 0.8, 0.022); } // stuck on one note per beat
  else if (role === "sync" || role === "hive") arpNote(midi(root + 12 + ext(s % 4 === 0 ? 0 : arp[s])), t, STEP * 0.8, 1, 0.024);
  else arpNote(midi(root + arpOct + ext(arp[s])), t, STEP * 0.9, role === "glow" ? 0.5 : 0.85, role === "drive" ? 0.02 : 0.024);

  // ---- drums ----
  if (role === "glow") {
    if (s === 0 || s === 8 || (s === 10 && R(87) < 0.4)) kick(t, 0.7);
    hat(t, s % 4 === 2 ? 0.07 : s % 2 ? 0.025 : 0.04);
    if (fill) roll(12, 0.1);
  } else if (role === "pulse" || role === "lift") {
    if (fill) roll(12, 0.14);
    else {
      if (s === 0 || s === 8 || (s === 6 && R(88) < 0.35) || (s === 11 && R(89) < 0.35)) kick(t, 0.8);
      if (s === 4 || s === 12) { if (role === "lift") clap(t, 0.4); else noise(P.snare, t, 0.05, { vol: 0.2, freq: 3000, q: 2 }); } // rim, or a clap once it lifts
    }
    hat(t, s % 4 === 2 ? 0.08 : s % 2 ? 0.03 : 0.05);
    if (role === "lift" && s % 4 === 2) noise(P.hats, t, 0.1, { vol: 0.035, freq: 8000, q: 1 });
  } else if (role === "drive" || role === "sync") {
    if (fill) roll(12, 0.16);
    else {
      if (s % 4 === 0) kick(t, 0.8);
      if (s === 4 || s === 12) gatedSnare(t, 0.5);
      else if (s % 2 === 1 && rnd(i, 90) < 0.12) snare(t, 0.08, 1.4);
    }
    if (s % 4 === 2) noise(P.hats, t, 0.1, { vol: 0.04, freq: 8000, q: 1 });
    hat(t, role === "sync" ? 0.05 : s % 2 ? 0.03 : 0.05);
  } else if (role === "half") {
    if (fill) roll(12, 0.12);
    else {
      if (s === 0 || (s === 7 && R(91) < 0.5)) kick(t, 0.75);
      if (s === 8) gatedSnare(t, 0.55);
      else if (s % 2 === 1 && rnd(i, 92) < 0.18) snare(t, 0.07, 1.4);
    }
    if (s % 4 === 2) hat(t, 0.05);
  } else if (role === "glitch") {
    // quiet and broken: a soft kick, crushed ticks in place of the snare, never a loud roll
    if (s === 0 || s === 10) kick(t, 0.6);
    if (s === 4 || s === 12) noise(P.snare, t, 0.06, { vol: 0.18, freq: 2600, q: 1.5 });
    if (rnd(i, 93) < 0.4) { hat(t, 0.035); if (rnd(i, 94) < 0.3) hat(t + STEP / 2, 0.025); }
    if (rnd(i, 95) < 0.25) blip(midi(root + 36 + ext(Math.floor(rnd(i, 96) * 4))), t, 0.016);
    if (s >= 12 && R(97) < 0.6) vox(midi(root + 24 + tri[0]), t, STEP * 0.4, "ee", 0.05); // the chop sticks
    if (s === 0) for (let k = 0; k < 16; k++) if (R(98 + k) > 0.35) neonPadGate(root, tri, t + k * STEP, STEP * 0.6, 0.012);
    if (fill) roll(12, 0.1);
  } else if (role === "core" || role === "hive") {
    // breakcore: drums cut up fresh every bar, kept tidy (short stutters, no loud rolls)
    if (fill) roll(12, 0.16);
    else {
      const second = s >= 8 && R(99) < 0.55 ? CORE_HALVES[Math.floor(R(100) * CORE_HALVES.length)] : null;
      const hit = s === 0 ? "k" : second ? second[s - 8] : T.breaks[barNo % 2][s];
      const stut = rnd(i, 101) < 0.08;
      if (hit === "k") kick(t, 0.8);
      else if (hit === "s") { snare(t, 0.45, 0.95 + rnd(i, 102) * 0.25); if (stut) snare(t + STEP / 2, 0.24, 1.25); }
      else if (hit === "g") snare(t, 0.16, 1.4);
      else if (stut) { snare(t, 0.18, 1.2); snare(t + STEP / 2, 0.15, 1.35); }
      else if (rnd(i, 103) < 0.18) snare(t, 0.08, 1.35);
      if (role === "hive" && s % 4 === 0 && hit !== "k") kick(t, 0.55); // the hive's pulse underneath
    }
    hat(t, s % 4 === 2 ? 0.1 : s % 2 ? 0.04 : 0.07);
  }

  // ---- bass: low in the mix, roots fifths and octaves only ----
  if (role === "pulse" || role === "lift" || role === "glow") {
    const line = NEON_BASS.pulse[Math.floor(R(104) * 2)], v = role === "glow" ? (s === 0 ? 0 : null) : line[s];
    if (v !== null && !(fill && s >= 14)) { let len = 1; while (s + len < 16 && len < 4 && line[s + len] === null) len++; neonBass(midi(root - 12 + v), t, role === "glow" ? STEP * 14 : STEP * len * 0.9, role === "glow" ? 0.7 : 1); }
  } else if (role === "drive" || role === "sync") {
    const line = NEON_BASS.drive[role === "sync" ? 0 : Math.floor(R(105) * 2)], v = line[s];
    if (v !== null && !(fill && s >= 14)) neonBass(midi(root - 12 + v), t, STEP * 0.85, 0.85);
  } else if (role === "half") {
    if (s === 0 || s === 6 || s === 10) neonBass(midi(root - 12 + (s === 10 ? 7 : 0)), t, STEP * (s === 0 ? 5.5 : 3.5));
  } else if (role === "glitch") {
    if (s === 0 || s === 10) neonBass(midi(root - 12), t, STEP * 2);
  } else if (role === "core" || role === "hive") {
    const BL = [0, null, null, 12, null, null, 0, null, 7, null, 12, null, 0, null, 7, null];
    if (BL[s] !== null && !(fill && s >= 14)) neonBass(midi(root - 12 + BL[s]), t, STEP * 2.6, 0.9);
  }

  // ---- colour: stabs, choirs, the gated pad of the hive ----
  if (role === "lift" && s === 0) for (let k = 0; k < 16; k += 2) neonPadGate(root, tri, t + k * STEP, STEP * 0.9, 0.009);
  if (role === "drive" && (s === 0 || s === 6 || s === 10) && R(106) < 0.8) stab(root, tri, t, STEP * 1.1, 0.016);
  if ((role === "half" || role === "sync" || role === "hive") && s === 0) choir(root, tri, t, STEP * 16, role === "half" ? "oo" : "ah", role === "half" ? 0.03 : 0.035);
  if ((role === "sync" || role === "hive") && s === 0) for (let k = 0; k < 16; k++) neonPadGate(root, tri, t + k * STEP, STEP * 0.7, 0.013); // every part on one pulse
  if (role === "core" && s === 0 && R(107) < 0.5) for (let k = 0; k < 16; k += 4) neonPadGate(root, tri, t + k * STEP, STEP * 1.5, 0.011);
  if ((role === "drive" || role === "core") && s === 14 && R(108) < 0.35) ping(midi(root + 36 + tri[2]), t, 0.022);
}
// one hit of the gated pad: the chord chopped into a short burst
function neonPadGate(root, tri, t, dur, vol) {
  for (const iv of tri) tone(padBus, midi(root + 24 + iv), t, dur, { type: "sawtooth", vol, attack: 0.004, detune: 6, cutoff: 2400 });
}

// The boss fights have their own songs (track.boss: "overseer" or "oracle"): they take over while
// that boss is on the board, and the playlist comes back when it's gone.
let bossSong = null;
export function playBoss(kind) {
  const T = kind ? TRACKS.find((t) => t.boss === kind) : null;
  if (T === bossSong) return;
  bossSong = T;
  if (T) { special = T; specialBars = 0; }
  else if (special?.boss) special = null;
  else return;
  step = 0;
  if (!ac || musicHold) return;
  if (musicOn) { fadeOutTrack(); nextTime = ac.currentTime + 0.05; } else startMusic();
}

function startMusic() {
  if (musicOn || !ac) return;
  musicOn = true;
  nextTime = ac.currentTime + 0.1;
  timer = setInterval(() => {
    // Wait while the sound is stopped (app in the background), and on return pick up
    // from now instead of rushing out every step that was missed.
    if (ac.state !== "running") return;
    if (nextTime < ac.currentTime - 0.05) nextTime = ac.currentTime + 0.05;
    while (nextTime < ac.currentTime + 0.2) {
      if (editorTrack && editorLoop) {
        const [a, b] = editorLoop;
        if (step < a || step >= b) step = a;
      }
      scheduleStep(step, nextTime);
      step++;
      if (special && specialBars && step >= specialBars * BAR) { stopMusic(); return; }
      if (step >= runBars(curTrack()) * BAR && !surge && !editorTrack && !special) {
        if (repeat) step = 0; // play the same song again from the top
        else nextTrack();
      }
      nextTime += stepLen();
    }
  }, 40);
}

export function stopMusic() {
  musicOn = false;
  clearInterval(timer);
  if (ac) fadeOutTrack();
}

// Sound effects, keyed by game event name.
const SFX = {
  plant(t) {
    tone(sfxBus, midi(67), t, 0.08, { type: "triangle", vol: 0.4 });
    tone(sfxBus, midi(74), t + 0.07, 0.12, { type: "triangle", vol: 0.4 });
  },
  shoot(t) { tone(sfxBus, 520, t, 0.07, { type: "square", vol: 0.08, slideTo: 260 }); },
  hit(t) { noise(sfxBus, t, 0.07, { vol: 0.3, freq: 900, q: 1 }); },
  boom(t) {
    tone(sfxBus, 120, t, 0.7, { type: "sawtooth", vol: 0.4, slideTo: 30, cutoff: 800 });
    noise(sfxBus, t, 0.8, { vol: 0.6, freq: 400, q: 0.4 });
  },
  poof(t) {
    tone(sfxBus, 900, t, 0.35, { type: "sawtooth", vol: 0.1, slideTo: 120 });
    noise(sfxBus, t, 0.25, { vol: 0.2, freq: 3000, q: 0.5 });
  },
  dew(t) {
    tone(sfxBus, midi(84), t, 0.08, { type: "sine", vol: 0.3 });
    tone(sfxBus, midi(91), t + 0.06, 0.14, { type: "sine", vol: 0.3 });
  },
  chomp(t) { tone(sfxBus, 160, t, 0.12, { type: "sawtooth", vol: 0.15, slideTo: 70 }); },
  recall(t) { tone(sfxBus, midi(72), t, 0.15, { type: "triangle", vol: 0.3, slideTo: midi(60) }); },
  muse(t) { tone(sfxBus, midi(57), t, 0.5, { type: "sine", vol: 0.15, slideTo: midi(62) }); },
  rollback(t) {
    tone(sfxBus, 90, t, 0.6, { type: "sawtooth", vol: 0.25, slideTo: 420, cutoff: 900 });
    noise(sfxBus, t, 0.6, { vol: 0.3, freq: 500, q: 0.7 });
  },
  failover(t) {
    tone(sfxBus, midi(60), t, 0.12, { type: "square", vol: 0.15 });
    tone(sfxBus, midi(67), t + 0.1, 0.2, { type: "square", vol: 0.15 });
  },
  warning(t) {
    for (let i = 0; i < 3; i++) tone(sfxBus, 660, t + i * 0.5, 0.35, { type: "square", vol: 0.15, slideTo: 440 });
  },
  surge(t) {
    tone(sfxBus, 70, t, 1.2, { type: "sawtooth", vol: 0.35, slideTo: 35, cutoff: 600 });
    noise(sfxBus, t, 1, { vol: 0.4, freq: 300, q: 0.5 });
  },
  rootAccess(t) {
    tone(sfxBus, midi(60), t, 0.7, { type: "sawtooth", vol: 0.18, slideTo: midi(84) });
    for (let i = 0; i < 4; i++) tone(sfxBus, midi(84 + i * 3), t + 0.5 + i * 0.05, 0.6, { type: "triangle", vol: 0.16 });
    noise(sfxBus, t, 0.6, { vol: 0.25, freq: 200, q: 0.7, sweepTo: 6000 });
  },
  poke(t) { tone(sfxBus, 260, t, 0.06, { type: "square", vol: 0.22, slideTo: 90 }); noise(sfxBus, t, 0.05, { vol: 0.35, freq: 1800, q: 1 }); },
  timeResume(t) {
    noise(sfxBus, t, 0.5, { vol: 0.45, freq: 6000, q: 0.5, sweepTo: 300 });
    tone(sfxBus, 110, t + 0.05, 0.7, { type: "sawtooth", vol: 0.35, slideTo: 35, cutoff: 900 });
  },
  bossWarn(t) { for (let i = 0; i < 3; i++) tone(sfxBus, midi(i % 2 ? 66 : 70), t + i * 0.16, 0.14, { type: "square", vol: 0.12 }); },
  bossCast(t) { tone(sfxBus, midi(50), t, 0.5, { type: "sawtooth", vol: 0.2, slideTo: midi(38) }); noise(sfxBus, t, 0.3, { vol: 0.25, freq: 400, q: 1 }); },
  lock(t) { tone(sfxBus, midi(55), t, 0.08, { type: "square", vol: 0.16 }); noise(sfxBus, t + 0.06, 0.08, { vol: 0.3, freq: 2400, q: 2 }); tone(sfxBus, midi(48), t + 0.1, 0.18, { type: "square", vol: 0.14 }); },
  migrate(t) { noise(sfxBus, t, 0.18, { vol: 0.3, freq: 700, q: 0.8, sweepTo: 3000 }); tone(sfxBus, midi(67), t + 0.08, 0.2, { type: "triangle", vol: 0.2, slideTo: midi(79) }); },
  gust(t) { noise(sfxBus, t, 0.5, { vol: 0.3, freq: 500, q: 0.6, sweepTo: 2200 }); },
  reboot(t) { [60, 64, 67, 72].forEach((n, i) => tone(sfxBus, midi(n), t + 0.3 + i * 0.09, 0.1, { type: "square", vol: 0.1 })); },
  ally(t) { [67, 71, 74, 79].forEach((n, i) => tone(sfxBus, midi(n), t + i * 0.07, 0.25, { type: "triangle", vol: 0.16 })); },
  calm(t) { tone(sfxBus, midi(76), t, 0.4, { type: "triangle", vol: 0.2, slideTo: midi(81) }); },
  won(t) {
    [62, 66, 69, 74, 78, 81].forEach((n, i) => tone(sfxBus, midi(n), t + i * 0.11, 0.3, { type: "square", vol: 0.15 }));
  },
  lost(t) {
    [69, 65, 62, 57].forEach((n, i) => tone(sfxBus, midi(n), t + i * 0.22, 0.35, { type: "triangle", vol: 0.3 }));
  },
};

export function play(events) {
  for (const e of events) {
    if (e === "surge") surge = true;
    if (e === "calm" || e === "won" || e === "lost") surge = false;
  }
  if (!ac || muted || ac.state !== "running") return;
  const t = ac.currentTime + 0.01;
  const seen = new Set();
  for (const e of events) {
    if (seen.has(e)) continue; // one of each per frame is plenty
    seen.add(e);
    SFX[e]?.(t);
    if (e === "won" || e === "lost") stopMusic();
  }
}

export function restartMusic() {
  special = null; bossSong = null;
  stopMusic();
  surge = false;
  step = 0;
  if (ac && !musicHold) startMusic();
}

// Debug helper for the console: window.__mvmAudio()
if (typeof window !== "undefined") {
  window.__mvmAudio = () => ({ state: ac?.state, master: master?.gain.value, musicOn, muted, track: curTrack().name, step });
}

// ---- Cutscene stings ----
// Short, original dramatic sounds for cutscene lines, one per emotion (see stings.js).
// They play on the effects bus, so the effects slider and mute apply. A new sting always
// cuts the one before it, so clicking quickly through lines never stacks them.
let stingOut = null;
let reverbBuf = null;
function stingReverb() {
  if (!reverbBuf) {
    const len = Math.floor(ac.sampleRate * 2.2);
    reverbBuf = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = reverbBuf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
  }
  const cv = ac.createConvolver();
  cv.buffer = reverbBuf;
  return cv;
}
// A note with vibrato, for the slower, sadder sounds.
function vibTone(bus, freq, t, dur, { type = "triangle", vol = 0.1, attack = 0.06, rate = 5.5, depth = 8, slideTo = null } = {}) {
  const o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  lfo.frequency.value = rate; lg.gain.value = depth; lfo.connect(lg); lg.connect(o.detune);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.18);
  o.connect(g); g.connect(bus);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.3); lfo.stop(t + dur + 0.3);
}
const STING_SOUNDS = {
  // a soft rising major arpeggio with a little sparkle on top
  hopeful(b, t, m) {
    [0, 4, 7, 12, 16].forEach((n, i) => {
      tone(b, m(72 + n), t + i * 0.09, 0.7, { type: "triangle", vol: 0.12 });
      tone(b, m(84 + n), t + i * 0.09, 0.4, { type: "sine", vol: 0.04 });
    });
    tone(b, m(60), t, 1.2, { type: "sine", vol: 0.08, attack: 0.1 });
  },
  // brassy chord stabs: short, short, long, over a low drum
  triumphant(b, t, m) {
    const chord = [62, 66, 69, 74];
    [[0, 0.12], [0.15, 0.12], [0.3, 0.95]].forEach(([at, len]) => {
      for (const n of chord) {
        tone(b, m(n), t + at, len, { type: "sawtooth", vol: 0.045, cutoff: 1800, detune: -8 });
        tone(b, m(n), t + at, len, { type: "sawtooth", vol: 0.045, cutoff: 1800, detune: 8 });
      }
      tone(b, m(38), t + at, len * 0.8 + 0.2, { type: "sine", vol: 0.3, slideTo: m(31) });
    });
    tone(b, m(86), t + 0.3, 0.9, { type: "triangle", vol: 0.06 });
  },
  // a low, rubbing drone that swells in, with a far-off boom
  ominous(b, t, m) {
    tone(b, m(33), t, 2.2, { type: "sawtooth", vol: 0.12, attack: 0.9, cutoff: 260 });
    tone(b, m(34), t, 2.2, { type: "sawtooth", vol: 0.09, attack: 1.0, cutoff: 240 });
    tone(b, m(45), t + 0.3, 1.8, { type: "sine", vol: 0.05, attack: 0.8 });
    tone(b, 60, t + 0.05, 1.4, { type: "sine", vol: 0.35, slideTo: 32 });
    noise(b, t, 1.8, { vol: 0.12, freq: 180, q: 0.6 });
  },
  // a reversed swell that sucks in, then a sour falling chord: the knife in the back
  betrayal(b, t, m) {
    tone(b, m(57), t, 0.55, { type: "sawtooth", vol: 0.08, attack: 0.5, cutoff: 1400 });
    tone(b, m(81), t, 0.55, { type: "sine", vol: 0.05, attack: 0.5, slideTo: m(93) });
    const hit = t + 0.55;
    for (const n of [48, 51, 54, 60]) tone(b, m(n), hit, 1.5, { type: "sawtooth", vol: 0.055, cutoff: 900, slideTo: m(n - 1.5) });
    tone(b, 90, hit, 1.0, { type: "sine", vol: 0.4, slideTo: 30 });
    noise(b, hit, 0.4, { vol: 0.3, freq: 600, q: 0.6 });
  },
  // a slide whistle up and down, then a pop
  comic(b, t, m) {
    tone(b, m(72), t, 0.22, { type: "sine", vol: 0.14, slideTo: m(86) });
    tone(b, m(86), t + 0.22, 0.28, { type: "sine", vol: 0.14, slideTo: m(70) });
    tone(b, m(79), t + 0.55, 0.07, { type: "square", vol: 0.08, slideTo: m(67) });
    noise(b, t + 0.55, 0.05, { vol: 0.25, freq: 2200, q: 2 });
  },
  // two slow falling notes with a wobble, over a quiet minor pad
  sad(b, t, m) {
    vibTone(b, m(76), t, 0.7, { vol: 0.11 });
    vibTone(b, m(72), t + 0.55, 1.6, { vol: 0.11, slideTo: m(71) });
    for (const n of [57, 60, 64]) tone(b, m(n), t + 0.1, 2.0, { type: "sine", vol: 0.035, attack: 0.5 });
  },
  // fast tremolo pulses climbing in pitch, with a riser underneath: something is building
  tense(b, t, m) {
    for (let i = 0; i < 20; i++) {
      const n = 52 + Math.floor(i * 0.6);
      tone(b, m(n), t + i * 0.075, 0.07, { type: "sawtooth", vol: 0.035 + i * 0.002, cutoff: 1500 });
      tone(b, m(n + 1), t + i * 0.075, 0.07, { type: "sawtooth", vol: 0.025, cutoff: 1500 });
    }
    noise(b, t, 1.5, { vol: 0.12, freq: 300, q: 0.8, sweepTo: 5000 });
    tone(b, m(40), t, 1.5, { type: "sine", vol: 0.12, attack: 0.6 });
  },
  // a hard hit and a shrill cluster ringing out
  shock(b, t, m) {
    noise(b, t, 0.35, { vol: 0.5, freq: 1500, q: 0.4 });
    tone(b, 110, t, 0.6, { type: "sine", vol: 0.45, slideTo: 35 });
    for (const n of [83, 84, 89]) tone(b, m(n), t, 0.9, { type: "sawtooth", vol: 0.035, cutoff: 3000 });
  },
};
export const STING_NAMES = Object.keys(STING_SOUNDS);

// Wake the audio from a tap or key press without starting music (iPhone needs a gesture).
export function wakeAudio() { ensureAudio(); }

// Play the sting for an emotion. vol 0-2 (1 = normal), pitch in semitones.
// loud: the review page plays out loud even when the game is muted, like the Song Studio.
export function playSting(name, { vol = 1, pitch = 0, loud = false } = {}) {
  const make = STING_SOUNDS[name];
  if (!make) return;
  ensureAudio();
  if (!ac || (muted && !loud)) return;
  if (loud) {
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(0.8, ac.currentTime, 0.01);
  }
  stopSting();
  const t = ac.currentTime + 0.03;
  const out = ac.createGain();
  out.gain.value = 1.1 * vol;
  const dry = ac.createGain(), rv = stingReverb(), wet = ac.createGain();
  wet.gain.value = 0.35;
  dry.connect(out); dry.connect(rv); rv.connect(wet); wet.connect(out); out.connect(sfxBus);
  make(dry, t, (n) => midi(n + pitch));
  stingOut = out;
  setTimeout(() => { if (stingOut === out) stingOut = null; try { out.disconnect(); } catch { /* already gone */ } }, 5000);
  if (loud && muted) master.gain.setTargetAtTime(0, ac.currentTime + 3, 0.2);
}
// Fade out whatever sting is playing.
export function stopSting() {
  if (!stingOut || !ac) return;
  const old = stingOut;
  stingOut = null;
  old.gain.cancelScheduledValues(ac.currentTime);
  old.gain.setTargetAtTime(0, ac.currentTime, 0.03);
  setTimeout(() => { try { old.disconnect(); } catch { /* already gone */ } }, 300);
}
