import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Vite and Expo load dotenv files themselves, including gitignored local files.
// Print only a digest so that Nx can distinguish builds without logging values.
const hash = createHash('sha256');
const buildVariables = Object.entries(process.env)
  .filter(([name]) => /^(VITE_|EXPO_|NODE_ENV$|BABEL_ENV$|CI$|STORYBOOK_)/.test(name))
  .sort(([left], [right]) => left.localeCompare(right));
hash.update(JSON.stringify(buildVariables));

for (const directory of ['.', 'apps/ehr', 'apps/portal', 'apps/portal-mobile', 'packages/design-system']) {
  const files = readdirSync(directory).filter((name) => /^\.env(?:\.|$)/.test(name)).sort();
  for (const file of files) {
    const path = join(directory, file);
    hash.update(JSON.stringify([path, readFileSync(path, 'utf8')]));
  }
}

console.log(hash.digest('hex'));
