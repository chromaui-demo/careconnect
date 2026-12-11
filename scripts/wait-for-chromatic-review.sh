#!/usr/bin/env bash
# Waits until a Chromatic build's changes have been reviewed, by polling the
# "UI Tests: …" commit status Chromatic posts for that build. Used by
# deploy.yml between staging and production: production deploys only once
# every visual change the staging run captured has been accepted.
#
#   pending  changes still need a decision (or the build is running) → wait
#   success  nothing changed, or every change was accepted           → exit 0
#   failure  a change was denied, or the build broke                 → exit 1
#   error
#
# Usage: wait-for-chromatic-review.sh <commit-sha> <build-url> [wait-minutes]
# Needs GH_TOKEN (statuses: read) and GH_REPO (owner/name). ALREADY_ACCEPTED=true
# (Chromatic skipped the upload: this commit's last build on the branch was
# already accepted, e.g. when a deploy is re-run) passes without a build URL.
set -euo pipefail

SHA=${1:-}
BUILD_URL=${2:-}
WAIT_MINUTES=${3:-60}
POLL_SECONDS=${POLL_SECONDS:-30}

publish_delivery_status() {
  [ -n "${DELIVERY_CONTEXT:-}" ] && [ -n "$SHA" ] || return 0
  local head
  while IFS= read -r head; do
    gh api --method POST "repos/$GH_REPO/statuses/$head" \
      -f context="$DELIVERY_CONTEXT" -f state="$1" -f description="$2" \
      -f target_url="${BUILD_URL:-$GITHUB_SERVER_URL/$GH_REPO/actions/runs/$GITHUB_RUN_ID}" >/dev/null ||
      echo "::warning::Could not publish delivery evidence for $head."
    if [[ "$head" != "$SHA" ]]; then
      gh workflow run delivery-evidence.yml --repo "$GH_REPO" -f sha="$head" >/dev/null ||
        echo "::warning::Could not refresh the PR delivery evidence."
    fi
  done < <(jq -r --arg sha "$SHA" '[$sha] + map(select(test("^[a-f0-9]{40}$"))) | unique[]' <<<"${ORIGIN_HEADS:-[]}")
}

if [ "${ALREADY_ACCEPTED:-}" = true ]; then
  publish_delivery_status success "Chromatic already accepted this staged commit"
  echo "Visual review passed: Chromatic skipped the upload because this commit's last build on the branch was already accepted."
  exit 0
fi

if [ -z "$BUILD_URL" ] || [ -z "$SHA" ]; then
  publish_delivery_status error "Staging did not produce a Chromatic build"
  echo "::error::The staging run produced no Chromatic build, so its snapshots cannot be reviewed. Check its 'Publish end-to-end snapshots to Chromatic' step (a Chromatic outage or a missing CHROMATIC_PLAYWRIGHT_PROJECT_TOKEN), then re-run this deploy."
  exit 1
fi

# The newest status Chromatic posted for this build. A commit can carry several
# builds (one per unit deployed from it), so match the build's own link.
latest_status() {
  gh api --paginate "repos/$GH_REPO/commits/$SHA/statuses?per_page=100" \
    --jq ".[] | select((.context | startswith(\"UI Tests:\")) and .target_url == \"$BUILD_URL\")
              | [.created_at, .state, .description] | @tsv" \
    | sort -r | awk 'NR == 1'
}

deadline=$(( $(date +%s) + WAIT_MINUTES * 60 ))
published_pending=""
last=""
while :; do
  status=$(latest_status)
  state=$(cut -f2 <<<"$status")
  description=$(cut -f3- <<<"$status")
  state=${state:-none}
  if [ "$state $description" != "$last" ]; then
    echo "$(date -u +%H:%M:%S) $state — ${description:-waiting for Chromatic to report}"
    last="$state $description"
  fi
  case "$state" in
    success)
      publish_delivery_status success "Staging visual review passed"
      echo "Visual review passed: $description"
      exit 0 ;;
    failure|error)
      publish_delivery_status "$state" "Chromatic stopped staging promotion; see build"
      echo "::error::Chromatic reports \"$description\" for $BUILD_URL. A denied change or a broken build stops the release: fix it and release again."
      exit 1 ;;
  esac
  if [[ "$state" == pending ]]; then
    message="Chromatic is capturing snapshots"
    lowercase_description=$(tr '[:upper:]' '[:lower:]' <<<"$description")
    if [[ "$lowercase_description" =~ changes|review ]] && [[ ! "$lowercase_description" =~ comparing|no\ changes|unchanged ]]; then
      message="Visual reviewer: decide on the staging snapshots"
    fi
    if [[ "$message" != "$published_pending" ]]; then
      publish_delivery_status pending "$message"
      printf '[Staging Chromatic build](%s) — %s\n' "$BUILD_URL" "$message" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
      published_pending="$message"
    fi
  fi
  if [ "$(date +%s)" -ge "$deadline" ]; then
    publish_delivery_status failure "Visual review timed out; review the build and rerun the gate"
    echo "::error::No decision within $WAIT_MINUTES minutes on $BUILD_URL (${description:-no status}). Review it in Chromatic, then re-run this job (Re-run failed jobs) to deploy production."
    exit 1
  fi
  sleep "$POLL_SECONDS"
done
