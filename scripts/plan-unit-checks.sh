#!/usr/bin/env bash
set -euo pipefail

affected='["*"]'
if [[ "$DOCS_ONLY" == true ]]; then
  affected='[]'
elif [[ "$NEEDS_GRAPH" == true ]]; then
  affected="$(npx --no nx show projects --affected --base="$NX_BASE" --head=HEAD --json)"
fi

projects='["*"]'
if [[ "$GITHUB_EVENT_NAME" == pull_request ]]; then
  projects="$affected"
fi

affected_design_system="$(node -e '
  const projects = JSON.parse(process.argv[1]);
  if (!Array.isArray(projects)) throw new Error("Expected the Nx project list.");
  console.log(projects.includes("*") || projects.includes("@careconnect/design-system"));
' "$affected")"

visual=false
reason="The web design system is outside the affected Nx graph."
if [[ "$DOCS_ONLY" == true ]]; then
  reason="Documentation-only pull request."
elif [[ "$VERSION_ONLY" == true ]]; then
  reason="Verified version-only release with no web rendering changes."
elif [[ "$affected_design_system" == true ]]; then
  visual=true
  reason="The web design system is affected or no narrower selection is available."
fi

echo "projects=$projects" >> "$GITHUB_OUTPUT"
echo "visual=$visual" >> "$GITHUB_OUTPUT"
echo "Projects selected for verification: $projects" >> "$GITHUB_STEP_SUMMARY"
echo "Vitest capture: $visual. $reason" >> "$GITHUB_STEP_SUMMARY"
