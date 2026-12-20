// Starts the API, staff EHR and patient portal, then prints one message with their
// addresses once all three answer. Nx's full-screen task view is off so the
// servers' own output stays visible. Stop with Ctrl+C.
import { spawn } from 'node:child_process';
import { get } from 'node:http';
import { setTimeout as sleep } from 'node:timers/promises';

const apiPort = process.env.PORT || '5000';
const SERVICES = [
  { name: 'Staff EHR', url: 'http://localhost:4000' },
  { name: 'Patient portal', url: 'http://localhost:4001' },
  { name: 'API', url: `http://127.0.0.1:${apiPort}`, check: `http://127.0.0.1:${apiPort}/api/health` },
];
const POLL_MS = 500;
const WARN_AFTER_MS = 120_000;

const nx = spawn(
  'nx',
  [
    'run-many',
    '-t',
    'dev',
    '--projects=@careconnect/api,@careconnect/ehr,@careconnect/portal',
    '--parallel=3',
    // Streams each server's output with its project name instead of the full-screen view.
    '--outputStyle=stream',
  ],
  { stdio: 'inherit', shell: process.platform === 'win32' },
);

let stopped = false;
nx.on('exit', (code, signal) => {
  stopped = true;
  process.exit(code ?? (signal ? 1 : 0));
});
// Ctrl+C reaches Nx directly through the terminal; wait for it to shut the servers down.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => nx.kill('SIGTERM'));

/** Any HTTP response counts: the server is listening and serving. */
function answers(service) {
  return new Promise((resolve) => {
    const req = get(service.check ?? service.url, { timeout: 1000 }, (res) => {
      res.resume();
      resolve(true);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
  });
}

const started = Date.now();
let warned = false;
while (!stopped) {
  const up = await Promise.all(SERVICES.map(answers));
  if (up.every(Boolean)) {
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const width = Math.max(...SERVICES.map((s) => s.name.length));
    console.log(
      [
        '',
        `CareConnect is ready (${seconds}s)`,
        ...SERVICES.map((s) => `  ${s.name.padEnd(width)}  ${s.url}`),
        'Stop with Ctrl+C.',
        '',
      ].join('\n'),
    );
    break;
  }
  if (!warned && Date.now() - started > WARN_AFTER_MS) {
    warned = true;
    const waiting = SERVICES.filter((_, i) => !up[i]).map((s) => `${s.name} (${s.url})`);
    console.warn(`\nStill waiting for ${waiting.join(', ')}. Check the output above for errors.\n`);
  }
  await sleep(POLL_MS);
}
