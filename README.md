# Mongo vs Muse

An original lane defense game made with React and Vite. Plant Mongo plants in the lanes to stop the Muses before they reach the Grove.

**Play:** https://phansa.github.io/mongovsmuse/

## Plants

- **Mongo Leaf** (50 dew): grows a dew drop every 11 seconds.
- **Mongo Pod** (100 dew): spits seeds at Muses in its lane.

Tap dew drops to collect them (they also collect themselves after a few seconds). Recall a plant (or right-click it) to get half its dew back.

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

Gameplay numbers are in `src/game/config.js`; the level script is `src/game/level1.js`.

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/pages.yml`. In the repo's Settings → Pages, Source must be set to **GitHub Actions**.
