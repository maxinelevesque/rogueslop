#!/bin/sh
# Run manually on a reviewed branch. Never install this as an automatic hook.
set -eu
cd "$(git rev-parse --show-toplevel)"
branch=$(git symbolic-ref --short HEAD)
sha=$(git rev-parse --verify HEAD)
if [ "$branch" = main ]; then
  echo 'Check out the PR branch before verifying it.' >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo 'Commit or set aside local changes before verifying the pushed branch.' >&2
  exit 1
fi
repo=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
remote=$(gh api "repos/$repo/git/ref/heads/$branch" --jq .object.sha)
if [ "$sha" != "$remote" ]; then
  echo 'The local and GitHub heads differ. Sync the branch before verifying.' >&2
  exit 1
fi

publish() {
  gh api --silent --method POST "repos/$repo/statuses/$sha" \
    -f context='Local test and build' -f state="$1" -f description="$2"
}

tmp=$(mktemp -d "${TMPDIR:-/tmp}/rogueslop-check.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
trap 'exit 1' HUP INT TERM
mkdir "$tmp/source"
git archive --format=tar -o "$tmp/head.tar" "$sha"
tar -xf "$tmp/head.tar" -C "$tmp/source"

echo "Verifying $repo $branch $sha"
publish pending 'Running a clean install, tests and both builds locally'
# Use a new process with explicit error handling. A failed command inside an
# if-subshell would otherwise be able to continue to a later successful check.
if (
  cd "$tmp/source" &&
  unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN &&
  npm ci --prefer-offline --no-audit --no-fund &&
  npm run check &&
  npm run test:browser &&
  sh -n hosting/install.sh &&
  node --check hosting/serve.mjs &&
  sh -n scripts/verify-pr.sh
); then
  publish success 'Clean install, tests, builds, browser and hosting checks passed locally'
  echo "Posted a passing result for $sha."
else
  publish failure 'Local verification failed. See the output of npm run verify:pr.'
  exit 1
fi
