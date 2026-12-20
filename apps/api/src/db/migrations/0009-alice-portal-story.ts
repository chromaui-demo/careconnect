import type { Migration } from '../migrator.js';
import { execute, queryAll, queryOne } from '../helpers.js';
import { ALICE_NEXT_VISIT_REASON, PATIENT_PROFILES } from '../demo-patient-data.js';

function tableExists(table: string): boolean {
  return Boolean(queryOne("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", table));
}

function deleteWhereIn(table: string, column: string, ids: string[]) {
  if (ids.length === 0 || !tableExists(table)) return;
  execute(`DELETE FROM ${table} WHERE ${column} IN (${ids.map(() => '?').join(', ')})`, ...ids);
}

function idsOf(table: string, column: string, ids: string[]): string[] {
  if (ids.length === 0 || !tableExists(table)) return [];
  return queryAll(`SELECT id FROM ${table} WHERE ${column} IN (${ids.map(() => '?').join(', ')})`, ...ids).map((r) =>
    String(r.id),
  );
}

/**
 * Alice Smith walks visitors through the patient portal. A database seeded before her story
 * existed gave her the generic demo history instead, and the seed only writes the story for a
 * patient with no visits, so her portal home showed no upcoming visit.
 *
 * This removes her old demo history: visits, encounters and their orders, claims and payments,
 * messages, refills, documents, faxes and tasks. Her patient record and portal login stay. The
 * demo seed that runs after migrations then writes her story. A new database, or one that already
 * has the story, is left alone.
 */
export const migration0009AlicePortalStory: Migration = {
  name: '0009-alice-portal-story',
  up: () => {
    const profile = PATIENT_PROFILES[0];
    const first = queryOne('SELECT id, first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT 1');
    if (!first || first.first_name !== profile.firstName || first.last_name !== profile.lastName) return;
    const patientId = String(first.id);

    const appointments = queryAll('SELECT id, reason_for_visit FROM appointments WHERE patient_id = ?', patientId);
    if (appointments.length === 0) return;
    if (appointments.some((a) => a.reason_for_visit === ALICE_NEXT_VISIT_REASON)) return;

    const patient = [patientId];
    const appointmentIds = appointments.map((a) => String(a.id));
    const encounterIds = idsOf('encounters', 'patient_id', patient);
    const claimIds = idsOf('claims', 'patient_id', patient);
    const threadIds = idsOf('message_threads', 'patient_id', patient);
    const labOrderIds = idsOf('lab_orders', 'encounter_id', encounterIds);

    deleteWhereIn('lab_results', 'lab_order_id', labOrderIds);
    for (const table of [
      'lab_orders',
      'external_lab_orders',
      'inhouse_lab_orders',
      'radiology_orders',
      'erx_orders',
      'ai_scribe_sessions',
    ]) {
      deleteWhereIn(table, 'encounter_id', encounterIds);
    }
    for (const table of ['claim_line_items', 'claim_diagnoses', 'claim_notes', 'claim_tag_links', 'era_payments']) {
      deleteWhereIn(table, 'claim_id', claimIds);
    }
    for (const table of ['paperwork_responses', 'telemed_sessions', 'telemed_signals']) {
      deleteWhereIn(table, 'appointment_id', appointmentIds);
    }
    deleteWhereIn('messages', 'thread_id', threadIds);

    // Unmatched remittance lines carry her name rather than a claim.
    if (tableExists('era_payments')) {
      execute(
        'DELETE FROM era_payments WHERE claim_id IS NULL AND patient_name = ?',
        `${profile.firstName} ${profile.lastName}`,
      );
    }

    for (const table of [
      'manual_payments',
      'patient_statements',
      'refill_requests',
      'patient_documents',
      'fax_outbound',
      'tasks',
      'patient_coverages',
      'patient_insurance',
      'message_threads',
      'claims',
      'encounters',
      'appointments',
    ]) {
      deleteWhereIn(table, 'patient_id', patient);
    }
  },
};
