#!/usr/bin/env bash
# Tear down rs-dev Azure resources and re-gate CI deploy jobs.
# Run after a pilot completes; restores the 'platform offline by design' state.
#
# Usage:
#   bash scripts/azure-teardown.sh            # do it
#   bash scripts/azure-teardown.sh --dry-run  # print commands, do not execute

set -euo pipefail

DRY_RUN=0
if [[ ${1:-} == '--dry-run' ]]; then
  DRY_RUN=1
  echo '[dry-run] no commands will execute'
fi

run() {
  echo "$ $*"
  if [[ $DRY_RUN -eq 0 ]]; then
    eval "$*"
  fi
}

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

# 1. Delete the rs-dev resource group (async; budget alert vanishes with the RG)
run 'az group delete --name rs-dev --yes --no-wait'

# 2. Re-gate the two deploy workflows (idempotent: skip if already gated)
for wf in .github/workflows/deploy-functions.yml .github/workflows/deploy-dashboard.yml; do
  if grep -q 'if: false && ' "$wf"; then
    echo "[skip] $wf already gated"
  else
    run "sed -i 's|if: github\.|if: false \&\& github.|' '$wf'"
  fi
done

# 3. Update CLAUDE.md Platform Status line back to torn-down
TODAY=$(date +%Y-%m-%d)
if grep -q 'Azure dev environment torn down' CLAUDE.md; then
  echo '[skip] CLAUDE.md already reflects torn-down state'
else
  run "sed -i 's|Azure dev environment \*\*active\*\* for Sprint 7 pilot|Azure dev environment torn down $TODAY|' CLAUDE.md"
fi

# 4. Commit + push the re-gating (only if there are changes)
if [[ -n "$(git status --porcelain .github/workflows/ CLAUDE.md 2>/dev/null)" ]]; then
  run 'git add .github/workflows/deploy-functions.yml .github/workflows/deploy-dashboard.yml CLAUDE.md'
  run "git commit -m 'ci: re-gate Deploy workflows post-pilot; CLAUDE.md torn-down $TODAY'"
  run 'git push origin main'
else
  echo '[skip] no workflow / CLAUDE.md changes to commit'
fi

echo 'teardown complete'
