import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { github, repository } from './delivery-github.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const removed = git('diff', '--diff-filter=D', '--name-only', 'HEAD^', 'HEAD', '--', '.changeset');
const sources = new Set();
for (const path of removed.split('\n').filter(path => /^\.changeset\/[^/]+\.md$/.test(path))) {
  const sha = git('log', '-1', '--format=%H', '--diff-filter=A', 'HEAD^', '--', path);
  if (sha) sources.add(sha);
}

const heads = new Set();
for (const sha of sources) {
  for (const pr of github(`repos/${repository}/commits/${sha}/pulls`)) {
    if (pr.merged_at && pr.base.ref === process.env.DEFAULT_BRANCH) heads.add(pr.head.sha);
  }
}
appendFileSync(process.env.GITHUB_OUTPUT, `heads=${JSON.stringify([...heads])}\n`);
