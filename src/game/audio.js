// Original music and sound effects, synthesized with the Web Audio API.
// The soundtrack is an original hyperactive, glitchy breakcore-style loop:
// chopped breakbeats, pumping supersaw chords, stuttering pitched-up chops
// and abrupt switch-ups. No samples, no vocals.
// Browsers only allow audio after a user gesture, so call unlock() from one.

let ac = null;
let master, musicBus, padBus, sfxBus;
let muted = localStorage.getItem("mvm-muted") === "1";
let musicOn = false;
let timer = null;
let step = 0;
let nextTime = 0;
let intensity = 0; // 0 calm, 1 Muses on the board

const BPM = 172;
const SURGE_BPM = 200;
let surge = false; // overdrive mode during the checkpoint surge
const STEP = 60 / BPM / 4; // sixteenth notes at normal tempo
const stepLen = () => 60 / (surge ? SURGE_BPM : BPM) / 4;
const BAR = 16;

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// 4-bar progression (roots, MIDI) with chord shapes, written for this game.
const ROOTS = [49, 45, 52, 47];          // C#m  A  E  B
const SHAPES = [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 14]];
// Sections cycle every 4 bars: drop, drop, chop, break.
const SECTIONS = ["drop", "drop", "chop", "break"];
// Breakbeat (k = kick, s = snare, g = ghost snare, . = rest).
const BREAK_A = "k..ks.gk.kk.s.g.";
const BREAK_B = "k.k.s..k..k.s.ss";
// Hook: 16th-note chop melody over 2 bars (chord-tone indexes, -1 = rest).
const HOOK = [3, -1, 2, 3, -1, 1, 2, -1, 0, -1, 1, 2, 3, -1, 3, 2,
              2, -1, 1, 2, -1, 0, 1, -1, 3, 3, -1, 2, 1, -1, 0, -1];

export function isMuted() { return muted; }

function crushCurve(amount) {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / n) * 2 - 1;
    c[i] = Math.tanh(x * amount);
  }
  return c;
}

export function unlock() {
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
    musicBus = ac.createGain(); musicBus.gain.value = 0.26;
    musicBus.connect(drive); drive.connect(master);
    // pads go through their own gain so the kick can pump them
    padBus = ac.createGain(); padBus.gain.value = 1; padBus.connect(musicBus);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  }
  if (ac.state === "suspended") ac.resume();
  startMusic();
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
  tone(musicBus, 160, t, 0.22, { type: "sine", vol, slideTo: 38 });
  // sidechain pump on the pads
  padBus.gain.cancelScheduledValues(t);
  padBus.gain.setValueAtTime(0.15, t);
  padBus.gain.linearRampToValueAtTime(1, t + STEP * 3);
}
function snare(t, vol = 0.5) {
  noise(musicBus, t, 0.16, { vol, freq: 2200, q: 0.7 });
  tone(musicBus, 220, t, 0.08, { type: "triangle", vol: vol * 0.6, slideTo: 140 });
}
function hat(t, vol = 0.12) { noise(musicBus, t, 0.03, { vol, freq: 9500, q: 2 }); }

function supersaw(rootMidi, shape, t, dur, vol) {
  for (const iv of shape.slice(0, 3)) {
    for (const det of [-18, -7, 0, 7, 18]) {
      tone(padBus, midi(rootMidi + 24 + iv), t, dur, { type: "sawtooth", vol, attack: 0.01, detune: det, cutoff: 3200 });
    }
  }
}

function scheduleStep(i, t) {
  const barNo = Math.floor(i / BAR);
  const s = i % BAR;
  const chordIdx = barNo % 4;
  const section = surge ? "drop" : SECTIONS[Math.floor(barNo / 4) % SECTIONS.length];
  const root = ROOTS[chordIdx];
  const shape = SHAPES[chordIdx];
  const lastBarOfPhrase = chordIdx === 3;

  if (section === "break") {
    // half-time breakdown: filtered chords, sparse drums, riser into the drop
    if (s === 0) supersaw(root, shape, t, STEP * 16, 0.018);
    if (s === 0) kick(t, 0.7);
    if (s === 8) snare(t, 0.35);
    if (s % 4 === 2) hat(t, 0.08);
    if (lastBarOfPhrase && s === 0) {
      noise(musicBus, t, STEP * 16, { vol: 0.25, freq: 400, q: 1.2, sweepTo: 9000 });
      tone(musicBus, midi(root + 12), t, STEP * 16, { type: "sawtooth", vol: 0.06, slideTo: midi(root + 36), cutoff: 2000 });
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
    if (s === 0) tone(musicBus, midi(root + 36), t, STEP * 8, { type: "sawtooth", vol: 0.05, slideTo: midi(root + 41), cutoff: 2500 });
    if (s === 8) tone(musicBus, midi(root + 41), t, STEP * 8, { type: "sawtooth", vol: 0.05, slideTo: midi(root + 36), cutoff: 2500 });
  }

  // sub bass: one long gliding note per half bar
  if (s === 0 || s === 8) {
    tone(musicBus, midi(root - 12 + (s === 8 ? 7 : 0)), t, STEP * 7, { type: "sine", vol: 0.55, slideTo: midi(root - 12 + (s === 8 ? 0 : 0)) });
  }

  if (section === "drop") {
    // pumping supersaw chords on every beat
    if (s % 4 === 0) supersaw(root, shape, t, STEP * 3.5, 0.022);
    // hook chops, pitched up two octaves
    const h = HOOK[(barNo % 2) * 16 + s];
    if (h >= 0) tone(musicBus, midi(root + 24 + shape[h]), t, STEP * 0.9, { type: "square", vol: 0.07 });
  } else if (section === "chop") {
    // stuttering vocal-like chops: rapid retriggers that jump pitch up
    if (s % 4 === 0) supersaw(root, shape, t, STEP * 2, 0.014);
    const n = shape[(s * 3) % shape.length];
    const up = s >= 8 ? 12 : 0;
    tone(musicBus, midi(root + 24 + n + up), t, STEP * 0.45, { type: "triangle", vol: 0.12, slideTo: midi(root + 24 + n + up + 2) });
    if (s % 2 === 0) tone(musicBus, midi(root + 36 + n), t + STEP / 2, STEP * 0.3, { type: "square", vol: 0.05 });
  }
}

function startMusic() {
  if (musicOn || !ac) return;
  musicOn = true;
  nextTime = ac.currentTime + 0.1;
  timer = setInterval(() => {
    while (nextTime < ac.currentTime + 0.2) {
      scheduleStep(step, nextTime);
      step++;
      nextTime += stepLen();
    }
  }, 40);
}

export function stopMusic() {
  musicOn = false;
  clearInterval(timer);
}

// Sound effects, keyed by game event name.
const SFX = {
  plant(t) {
    tone(sfxBus, midi(67), t, 0.08, { type: "triangle", vol: 0.4 });
    tone(sfxBus, midi(74), t + 0.07, 0.12, { type: "triangle", vol: 0.4 });
  },
  shoot(t) { tone(sfxBus, 520, t, 0.07, { type: "square", vol: 0.08, slideTo: 260 }); },
  hit(t) { noise(sfxBus, t, 0.07, { vol: 0.3, freq: 900, q: 1 }); },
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
  warning(t) {
    for (let i = 0; i < 3; i++) tone(sfxBus, 660, t + i * 0.5, 0.35, { type: "square", vol: 0.15, slideTo: 440 });
  },
  surge(t) {
    tone(sfxBus, 70, t, 1.2, { type: "sawtooth", vol: 0.35, slideTo: 35, cutoff: 600 });
    noise(sfxBus, t, 1, { vol: 0.4, freq: 300, q: 0.5 });
  },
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
  stopMusic();
  surge = false;
  step = 0;
  if (ac) startMusic();
}
