#!/usr/bin/env bash
# Write run=true when any of the named projects is affected. First pushes
# have no usable base. Let Nx errors fail the job so checks can't skip silently.
set -euo pipefail

if [[ -z "${NX_BASE:-}" || "$NX_BASE" == 0000000000000000000000000000000000000000 ]]; then
  affected=true
else
  projects="$(npx --no nx show projects --affected --base="$NX_BASE" --head="${NX_HEAD:-HEAD}" --json)"
  affected="$(node -e '
    const projects = JSON.parse(process.argv[1]);
    console.log(process.argv.slice(2).some((name) => projects.includes(name)));
  ' "$projects" "$@")"
fi

echo "Affected ($*): $affected"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "run=$affected" >> "$GITHUB_OUTPUT"
fi
