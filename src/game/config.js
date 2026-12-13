// All gameplay numbers live here so balancing is one file.
export const ROWS = 5;
export const COLS = 9;
export const BOARD_X = 110;
export const BOARD_Y = 34;
export const CELL_W = 92;
export const CELL_H = 94;
export const BOARD_W = COLS * CELL_W;
export const BOARD_H = ROWS * CELL_H;
export const CANVAS_W = 960;
export const CANVAS_H = BOARD_Y + BOARD_H + 30;

export const START_DEW = 100;

export const PLANTS = {
  leaf: {
    name: "Mongo Leaf", cost: 50, hp: 300, blurb: "Grows dew", hotkey: "1",
    firstDrop: 6, dropEvery: 11,
  },
  pod: {
    name: "Mongo Pod", cost: 100, hp: 300, blurb: "Spits seeds", hotkey: "2",
    fireEvery: 1.4, seedSpeed: 330, seedDamage: 20,
  },
};

export const MUSES = {
  muse: { hp: 200, speed: 17, dps: 45, color: "#d9cdbd", dark: "#a8997f", neon: "#5ef2ff", size: 1 },
  mega: { hp: 560, speed: 12, dps: 70, color: "#b9a6c9", dark: "#7f6a94", neon: "#ff5fa2", size: 1.25 },
};

export const DEW = { value: 25, life: 9, skyEvery: 9, firstSky: 4 };
