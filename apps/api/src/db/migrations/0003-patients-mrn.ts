import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';
import { backfillPatientMrns } from '../../services/mrn.js';

function columnExists(table: string, column: string): boolean {
  return queryAll(`PRAGMA table_info(${table})`).some((c) => c.name === column);
}

/** Patients get a human-readable medical record number ("CC-000123") instead of a slice of their UUID. */
export const migration0003PatientsMrn: Migration = {
  name: '0003-patients-mrn',
  up: () => {
    if (!columnExists('patients', 'mrn')) {
      execute('ALTER TABLE patients ADD COLUMN mrn TEXT');
    }
    execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_patients_mrn ON patients (mrn)');
    backfillPatientMrns();
  },
};
