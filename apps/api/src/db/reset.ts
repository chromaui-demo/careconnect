import { existsSync, renameSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR, DB_PATH } from './paths.js';

// Keep the previous database and SQLite sidecars together. Run with the API stopped.
if (process.env.CARECONNECT_DB_PATH)
  throw Error('Reset supports CARECONNECT_DATA_DIR only. Unset CARECONNECT_DB_PATH.');
if (existsSync(DB_PATH)) {
  const backup = join(DATA_DIR, 'backups', new Date().toISOString().replace(/[:.]/g, '-'));
  mkdirSync(backup, { recursive: true, mode: 0o700 });
  console.log('Saving previous session to', backup);
  for (const suffix of ['', '-wal', '-shm', '-journal']) {
    const file = DB_PATH + suffix;
    if (existsSync(file)) renameSync(file, join(backup, 'careconnect.db' + suffix));
  }
}
const { initializeDatabase } = await import('./initialize.js');
initializeDatabase();
