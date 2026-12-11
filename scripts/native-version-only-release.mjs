#!/usr/bin/env node
import { pathToFileURL } from 'node:url';
import { reportVersionOnlyRelease, versionOnlyWorkspaces } from './version-only-release.mjs';

// The Android Storybook displays the mobile app and native library versions.
export function canSkipNativeVersionRelease(options) {
  const isReleasePr = options.event === 'pull_request' && options.branch === 'changeset-release/main';
  const isMainOrQueue = options.event === 'push' || options.event === 'merge_group';
  if (!isReleasePr && !isMainOrQueue) return false;
  const changed = versionOnlyWorkspaces({ ...options, requireAncestor: isMainOrQueue });
  return changed !== null && !changed.has('apps/portal-mobile') && !changed.has('packages/design-system-native');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  reportVersionOnlyRelease(canSkipNativeVersionRelease);
}
