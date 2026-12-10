#!/usr/bin/env bash
# Print a digest of the inputs that can differ between builds of the same ref.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/build-environment.sh"

CONFIG_FILE="${1:?Expected a deployment config file}"
UNIT="${2:?Expected api, ehr, or portal}"
cd "$SCRIPT_DIR/.."

frontend_inputs=""
deploy_mode=""
case "$UNIT" in
  api) ;; # The API reads its environment at runtime.
  ehr|portal)
    cc_load_build_environment "$CONFIG_FILE" >/dev/null
    deploy_mode="$DEPLOY_MODE"
    frontend_inputs="$(CI=true NODE_ENV=production node scripts/nx-build-environment.mjs)"
    ;;
  *)
    echo "Unknown deploy unit: $UNIT" >&2
    exit 1
    ;;
esac

node_runtime="$(node -p 'JSON.stringify([process.version, process.platform, process.arch])')"
npm_version="$(npm --version)"
printf '%s\0' "$UNIT" "$node_runtime" "$npm_version" "$deploy_mode" "$frontend_inputs" |
  sha256sum | cut -d ' ' -f 1
