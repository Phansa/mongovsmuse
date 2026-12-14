# Agent instructions

## Versioning (required)

This game follows semantic versioning. The version lives in `package.json` and is shown in the top-right corner of the game, so it must always match what is live.

- **Patch (x.y.Z):** bug fixes, wording changes, balance tweaks.
- **Minor (x.Y.0):** new content or features: a new plant, enemy, level, mode, track, power-up or editor feature.
- **Major (X.0.0):** a new campaign act, or a change that breaks saved progress.

Every push that changes the game bumps the version in the same commit and adds a line to `CHANGELOG.md`. Several changes in one push take the highest bump among them.

## Workflow

- The owner asked for commits straight to `main` (no pull requests).
- After pushing, check that the GitHub Pages deploy run finished green.
- Bugs are reported as GitHub issues.
