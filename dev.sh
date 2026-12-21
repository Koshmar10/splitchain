#!/usr/bin/env bash
# Local development in one command:
#   1. starts anvil (or reuses one already running on the port),
#   2. deploys the contracts to it,
#   3. exports the deployed addresses and ABIs to the frontend,
#   4. runs the frontend dev server (Vite).
# Ctrl+C stops the frontend and the anvil started by this script.
#
# Usage:  ./dev.sh
# Options (environment variables):
#   ANVIL_PORT=8545                        port of the local node
#   DEPLOY_SCRIPT=script/Deploy.s.sol     forge script to run, relative to contracts/
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANVIL_PORT="${ANVIL_PORT:-8545}"
RPC_URL="http://127.0.0.1:${ANVIL_PORT}"
DEPLOY_SCRIPT="${DEPLOY_SCRIPT:-script/Deploy.s.sol}"
# anvil account 0. This key is public: use it only on the local network.
ANVIL_KEY="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
LOG_DIR="$ROOT/contracts/.logs"

ANVIL_PID=""
cleanup() {
  if [[ -n "$ANVIL_PID" ]] && kill -0 "$ANVIL_PID" 2>/dev/null; then
    echo "==> Stopping anvil (pid $ANVIL_PID)"
    kill "$ANVIL_PID"
  fi
}
trap cleanup EXIT

# Libraries (git submodules) and frontend packages, on a fresh clone.
if [[ ! -e "$ROOT/contracts/lib/forge-std/src" ]]; then
  echo "==> Fetching contract libraries (git submodules)"
  git -C "$ROOT" submodule update --init --recursive
fi
if [[ ! -d "$ROOT/frontend/node_modules" ]]; then
  echo "==> Installing frontend packages"
  npm --prefix "$ROOT/frontend" install
fi

# 1. Local node.
if cast chain-id --rpc-url "$RPC_URL" >/dev/null 2>&1; then
  echo "==> Reusing the node already running on $RPC_URL (it will not be stopped)"
else
  mkdir -p "$LOG_DIR"
  echo "==> Starting anvil on $RPC_URL (log: contracts/.logs/anvil.log)"
  anvil --port "$ANVIL_PORT" >"$LOG_DIR/anvil.log" 2>&1 &
  ANVIL_PID=$!
  for _ in $(seq 1 50); do
    cast chain-id --rpc-url "$RPC_URL" >/dev/null 2>&1 && break
    kill -0 "$ANVIL_PID" 2>/dev/null || { echo "anvil exited, see contracts/.logs/anvil.log" >&2; exit 1; }
    sleep 0.2
  done
  cast chain-id --rpc-url "$RPC_URL" >/dev/null 2>&1 || { echo "anvil did not start in time" >&2; exit 1; }
fi

# 2. Contracts.
echo "==> Deploying $DEPLOY_SCRIPT"
mkdir -p "$LOG_DIR"
if ! (cd "$ROOT/contracts" && forge script "$DEPLOY_SCRIPT" --rpc-url "$RPC_URL" --broadcast \
        --private-key "$ANVIL_KEY") >"$LOG_DIR/deploy.log" 2>&1; then
  cat "$LOG_DIR/deploy.log" >&2
  echo "Deploy failed (log: contracts/.logs/deploy.log)" >&2
  exit 1
fi
grep -E "ONCHAIN EXECUTION|ListingFactory:|AssetNFT:" "$LOG_DIR/deploy.log" || true

# 3. Export addresses and ABIs.
echo "==> Exporting addresses and ABIs to the frontend"
node "$ROOT/frontend/scripts/export-contracts.mjs" 31337

# 4. Frontend (runs until Ctrl+C).
echo "==> Starting the frontend"
npm --prefix "$ROOT/frontend" run dev
