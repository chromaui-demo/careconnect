#!/usr/bin/env bash

# Shared by the build and the promotion check so defaults and overrides agree.
cc_load_build_environment() {
  local requested_mode="${DEPLOY_MODE:-}"
  # shellcheck disable=SC1090
  source "$1"
  if [[ -n "$requested_mode" ]]; then
    DEPLOY_MODE="$requested_mode"
  fi

  if [[ "$DEPLOY_MODE" == path ]]; then
    export VITE_EHR_BASE="${EHR_BASE_PATH:-/ehr/}"
    export VITE_PORTAL_BASE="${PORTAL_BASE_PATH:-/}"
  else
    export VITE_EHR_BASE=/
    export VITE_PORTAL_BASE=/
  fi
}
