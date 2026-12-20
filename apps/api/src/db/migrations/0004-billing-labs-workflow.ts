import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';
import { ensureBillingWorkflowData } from '../billing-workflow-data.js';

function addColumn(table: string, column: string, type = 'TEXT') {
  if (!queryAll(`PRAGMA table_info(${table})`).some((c) => c.name === column)) {
    execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
  }
}

/**
 * Billing worklists need claim numbers and denial reasons; ERA lines need
 * their adjustment codes; the lab inbox needs the identifiers the lab reported
 * so a result can be matched to the right chart and the match undone.
 */
export const migration0004BillingLabsWorkflow: Migration = {
  name: '0004-billing-labs-workflow',
  up: () => {
    addColumn('claims', 'claim_number');
    addColumn('claims', 'denial_reason');
    addColumn('claims', 'denied_at');
    execute('CREATE UNIQUE INDEX IF NOT EXISTS idx_claims_claim_number ON claims (claim_number)');

    addColumn('era_payments', 'adjustment_code');
    addColumn('era_payments', 'adjustment_reason');
    addColumn('era_payments', 'posted_at');

    addColumn('unsolicited_lab_results', 'reported_name');
    addColumn('unsolicited_lab_results', 'reported_dob');
    addColumn('unsolicited_lab_results', 'reported_sex');
    addColumn('unsolicited_lab_results', 'ordering_provider');
    addColumn('unsolicited_lab_results', 'performing_lab');
    addColumn('unsolicited_lab_results', 'matched_patient_id');
    addColumn('unsolicited_lab_results', 'matched_at');
    addColumn('unsolicited_lab_results', 'matched_by');

    execute(`CREATE TABLE IF NOT EXISTS patient_statements (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      amount REAL NOT NULL,
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      sent_by TEXT
    )`);

    ensureBillingWorkflowData();
  },
};
