import { pathToFileURL } from 'node:url';
import { initDb } from './schema.js';
import { runMigrations } from './migrator.js';
import { MIGRATIONS } from './migrations/index.js';
import { seedDatabase } from './seed.js';
import { migrateModules } from './migrate.js';
export function initializeDatabase() {
  initDb();
  runMigrations(MIGRATIONS);
  seedDatabase();
  migrateModules();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) initializeDatabase();
