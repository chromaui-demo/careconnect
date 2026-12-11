import { appendFileSync, writeFileSync } from 'node:fs';
import { github, repository, runUrl } from './delivery-github.mjs';
import { RELEASE_UNITS } from './release-units.mjs';

const sha = process.env.COMMIT;
if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error('Expected a full commit SHA.');
const repoApi = `repos/${repository}`;
const prNumber = process.env.PR_NUMBER;
const pulls = /^\d+$/.test(prNumber)
  ? [github(`${repoApi}/pulls/${prNumber}`)]
  : github(`${repoApi}/commits/${sha}/pulls`);
const pr = pulls.find(pr => pr.head.sha === sha && pr.base.repo.full_name === repository);
if (!pr) process.exit(0);
const statuses = new Map();
for (const status of github(`${repoApi}/commits/${sha}/status?per_page=100`).statuses) {
  statuses.set(status.context, status);
}

// Read only named workflows and their latest attempts. PR metadata and check
// output are data. They never select the code executed by this workflow.
const workflows = ['ci.yml', 'chromatic.yml', 'chromatic-native.yml', 'merge-guard.yml'];
const jobs = new Map();
for (const workflow of workflows) {
  const { workflow_runs: runs } = github(`${repoApi}/actions/workflows/${workflow}/runs?event=pull_request&head_sha=${sha}&per_page=10`);
  const run = runs.find(run => run.pull_requests.length === 0 || run.pull_requests.some(item => item.number === pr.number));
  if (!run) continue;
  for (const job of github(`${repoApi}/actions/runs/${run.id}/jobs?per_page=100`).jobs) {
    jobs.set(job.name, job);
  }
}

function workflowCheck(name, { step, skipReason, failureOwner = 'agent' } = {}) {
  const job = jobs.get(name);
  if (!job) return { name, state: 'pending', reason: 'Waiting for the workflow', owner: 'ci', url: pr.html_url };
  const task = step ? job.steps.find(item => item.name.startsWith(step)) : job;
  const state = job.conclusion === 'success' && task && task.conclusion === 'skipped' ? 'skipped' :
    job.conclusion || 'pending';
  const failedStep = job.steps.find(item => item.conclusion === 'failure')?.name;
  const reason = state === 'skipped' ? skipReason :
    state === 'failure' ? `${failedStep || name} failed` :
    state === 'pending' ? 'Workflow running' : null;
  const failureKind = state === 'failure' ?
    /install|setup|checkout|upload|download/i.test(failedStep || '') ? 'infrastructure' : 'verification' : null;
  return { name, state, reason, failureKind,
    owner: state === 'failure' ? failureOwner : state === 'pending' ? 'ci' : null, url: job.html_url };
}

function externalCheck(name, optional = false) {
  const status = statuses.get(name);
  if (!status) return { name, state: optional ? 'not-reported' : 'pending', owner: optional ? null : 'ci', reason: 'No status from Chromatic', url: null };
  const reason = status.description || null;
  const human = /review|unaccepted|changes detected|[1-9]\d* (?:visual )?changes/i.test(reason || '') && !/compar|no changes|unchanged/i.test(reason || '');
  const state = /^Skipped build/i.test(reason || '') ? 'skipped' : status.state;
  const owner = state === 'pending' ? human ? 'visual-reviewer' : 'ci' :
    state === 'failure' && human ? 'visual-reviewer' :
    ['failure', 'error'].includes(state) ? 'agent' : null;
  return { name, state, owner, reason, url: status.target_url };
}

const mobile = workflowCheck('Build Storybook (Android)', { skipReason: 'Android build inputs did not change, or the native project is disabled' });
const sharedChecks = [
  workflowCheck('All units passed'), workflowCheck('No do-not-merge label', { failureOwner: 'maintainer' }),
  workflowCheck('Visual regression review'), workflowCheck('Vitest visual tests'),
  ...['CareConnect', 'CareConnect – Vitest'].flatMap(project =>
    ['UI Tests', 'UI Review'].map(check => externalCheck(`${check}: ${project}`))),
];
const nativeChecks = [mobile, workflowCheck('Visual regression review (React Native)', {
  skipReason: 'No Android artifact was required',
}), ...['UI Tests', 'UI Review'].map(check => externalCheck(`${check}: CareConnect – React Native`, mobile.state === 'skipped'))];
const units = Object.fromEntries(RELEASE_UNITS.map(({ name, unit, deployable }) => {
  const key = unit || name.replace('@careconnect/', '');
  return [key, {
    checks: [workflowCheck(key, { step: 'Typecheck, test, build', skipReason: 'Documentation-only or outside the affected Nx graph' }),
      ...(key === 'portal-mobile' || key === 'design-system-native' ? nativeChecks : [])],
    deployment: deployable ? Object.fromEntries(['staging', 'production'].map(environment => {
      const status = statuses.get(`delivery/${environment}/${key}`);
      return [environment, status ? { state: status.state, reason: status.description, url: status.target_url } : null];
    })) : null,
  }];
}));
const releaseNext = Object.entries(units).flatMap(([unit, evidence]) => {
  const staging = evidence.deployment?.staging;
  const production = evidence.deployment?.production;
  if (production?.state === 'failure') return [{ name: `${unit} production`, ...production, owner: 'release-operator' }];
  if (staging?.state === 'pending') return [{ name: `${unit} staging visual review`, ...staging, owner: staging.reason.startsWith('Visual reviewer') ? 'visual-reviewer' : 'ci' }];
  if (staging?.state === 'failure' || staging?.state === 'error') return [{ name: `${unit} staging`, ...staging, owner: 'release-operator' }];
  return [];
});
const checks = [...releaseNext, ...sharedChecks, ...Object.values(units).flatMap(unit => unit.checks)];
const attention = checks.find(check => check.owner === 'visual-reviewer') ||
  checks.find(check => check.state === 'failure' || check.state === 'error') ||
  checks.find(check => check.state === 'pending');
const evidence = {
  schemaVersion: 1, sha, pullRequest: pr.number, pullRequestUrl: pr.html_url, runUrl, sharedChecks, units,
  next: attention ? { owner: attention.owner, reason: attention.reason, url: attention.url } :
    { owner: null, reason: 'Reported PR checks are complete', url: pr.html_url },
};
const state = attention ? (['failure', 'error'].includes(attention.state) ? 'failure' : 'pending') : 'success';
writeFileSync('delivery-pr.json', JSON.stringify(evidence, null, 2) + '\n');
const description = attention ? `${attention.owner || 'CI'}: ${attention.name}` : 'PR checks complete; open for unit and release evidence';
appendFileSync(process.env.GITHUB_OUTPUT, `exists=true\nsha=${sha}\nstate=${state}\ndescription=${description.slice(0, 140)}\n`);
appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Delivery for PR #${pr.number}\n\nNext: ${description}\n`);
