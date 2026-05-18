#!/usr/bin/env bash
# Source of truth: packages/dashboard/src/lib/agent.ts. Derived — update there first.
# RunState Agent installer — curl-pipe-bash
# Usage: curl -fsSL https://stage.runstate.one/install.sh | sudo bash -s -- --token <TOKEN> --controller <URL>
set -euo pipefail

AGENT_VERSION="0.1.1"

TOKEN=""
CONTROLLER=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --token)      TOKEN="$2";      shift 2 ;;
    --controller) CONTROLLER="$2"; shift 2 ;;
    *)
      printf "Unknown argument: %s\n" "$1" >&2
      printf "Usage: %s --token <TOKEN> --controller <URL>\n" "$0" >&2
      exit 1 ;;
  esac
done

# Normalise controller URL — prepend https:// if no protocol given
[[ "$CONTROLLER" != http://* && "$CONTROLLER" != https://* ]] && CONTROLLER="https://$CONTROLLER"

if [[ -z "$TOKEN" || -z "$CONTROLLER" ]]; then
  printf "Error: --token and --controller are required.\n" >&2
  printf "Usage: %s --token <TOKEN> --controller <URL>\n" "$0" >&2
  exit 1
fi

# Collect credentials from /dev/tty — works even when stdin is a pipe from curl
printf "UniFi username: " >/dev/tty
read -r UNIFI_USERNAME </dev/tty

printf "UniFi password: " >/dev/tty
read -rs UNIFI_PASSWORD </dev/tty
printf "\n" >/dev/tty

printf "\n==> Installing RunState Agent v%s\n\n" "$AGENT_VERSION"

# Check Node.js >=18; install via NodeSource if absent or too old
if command -v node &>/dev/null && node -e 'process.exit(parseInt(process.version.slice(1)) < 18 ? 1 : 0)' 2>/dev/null; then
  printf "==> Node.js %s ready.\n" "$(node --version)"
else
  printf "==> Node.js 18+ not found — installing via NodeSource LTS...\n"
  curl -fsSL https://deb.nodesource.com/setup_lts.x | bash -
  apt-get install -y nodejs
  printf "==> Node.js %s installed.\n" "$(node --version)"
fi

printf "==> Installing @runstate/agent@%s from npm...\n" "$AGENT_VERSION"
npm install -g "@runstate/agent@${AGENT_VERSION}"

printf "==> Configuring agent...\n"
runstate-agent install \
  --token "$TOKEN" \
  --controller "$CONTROLLER" \
  --username "$UNIFI_USERNAME" \
  --password "$UNIFI_PASSWORD"
