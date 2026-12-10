#!/usr/bin/env bash
# Write run=true when any of the named projects is affected. First pushes
# have no usable base. Let Nx errors fail the job so checks can't skip silently.
set -euo pipefail

if [[ -z "${NX_BASE:-}" || "$NX_BASE" == 0000000000000000000000000000000000000000 ]]; then
  affected=true
else
  nx_args=(--affected --base="$NX_BASE" --head="${NX_HEAD:-HEAD}" --json)
  matches_requested() {
    node -e '
      const projects = JSON.parse(process.argv[1]);
      console.log(process.argv.slice(2).some((name) => projects.includes(name)));
    ' "$@"
  }

  projects="$(npx --no nx show projects "${nx_args[@]}")"
  affected="$(matches_requested "$projects" "$@")"
  if [[ "$affected" == true && -n "${NX_TARGET:-}" ]]; then
    # Project selection scopes lockfile changes to dependency consumers.
    # Task selection additionally rules out unrelated source files.
    task_projects="$(npx --no nx show projects "${nx_args[@]}" -t "$NX_TARGET")"
    projects="$(node -e '
      const [projects, taskProjects] = process.argv.slice(1).map((value) => JSON.parse(value));
      console.log(JSON.stringify(projects.filter((name) => taskProjects.includes(name))));
    ' "$projects" "$task_projects")"
    affected="$(matches_requested "$projects" "$@")"
  fi
fi

echo "Affected ($*): $affected"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "run=$affected" >> "$GITHUB_OUTPUT"
fi
