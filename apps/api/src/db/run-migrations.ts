import { initDb } from './schema.js';
import { runMigrations } from './migrator.js';
import { MIGRATIONS } from './migrations/index.js';
import { advanceDemoClock } from './demo-clock.js';

initDb();
// As at API start: bring the demo data to today before a migration adds anything relative to now.
const days = advanceDemoClock();
if (days > 0) console.log(`Demo data moved forward ${days} day${days === 1 ? '' : 's'} to today.`);
const result = runMigrations(MIGRATIONS);
console.log(`Applied: ${result.applied.length ? result.applied.join(', ') : '(none)'}`);
console.log(`Already up to date: ${result.skipped.length ? result.skipped.join(', ') : '(none)'}`);
console.log('Migrations complete.');
