#!/usr/bin/env bash
# Re-record media/demo.gif.
#
# Requires vhs (brew install vhs). The recording runs against a throwaway agent
# directory and HOME so the frames show only this extension — not whatever else
# happens to be installed on the machine doing the recording.
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
tape="${1:-media/demo.tape}"
sandbox="$(mktemp -d "${TMPDIR:-/tmp}/pi-buddy-demo.XXXXXX")"
trap 'rm -rf "$sandbox"' EXIT

mkdir -p "$sandbox/agent/themes" "$sandbox/home"

cat >"$sandbox/agent/settings.json" <<'JSON'
{
  "theme": "nord-pop",
  "defaultProvider": "anthropic",
  "defaultModel": "claude-opus-5",
  "packages": []
}
JSON

# Pre-trust the repo so the recording does not open the trust prompt.
printf '{\n  "%s": true\n}\n' "$repo" >"$sandbox/agent/trust.json"

# A model catalogue makes the header show a model name instead of "unknown".
# No credentials are copied and the tape never sends a prompt.
if [ -f "${REAL_HOME:-$HOME}/.pi/agent/models-store.json" ]; then
	cp "${REAL_HOME:-$HOME}/.pi/agent/models-store.json" "$sandbox/agent/"
fi
if [ -f "${REAL_HOME:-$HOME}/.pi/agent/themes/nord-pop.json" ]; then
	cp "${REAL_HOME:-$HOME}/.pi/agent/themes/nord-pop.json" "$sandbox/agent/themes/"
fi

export PI_BUDDY_REPO="$repo"
export HOME="$sandbox/home"
export PI_CODING_AGENT_DIR="$sandbox/agent"
export PI_OFFLINE=1
export PI_SKIP_VERSION_CHECK=1
export ANTHROPIC_API_KEY=demo-key-never-used

cd "$repo"
vhs "$tape"
