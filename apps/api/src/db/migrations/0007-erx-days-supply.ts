import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';

/**
 * How many days an eRx order's dispensed quantity lasts, so the portal can say
 * when a supply runs out (order date + days of supply). NULL for as-needed
 * medications and short courses, where a run-out date means nothing.
 * Orders written before this column existed were recurring 30-day fills.
 */
export const migration0007ErxDaysSupply: Migration = {
  name: '0007-erx-days-supply',
  up: () => {
    if (!queryAll('PRAGMA table_info(erx_orders)').some((c) => c.name === 'days_supply')) {
      execute('ALTER TABLE erx_orders ADD COLUMN days_supply INTEGER');
    }
    execute(
      `UPDATE erx_orders SET days_supply = 30
       WHERE days_supply IS NULL
         AND LOWER(dosage) NOT LIKE '%prn%'
         AND LOWER(dosage) NOT LIKE '%as needed%'`,
    );
  },
};
