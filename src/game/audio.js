// Original music and sound effects, synthesized with the Web Audio API.
// Browsers only allow audio after a user gesture, so call unlock() from one.

let ac = null;
let master, musicBus, sfxBus;
let muted = localStorage.getItem("mvm-muted") === "1";
let musicOn = false;
let timer = null;
let step = 0;
let nextTime = 0;
let intensity = 0; // 0 calm, 1 Muses on the board

const BPM = 112;
const STEP = 60 / BPM / 2; // eighth notes

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// Chords as root notes (MIDI) for 8 bars; each bar is 8 eighth-note steps.
// D minor-ish garden groove: Dm  Bb  F  C  Dm  Gm  Bb  A
const BASS = [38, 34, 41, 36, 38, 43, 34, 33];
// Lead melody, 64 steps (8 bars). null = rest. Written for this game.
const LEAD = [
  74, null, 77, 76, 74, null, 69, null,   70, null, 74, null, 72, 70, 69, null,
  65, null, 69, 72, 77, null, 76, 74,     72, null, 76, null, 79, null, 76, null,
  74, null, 77, 76, 74, null, 81, null,   79, 77, 74, null, 70, null, 74, null,
  77, null, 74, 70, 74, null, 72, 70,     69, null, 73, null, 76, null, 81, null,
];
// Bubbly arpeggio offsets over the bass root (minor or major chosen per bar).
const MINOR = [12, 15, 19, 24];
const MAJOR = [12, 16, 19, 24];
const BAR_MAJOR = [false, true, true, true, false, false, true, true];

export function isMuted() { return muted; }

export function unlock() {
  if (!ac) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.8;
    master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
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
function noise(bus, t, dur, { vol = 0.2, freq = 6000, q = 1 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(bus);
  s.start(t); s.stop(t + dur + 0.02);
}

function scheduleStep(i, t) {
  const bar = Math.floor(i / 8) % 8;
  const inBar = i % 8;
  const root = BASS[bar];
  // gritty synth bass: bouncy root/octave pattern through a squelchy filter
  const bassNote = [0, 0, 12, 0, 0, 12, 0, 10][inBar];
  tone(musicBus, midi(root + bassNote), t, STEP * 0.9, { type: "sawtooth", vol: 0.32, cutoff: 380 });
  tone(musicBus, midi(root + bassNote), t, STEP * 0.9, { type: "square", vol: 0.12, cutoff: 300, detune: 9 });
  // neon synthwave arpeggio, two octaves up and down
  const chord = BAR_MAJOR[bar] ? MAJOR : MINOR;
  const arp = [0, 1, 2, 3, 2, 1, 0, 1][inBar];
  tone(musicBus, midi(root + 12 + chord[arp] + (inBar > 3 ? 12 : 0)), t, STEP * 0.6, { type: "sawtooth", vol: 0.05, cutoff: 1800 });
  // chiptune lead, doubled with a detuned voice for width
  const n = LEAD[i % 64];
  if (n) {
    tone(musicBus, midi(n), t, STEP * 1.8, { type: "square", vol: 0.07, attack: 0.01 });
    tone(musicBus, midi(n), t, STEP * 1.8, { type: "sawtooth", vol: 0.04, attack: 0.01, detune: 12, cutoff: 2600 });
  }
  // drums: soft kick and hats; busier when Muses are around
  if (inBar === 0 || inBar === 4) tone(musicBus, 120, t, 0.18, { type: "sine", vol: 0.6, slideTo: 45 });
  if (inBar === 2 || inBar === 6) noise(musicBus, t, 0.12, { vol: 0.25, freq: 1800, q: 0.8 });
  if (intensity > 0 || inBar % 2 === 1) noise(musicBus, t, 0.04, { vol: 0.12, freq: 8000, q: 1.5 });
}

function startMusic() {
  if (musicOn || !ac) return;
  musicOn = true;
  nextTime = ac.currentTime + 0.1;
  timer = setInterval(() => {
    while (nextTime < ac.currentTime + 0.25) {
      scheduleStep(step, nextTime);
      step++;
      nextTime += STEP;
    }
  }, 50);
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
  won(t) {
    [62, 66, 69, 74, 78, 81].forEach((n, i) => tone(sfxBus, midi(n), t + i * 0.11, 0.3, { type: "square", vol: 0.15 }));
  },
  lost(t) {
    [69, 65, 62, 57].forEach((n, i) => tone(sfxBus, midi(n), t + i * 0.22, 0.35, { type: "triangle", vol: 0.3 }));
  },
};

export function play(events) {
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
  step = 0;
  if (ac) startMusic();
}
