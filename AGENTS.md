# Agent instructions

## Versioning (required)

This game follows semantic versioning. The version lives in `package.json` and is shown in the top-right corner of the game, so it must always match what is live.

- **Patch (x.y.Z):** bug fixes, wording changes, balance tweaks.
- **Minor (x.Y.0):** new content or features: a new plant, enemy, level, mode, track, power-up or editor feature.
- **Major (X.0.0):** a new campaign act, or a change that breaks saved progress.

Every push that changes the game bumps the version in the same commit and adds a line to `CHANGELOG.md`. Several changes in one push take the highest bump among them.

## Tests (required)

Run `npm test` before every push. The tests live in `tests/` and use Node's built-in test runner (no extra packages). They drive the game engine directly, with no browser. They cover the Day One tutorial: played through, skipped at every step, and the level still reachable to victory with a clean board (no leftover tutorial Muses, every Rollback ready). The GitHub Pages workflow runs `npm test` before it builds, so a failing test blocks the deploy. When you add game rules that could break a level, add a test there too. `tests/dialogue.test.mjs` checks every cutscene, demo, tutorial and banter line against the game (speakers, plant names, smog numbers, how characters look): when you change a character's art or add a scene, plant or event line, keep it passing.

## Workflow

- The owner asked for commits straight to `main` (no pull requests).
- Never put a Claude session id or session link in a commit message (no `Claude-Session:` line, no claude.ai/code/session URL). This applies to every repo the owner works in.
- After pushing, check that the GitHub Pages deploy run finished green.
- Bugs are reported as GitHub issues.

## Music

Before composing or changing any song (`src/game/tracks.js`, `src/game/motifs.js`), follow the skill in `.claude/skills/compose-music/SKILL.md`: the owner's taste rules, which motif belongs to which act, worked examples, and a checklist to run before shipping a track.
