import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { commitStatus, github, repository, runUrl } from './delivery-github.mjs';

const { UNIT: unit, ENVIRONMENT: environment, RELEASE_REF: ref, JOBS } = process.env;
if (process.argv[2] === '--publish') {
  publish(JSON.parse(readFileSync('delivery-deployment.json', 'utf8')));
} else {
  collect();
}

function elapsedSeconds(start, end) {
  const seconds = (Date.parse(end) - Date.parse(start)) / 1000;
  return seconds >= 0 ? seconds : null;
}

function collect() {
  const jobs = JSON.parse(JOBS);
  const lane = jobs[environment];
  const staging = jobs.staging.outputs;
  const outputs = lane.outputs;
  const sha = outputs['source-sha'] || staging['source-sha'] || jobs['package-staging'].outputs['source-sha'];
  const originHeads = JSON.parse(process.env.ORIGIN_HEADS || '[]').filter(head => /^[a-f0-9]{40}$/.test(head));
  const attempt = process.env.GITHUB_RUN_ATTEMPT;
  const jobsUrl = `repos/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}/attempts/${attempt}/jobs?per_page=100`;
  const jobsForLane = github(jobsUrl).jobs.filter(job =>
    job.name.startsWith(`${environment} / `) && job.conclusion !== 'skipped');
  const verify = outputs.verification || 'skipped';
  const deployed = outputs.deployed === 'success';
  const deployedSuccessfully = deployed && lane.result === 'success';
  const packageJob = environment === 'staging' ? jobs['package-staging'] : jobs['package-production'];
  const state = packageJob.result === 'failure' ? 'failure' : deployedSuccessfully ? 'success' : lane.result;
  const evidence = {
    schemaVersion: 1, unit, environment, ref, sha: sha || null, state, runUrl, originHeads,
    deployment: { state: outputs.deployed || null, url: outputs['environment-url'] || null },
    timings: jobsForLane.map(job => ({
      job: job.name, runner: job.labels.includes('careconnect-lan') ? 'lan' : 'hosted',
      queuedSeconds: elapsedSeconds(job.created_at, job.started_at),
      runningSeconds: elapsedSeconds(job.started_at, job.completed_at),
      url: job.html_url,
    })),
    visualReview: { state: jobs['visual-review'].result, url: staging['chromatic-build-url'] || null },
    verification: { state: verify, runner: outputs['verification-runner'] || null,
      artifactUrl: outputs['test-report-url'] || null },
    artifact: { id: outputs['artifact-id'] || null, sha256: outputs['artifact-sha256'] || null,
      promoted: environment === 'production' && Boolean(outputs['artifact-sha256']) &&
        outputs['artifact-sha256'] === staging['artifact-sha256'] },
    smoke: environment === 'production' ? outputs.smoke || 'skipped' : null,
    next: {
      owner: state === 'success' || state === 'skipped' ? null : verify === 'failure' ? 'agent' : 'release-operator',
      reason: state === 'success' ? 'Deploy completed' : state === 'skipped' ? 'Upstream gate did not select this deployment' :
        verify === 'failure' ? 'Playwright failed. Inspect traces and rollback outcome.' : 'Inspect the package, deploy, and verification jobs.',
    },
  };

  writeFileSync('delivery-deployment.json', JSON.stringify(evidence, null, 2) + '\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${unit} · ${environment}\n\n` +
    `- Result: ${state}\n- Playwright: ${verify}\n- Tarball SHA-256: \`${evidence.artifact.sha256 ?? 'unavailable'}\`\n` +
    (evidence.visualReview.url ? `- [Chromatic build](${evidence.visualReview.url})\n` : ''));
}

function publish(evidence) {
  const { sha, originHeads, state } = evidence;
  const url = process.env.EVIDENCE_URL || runUrl;
  const deployedSuccessfully = state === 'success';
  if (sha && environment === 'production' && state !== 'skipped' && state !== 'cancelled') {
    for (const target of new Set([sha, ...originHeads])) {
      commitStatus(target, `delivery/production/${unit}`, deployedSuccessfully ? 'success' : 'failure',
        deployedSuccessfully ? `Deployed; smoke ${evidence.smoke}` : 'Production stopped; see deployment evidence', url);
    }
  }

  if (sha && environment === 'staging' && (state === 'failure' || (state === 'success' && evidence.visualReview.state === 'skipped'))) {
    for (const target of new Set([sha, ...originHeads])) {
      commitStatus(target, `delivery/staging/${unit}`, state,
        state === 'failure' ? 'Staging verification failed; see deploy evidence' : 'Staging verification passed', url);
    }
  }
  for (const head of originHeads) {
    github(`repos/${repository}/actions/workflows/delivery-evidence.yml/dispatches`, {
      ref: process.env.GITHUB_REF_NAME, inputs: { sha: head },
    });
  }

  if (sha && ['success', 'failure'].includes(evidence.deployment.state) && state !== 'cancelled') {
    const endpoint = `repos/${repository}/deployments`;
    const deployment = github(endpoint, {
      ref: sha, auto_merge: false, required_contexts: [], environment,
      production_environment: environment === 'production',
      description: `CareConnect ${unit} ${ref}`, payload: evidence,
    });
    github(`${endpoint}/${deployment.id}/statuses`, {
      state: deployedSuccessfully ? 'success' : 'failure', auto_inactive: false,
      environment_url: evidence.deployment.url || '', log_url: runUrl,
      description: `${unit}: ${deployedSuccessfully ? 'verified' : 'deployment failed'}`,
    });
  }
}
