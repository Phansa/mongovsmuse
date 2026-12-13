// The first level. Returns { spawns: [{ t, type }], checkpoint: { t, warn, length } }.
// At the checkpoint (halfway through) a big surge of Muses arrives at once and
// the music goes into overdrive for `length` seconds.
export function level1() {
  const s = [];
  const add = (t, type, n = 1, gap = 0.9) => {
    for (let i = 0; i < n; i++) s.push({ t: t + i * gap, type });
  };
  add(22, "muse"); add(40, "muse"); add(55, "muse", 2, 4);
  add(70, "muse", 2, 3);
  // checkpoint surge
  add(84, "muse", 7, 0.6); add(86, "mega", 1);
  add(108, "muse", 2, 3); add(120, "muse", 4, 2.5); add(135, "mega", 2, 6);
  // final push
  add(160, "muse", 8, 0.8); add(164, "mega", 3, 2);
  const spawns = s.sort((a, b) => a.t - b.t);
  const end = spawns[spawns.length - 1].t;
  return { spawns, checkpoint: { t: end / 2, warn: 5, length: 15 } };
}
