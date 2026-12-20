import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';
import { PATIENT_PROFILES, SEEDED_PATIENT_COUNT } from '../demo-patient-data.js';

/** Tables that describe the database rather than the demo data in it. */
const KEEP = new Set(['schema_migrations', 'demo_clock']);
const TABLE_NAME = /^[a-z_][a-z0-9_]*$/;

/**
 * A database first seeded before the demo clock existed keeps the dates of the day it was seeded,
 * so today's tracking board stays empty: the clock started counting from the day it arrived, with
 * nothing to tell it how old the data already was. Such a database also has the older seed's
 * patients, whose names differ from today's profiles at the same positions.
 *
 * This empties every data table once, keeping the migration record and the demo clock. The seed
 * that runs after migrations then writes the demo data exactly as on a new install, with the same
 * logins and seeded password. Deploys back up the database before migrating, so the old data is
 * kept there. A new database, or one seeded with today's profiles, is left alone.
 */
export const migration0010ReseedLegacyDemoData: Migration = {
  name: '0010-reseed-legacy-demo-data',
  up: () => {
    const patients = queryAll(
      'SELECT first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?',
      SEEDED_PATIENT_COUNT,
    );
    const legacy = patients.some((row, i) => {
      const profile = PATIENT_PROFILES[i];
      return !profile || row.first_name !== profile.firstName || row.last_name !== profile.lastName;
    });
    if (!legacy) return;

    const tables = queryAll("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .map((row) => String(row.name))
      .filter((name) => TABLE_NAME.test(name) && !KEEP.has(name));
    for (const table of tables) execute(`DELETE FROM ${table}`);
  },
};
