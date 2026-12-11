import { execFileSync } from 'node:child_process';

export const repository = process.env.GITHUB_REPOSITORY;
export const runUrl = `${process.env.GITHUB_SERVER_URL}/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}`;

export function github(path, body) {
  const args = ['api', path];
  if (body) args.push('--method', 'POST', '--input', '-');
  const result = execFileSync('gh', args, {
    encoding: 'utf8',
    input: body ? JSON.stringify(body) : undefined,
    maxBuffer: 8 * 1024 * 1024,
  });
  return result ? JSON.parse(result) : null;
}

export function commitStatus(sha, context, state, description, targetUrl) {
  return github(`repos/${repository}/statuses/${sha}`, {
    context, state, description, target_url: targetUrl,
  });
}
