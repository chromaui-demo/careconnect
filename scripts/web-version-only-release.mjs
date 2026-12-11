#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { reportVersionOnlyRelease, versionOnlyWorkspaces } from './version-only-release.mjs';

// Web Storybook uses fixed app version fixtures. Keep capturing on main
// when a package outside these deployed apps has changed version.
const webAppWorkspaces = new Set(['apps/api', 'apps/ehr', 'apps/portal']);

export function isVersionOnlyRelease(options) {
  if (options.event === 'pull_request' && options.branch === 'changeset-release/main') {
    return versionOnlyWorkspaces(options) !== null;
  }
  if (options.event !== 'push' || options.branch !== 'main') return false;

  const workspaces = versionOnlyWorkspaces({ ...options, requireAncestor: true });
  return workspaces !== null && [...workspaces].every(workspace => webAppWorkspaces.has(workspace));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  reportVersionOnlyRelease(isVersionOnlyRelease);
}
