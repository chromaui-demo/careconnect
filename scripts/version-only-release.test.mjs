import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { canSkipNativeVersionRelease } from './native-version-only-release.mjs';
import { isVersionOnlyRelease } from './web-version-only-release.mjs';

test('only verified release metadata skips captures', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'careconnect-release-diff-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const write = (path, data) => {
    mkdirSync(join(cwd, path, '..'), { recursive: true });
    writeFileSync(join(cwd, path), typeof data === 'string' ? data : JSON.stringify(data));
  };
  const manifest = (version) => ({ name: '@careconnect/portal', version, dependencies: { react: '^19.0.0' } });
  const lock = (version) => ({ lockfileVersion: 3, packages: {
    'apps/portal': manifest(version),
    'apps/api': { version: '1.0.0' },
    'apps/ehr': { version: '1.0.0' },
    'packages/design-system': { version: '1.0.0' },
    'node_modules/react': { version: '19.0.0', integrity: 'original' },
  } });
  git('init', '-q');
  git('config', 'user.email', 'martin@chromatic.com');
  git('config', 'user.name', 'Release tests');
  write('apps/portal/package.json', manifest('1.0.0'));
  write('apps/portal/CHANGELOG.md', '# Changelog\n');
  write('apps/api/package.json', { name: '@careconnect/api', version: '1.0.0' });
  write('apps/ehr/package.json', { name: '@careconnect/ehr', version: '1.0.0' });
  write('packages/design-system/package.json', { name: '@careconnect/design-system', version: '1.0.0' });
  write('apps/portal-mobile/package.json', { name: '@careconnect/portal-mobile', version: '1.0.0' });
  write('packages/design-system-native/package.json', { name: '@careconnect/design-system-native', version: '1.0.0' });
  write('package-lock.json', lock('1.0.0'));
  write('.changeset/release-note.md', '---\n"@careconnect/portal": patch\n---\nFix login.\n');
  write('.changeset/README.md', '# Changesets\n');
  git('add', '.');
  git('commit', '-qm', 'Initial fixture');
  const base = git('rev-parse', 'HEAD');

  const options = (overrides = {}) => ({
    cwd, event: 'pull_request', branch: 'changeset-release/main', base,
    head: git('rev-parse', 'HEAD'), ...overrides,
  });
  const check = (overrides) => isVersionOnlyRelease(options(overrides));
  const scenario = async (name, mutate, expected, nativeExpected = expected, webMainExpected = expected) => t.test(name, () => {
    git('reset', '--hard', base);
    git('clean', '-fdq');
    write('apps/portal/package.json', manifest('1.0.1'));
    write('apps/portal/CHANGELOG.md', '# Changelog\n\n## 1.0.1\nFix login.\n');
    write('package-lock.json', lock('1.0.1'));
    rmSync(join(cwd, '.changeset/release-note.md'));
    mutate();
    git('add', '.');
    git('commit', '-qm', 'Release fixture');
    assert.equal(check(), expected);
    assert.equal(check({ event: 'push', branch: 'main' }), webMainExpected);
    assert.equal(canSkipNativeVersionRelease(options()), nativeExpected);
    assert.equal(canSkipNativeVersionRelease(options({ event: 'push' })), nativeExpected);
    assert.equal(canSkipNativeVersionRelease(options({ event: 'merge_group' })), nativeExpected);
  });

  await scenario('generated version, changelog, lockfile and consumed changeset', () => {}, true);
  assert.equal(check({ event: 'push' }), false, 'only main pushes can skip');
  assert.equal(check({ event: 'push', branch: 'main', base: '0'.repeat(40) }), false);
  await scenario('batched API, EHR and Portal version bumps skip on main', () => {
    write('apps/api/package.json', { name: '@careconnect/api', version: '1.0.1' });
    write('apps/ehr/package.json', { name: '@careconnect/ehr', version: '1.0.1' });
    const data = lock('1.0.1');
    data.packages['apps/api'].version = '1.0.1';
    data.packages['apps/ehr'].version = '1.0.1';
    write('package-lock.json', data);
  }, true);
  const releaseHead = git('rev-parse', 'HEAD');
  git('checkout', '--detach', base);
  write('unrelated.txt', 'different history');
  git('add', '.');
  git('commit', '-qm', 'Unrelated history');
  const divergentBase = git('rev-parse', 'HEAD');
  assert.equal(check({ event: 'push', branch: 'main', base: divergentBase, head: releaseHead }), false);
  await scenario('web design-system version still publishes Storybook on main', () => {
    write('packages/design-system/package.json', { name: '@careconnect/design-system', version: '1.0.1' });
    write('package-lock.json', lock('1.0.0'));
  }, true, true, false);
  assert.equal(canSkipNativeVersionRelease(options({ event: 'workflow_dispatch' })), false);
  assert.equal(canSkipNativeVersionRelease(options({ event: 'push', base: '' })), false);
  assert.equal(canSkipNativeVersionRelease(options({ branch: 'feature/login' })), false);
  await scenario('mobile version changes the Android Storybook', () => {
    write('package-lock.json', lock('1.0.0'));
    write('apps/portal-mobile/package.json', { name: '@careconnect/portal-mobile', version: '1.0.1' });
  }, true, false, false);
  await scenario('native library version changes the Android Storybook', () => {
    write('package-lock.json', lock('1.0.0'));
    write('packages/design-system-native/package.json', { name: '@careconnect/design-system-native', version: '1.0.1' });
  }, true, false, false);
  assert.equal(check({ event: 'merge_group' }), false, 'merge queue always captures');
  assert.equal(check({ branch: 'feature/login' }), false);
  assert.equal(check({ base: '' }), false);
  assert.equal(check({ base: 'missing-ref' }), false);
  assert.equal(check({ head: base }), false, 'empty diff never skips');
  await scenario('source added on the release branch', () => write('apps/portal/src/login.ts', 'changed'), false);
  await scenario('workflow added on the release branch', () => write('.github/workflows/test.yml', 'changed'), false);
  await scenario('manifest dependency changed', () => write('apps/portal/package.json', {
    ...manifest('1.0.1'), dependencies: { react: '^19.1.0' },
  }), false);
  await scenario('manifest script changed', () => write('apps/portal/package.json', {
    ...manifest('1.0.1'), scripts: { build: 'different-command' },
  }), false);
  await scenario('resolved dependency changed', () => {
    const data = lock('1.0.1');
    data.packages['node_modules/react'].version = '19.1.0';
    write('package-lock.json', data);
  }, false);
  await scenario('unchanged lockfile from Changesets', () => write('package-lock.json', lock('1.0.0')), true);
  await scenario('changed lockfile does not match workspace version', () => write('package-lock.json', lock('1.0.2')), false);
  await scenario('new changeset added', () => write('.changeset/new.md', 'another change'), false);
  await scenario('changeset instructions deleted', () => rmSync(join(cwd, '.changeset/README.md')), false);
  await scenario('unrelated changelog changed', () => write('apps/ehr/CHANGELOG.md', 'changed'), false);
  await scenario('invalid manifest', () => write('apps/portal/package.json', '{'), false);
  await scenario('file mode changed', () => chmodSync(join(cwd, 'apps/portal/package.json'), 0o755), false);
  await scenario('no actual version bump', () => {
    write('apps/portal/package.json', manifest('1.0.0'));
    write('package-lock.json', lock('1.0.0'));
  }, false);
  await scenario('new workspace added', () => {
    write('packages/new/package.json', { name: '@careconnect/new', version: '1.0.0' });
  }, false); // Adding a package requires normal validation.
});
