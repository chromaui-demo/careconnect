import { pathToFileURL } from 'node:url';
import { initDb } from './schema.js';
import { runMigrations } from './migrator.js';
import { MIGRATIONS } from './migrations/index.js';
import { seedDatabase } from './seed.js';
import { migrateModules } from './migrate.js';
import { advanceDemoClock, startDemoClock } from './demo-clock.js';
export function initializeDatabase() {
  initDb();
  // Before migrations and seeding: what they add relative to now must not move again.
  const days = advanceDemoClock();
  if (days > 0) console.log(`Demo data moved forward ${days} day${days === 1 ? '' : 's'} to today.`);
  runMigrations(MIGRATIONS);
  seedDatabase();
  migrateModules();
  startDemoClock();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) initializeDatabase();
