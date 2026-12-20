import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';

/**
 * Reference-range limits on each lab result, in the result's unit, so the portal can show where a
 * value sits against its range. Either limit may be NULL ("under 130" has no lower limit); results
 * written before this column existed have neither, and the portal then shows the flag alone.
 */
export const migration0008LabReferenceRanges: Migration = {
  name: '0008-lab-reference-ranges',
  up: () => {
    const columns = queryAll('PRAGMA table_info(lab_results)');
    if (!columns.some((c) => c.name === 'reference_low')) {
      execute('ALTER TABLE lab_results ADD COLUMN reference_low REAL');
    }
    if (!columns.some((c) => c.name === 'reference_high')) {
      execute('ALTER TABLE lab_results ADD COLUMN reference_high REAL');
    }
  },
};
