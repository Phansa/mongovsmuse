# Mongo vs Muse

An original lane defense game made with React and Vite. Plant Mongo plants in the lanes to stop the Muses before they reach the Grove.

**Play:** https://phansa.github.io/mongovsmuse/

![Home screen](docs/screenshots/home.png)

## Modes

- **Campaign Act I:** 5 levels with cutscenes, ending in a boss fight with the Muse Overseer.
- **Campaign Act II, The Smog of Monolith:** smog, Heat Vents, Watts and a new enemy, the Tuskers. It unlocks once Act I is beaten: 5 levels, ending in a boss fight with the Oracle.
- **Quick Battle:** one classic level.
- **Atlas Infinite:** endless waves. How far can you get?
- **Magenta:** an AI gardener plants for you while you give it orders: strategy buttons, priority rows, or typed orders like "wall off row 3". Fast forward goes up to 5x here.

## How to play

![A battle in progress](docs/screenshots/battle.png)

1. **Collect dew.** Dew is your money. Plant **Mongo Leafs** first: they grow dew drops. Tap the glowing drops to collect them.
2. **Plant defenders.** Drag a plant card onto a tile, or tap a card and then a tile. Each card shows its cost and has a short cooldown before you can plant it again.
3. **Hold the lanes.** Enemies walk in from the right. Shooters like the **Brace Sprout** fire down their own lane, so cover every row.
4. **Survive the surge.** The flag on the progress bar marks the halfway surge, when a big wave comes at once.
5. **Last line of defence.** Each row has one **Rollback** that clears the row the first time an enemy gets through. After that, the next enemy through that row ends the game.

Tips: put walls (Replica Set Root) in front of your shooters, use Index Ivy to slow tough enemies, and save bombs for crowds. Recall a plant (or right-click it) to get half its dew back.

**Controls:** keys 1–8 pick plants, Esc cancels, Space starts and pauses, F fast-forwards, M mutes, N skips the song. On phones, just tap and drag.

### Act II: The Smog of Monolith

![Level 7, the Oplog River](docs/screenshots/act2-oplog-river.png)

- **Smog** weakens your plants. The meter shows how strong they are right now (for example "plants at 50% power"). Scrubber Fern clears the air around it.
- **Watts** are a second resource. Plant **Thermal Moss** on a Heat Vent, and it puffs out ⚡ sparks you tap to collect, just like dew. Watt plants ignore the smog.
- **Tuskers** are machine elephants that replace the Muses. Watch out for **Stampedes** during surge waves: Rampagers charge down a lane, halve every plant's health and flatten Thermal Moss and Scrubber Fern outright.
- **Smog Belchers** raise the smog level permanently the longer they live, so take them down fast.
- **Lock Drones** (level 8) lock a plant until they're shot down; **Hot Spares** (level 9) reboot once when knocked out. In level 9, Tuskers have to smash through Monolith's server racks, and you can tap a rack and spend ⚡100 to hack it into a Grove Node that shoots for you.
- **The Oracle** (level 10) is a fortune-teller boss with telegraphed prophecies. When she arrives, the Muses join your side: they charge in from the left of the lanes and fight the Tuskers, and one pops up on the left now and then to say where they're headed.

Act II plants: **Thermal Moss** (Watts on vents), **Arc Orchid** (single shot that ignores armour), **Storm Orchid** (chain lightning), **Scrubber Fern** (clean air, one at a time), **Coolant Lily** (floats on the river and slows enemies), **Migration Vine** (frees locked plants), **Firewall Gourd** (Watt-powered wall), **Fan Palm** (gusts push its row back) and **Kanopy Leaf** (grows dew and keeps the air around it clean for good).

### Cutscenes

![A cutscene](docs/screenshots/cutscene.png)

Each campaign level opens with a short story scene. Tap or press Space once to finish a line and again to move on, or use Skip.

### Song Studio

![Song Studio](docs/screenshots/song-studio.png)

All the music is original and made live in the browser. Open the [Song Studio](https://phansa.github.io/mongovsmuse/?editor) to play and remix any song. Each song has its own link, for example [`?editor/lastlightoverthegrove`](https://phansa.github.io/mongovsmuse/?editor/lastlightoverthegrove).

## Found a bug?

Please [open a GitHub issue](https://github.com/Phansa/mongovsmuse/issues/new) so the developer can fix it. Say what you were doing, what you expected, and what happened instead, plus your device and browser (for example "iPhone, Safari"). A screenshot helps a lot.

## Act I plants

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

Gameplay numbers are in `src/game/config.js`; the level script is `src/game/level1.js`. Songs live in `src/game/tracks.js` and can be edited visually at `?editor` (see [MUSIC.md](MUSIC.md)). Cutscene sound effects are tagged per line in `src/game/cutscenes.js` (`sting: "<emotion>"`, emotions in `src/game/stings.js`) and can be auditioned and changed at `?stings`.

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/pages.yml`. In the repo's Settings → Pages, Source must be set to **GitHub Actions**.
