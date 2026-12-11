#!/usr/bin/env bash
# Runs a tauri-driver check against a debug build: run-check.sh <binary> [check script, default: check.py here].
# Uses a fresh scratch HOME each time.
set -euo pipefail
app=$(realpath "$1")
check=$(realpath "${2:-$(dirname "$0")/check.py}")
here=$(dirname "$(realpath "$0")")
tools=$(nix shell --inputs-from "$here/../../.." nixpkgs#xvfb-run nixpkgs#webkitgtk_4_1 -c sh -c 'command -v xvfb-run; command -v WebKitWebDriver')
xvfb=$(sed -n 1p <<<"$tools"); wkdriver=$(sed -n 2p <<<"$tools")
if curl -s localhost:4444/status > /dev/null; then
  echo "Port 4444 already has a WebDriver; stop it first." >&2
  exit 1
fi
scratch=$(mktemp -d)
driver=
trap 'if [ -n "$driver" ]; then kill -- "-$driver" 2>/dev/null; fi; rm -rf "$scratch"' EXIT
mkdir -p "$scratch/Desktop" "$scratch/.config"
echo 'XDG_DESKTOP_DIR="$HOME/Desktop"' > "$scratch/.config/user-dirs.dirs"
export HOME=$scratch XDG_DATA_HOME=$scratch/.local/share XDG_CONFIG_HOME=$scratch/.config APP=$app
setsid "$xvfb" -a /home/t3/.cargo/bin/tauri-driver --native-driver "$wkdriver" > "$scratch/driver.log" 2>&1 &
driver=$!
for _ in $(seq 50); do curl -s localhost:4444/status > /dev/null && break; sleep 0.2; done
if ! kill -0 "$driver" 2>/dev/null; then
  echo "tauri-driver didn't start:" >&2
  cat "$scratch/driver.log" >&2
  exit 1
fi
python3 -I "$check"
