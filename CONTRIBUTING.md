# Working on Rogueslop

Keep `main` playable. Start each independent change from the current `origin/main` and open one PR back to `main`. The game, hosting scripts and documentation share this workflow.

## Start a branch

From a clean checkout, pick a short name such as `feat/iron-shrine`, `fix/turn-at-wall`, `docs/mobile-controls` or `ci/offline-build`.

```sh
git fetch origin
git switch --no-track -c feat/iron-shrine origin/main
npm ci
```

If a change depends on an open PR, wait for it to land or name the dependency and target its branch temporarily. Retarget to `main` and rerun CI before merging.

## Make reviewable commits

Keep one behavior and its tests together. Separate unrelated refactors, artwork and hosting changes when each can stand alone. Use a short imperative subject with an optional scope, such as `fix(saves): retain equipped relics on descent`. Explain the reason in the body when the diff alone would leave a reviewer guessing.

Use `git add -p` for tracked changes and add new files by name. Check `git diff --cached` and `git diff --cached --check` before committing. Keep builds, local tools, credentials and tailnet addresses out of Git. Record new art and its provenance in [ART.md](ART.md).

## Verify and open a PR

```sh
npm run check
git diff --check origin/main...HEAD
npm run test:browser
git push -u origin HEAD
```

Open a PR against `main` with a descriptive title in the same style as a commit subject. Use a draft while the change is incomplete. Include a reproduction or a short playtest path when behavior changes.

- For game rules, add a deterministic test with the relevant seed and floor.
- For saves, load an older run, take an action and reload. Check that other slots stay intact.
- For visual changes, try keyboard and touch input, both cameras, portrait and landscape. Note whether you tested on hardware or with emulation.
- For hosting changes, check the allowlist and loopback binding. Deployment is a separate, deliberate step.

### Continuous integration

**Rogueslop CI** runs on all pull requests, including those targeting a dependent branch, as well as pushes to `main` and manual dispatch. Its **Test and build** job uses Node 22, the lockfile and a pinned Chromium headless shell. It checks the hosting scripts, runs the simulations, builds the web and standalone editions and tests both in a browser. The job has read-only access, needs no deployment credentials and leaves the live game alone.

Run `npm run check` before `npm run test:browser` to test a fresh build locally. The browser test uses installed Google Chrome by default. To match CI, run `./node_modules/.bin/playwright-core install --only-shell chromium` and then `ROGUESLOP_CHROMIUM=bundled npm run test:browser`. The test starts the production handler on a temporary loopback port and uses a disposable profile.

Resolve open review threads and check the required result for the latest commit before merging. If `main` advances, update the branch and push again. A solo maintainer can merge without another approval.

### When hosted runners are unavailable

If the main ruleset requires **Local test and build**, run `npm run verify:pr` after each push. This needs a clean checkout, a browser as above and an authenticated GitHub CLI with permission to post commit statuses. Only run reviewed code on a trusted machine. The script checks that HEAD matches the GitHub branch, tests a clean archive and publishes the result for that exact SHA. The local status is distinct from the GitHub Actions job.

Use the hosted **Test and build** requirement from GitHub Actions once a PR has completed that job successfully. A local result cannot satisfy the hosted requirement.

## Merge and release

**Squash and merge** ordinary feature and fix PRs. Use the PR title as the commit subject. Choose **Rebase and merge** for a series of independently useful, tested commits, including the initial game import. This keeps the milestones available for bisection.

Delete the merged topic branch on GitHub. Update your local `main` with `git switch main` and `git pull --ff-only`. Start the next change on a fresh branch. If a release regresses, revert the offending change in a new PR and keep shared history intact.

Merging does not update the live tailnet host. Follow the [hosting instructions](README.md#private-hosting-on-macos) from a clean, verified revision when a deployment is intended.
