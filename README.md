# Mongo vs Muse

An original lane defense game made with React and Vite. Plant Mongo plants in the lanes to stop the Muses before they reach the Grove.

**Play:** https://phansa.github.io/mongovsmuse/

Modes: **Campaign Act I** (5 levels with cutscenes and a boss), **Campaign Act II** (The Smog of Monolith: smog, Heat Vents, Watts, and a new enemy, the Tuskers; level 6 so far), **Quick Battle**, **Atlas Infinite** (endless waves), and **Magenta** (an AI gardener plants for you while you give it orders: strategy buttons, priority rows, or typed orders like "wall off row 3").

## Found a bug?

Please [open a GitHub issue](https://github.com/Phansa/mongovsmuse/issues/new) so the developer can fix it. Say what you were doing, what you expected, and what happened instead, plus your device and browser (for example "iPhone, Safari"). A screenshot helps a lot.

## Plants

- **Mongo Leaf** (50 dew): grows a dew drop every 11 seconds.
- **Brace Sprout** (100 dew): fires { } JSON docs down its lane.
- **Twin Brace** (200 dew): fires two docs at a time.
- **Replica Set Root** (75 dew): a tough wall that fails over to a fresh copy once.
- **Index Ivy** (150 dew): fires docs that slow Muses for 3 seconds.
- **Shard Shrub** (200 dew): fires into its own lane and both neighbours.
- **Drop Bloom** (150 dew): one-shot bomb that wipes the 3×3 area around it.
- **TTL Thistle** (125 dew): one-shot that expires every Muse in its row.

Each row has one **Rollback** hiding in its burrow: the first Muse to get through sets it rolling, clearing the whole row. After that, the next Muse through that row ends the game.

Tap dew drops to collect them (they also collect themselves after a few seconds). Recall a plant (or right-click it) to get half its dew back.

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

Gameplay numbers are in `src/game/config.js`; the level script is `src/game/level1.js`. Songs live in `src/game/tracks.js` and can be edited visually at `?editor` (see [MUSIC.md](MUSIC.md)).

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/pages.yml`. In the repo's Settings → Pages, Source must be set to **GitHub Actions**.
