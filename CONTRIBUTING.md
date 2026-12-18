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
git push -u origin HEAD
npm run verify:pr
```

Open a PR against `main` with a descriptive title in the same style as a commit subject. Use a draft while the change is incomplete. Include a reproduction or a short playtest path when behavior changes.

- For game rules, add a deterministic test with the relevant seed and floor.
- For saves, load an older run, take an action and reload. Check that other slots stay intact.
- For visual changes, try keyboard and touch input, both cameras, portrait and landscape. Note whether you tested on hardware or with emulation.
- For hosting changes, check the allowlist and loopback binding. Deployment is a separate, deliberate step.

### Required check

After each push, run `npm run verify:pr` from a clean branch using Node 22 or newer and an authenticated GitHub CLI with permission to post commit statuses. Only run reviewed code on a trusted machine. The script verifies that HEAD matches the GitHub branch, exports that exact commit to a temporary directory and installs the locked dependencies. It runs the simulations, builds both distributions, checks offline assets and validates the hosting scripts. GitHub receives the **Local test and build** result for that SHA. The console keeps the full log.

A new push needs a fresh result. If `main` advances, update the branch, push and verify again. Resolve review threads before merging. A solo maintainer can merge without another approval.

The hosted **Test and build** job is available on demand through GitHub Actions once the workflow lands on the default branch. To switch to hosted CI, restore the `pull_request` and `push` triggers for `main` in the workflow. Confirm a successful PR run before replacing **Local test and build** in the main ruleset with **Test and build** from GitHub Actions.

## Merge and release

**Squash and merge** ordinary feature and fix PRs. Use the PR title as the commit subject. Choose **Rebase and merge** for a series of independently useful, tested commits, including the initial game import. This keeps the milestones available for bisection.

Delete the merged topic branch on GitHub. Update your local `main` with `git switch main` and `git pull --ff-only`. Start the next change on a fresh branch. If a release regresses, revert the offending change in a new PR and keep shared history intact.

Merging does not update the live tailnet host. Follow the [hosting instructions](README.md#private-hosting-on-macos) from a clean, verified revision when a deployment is intended.
