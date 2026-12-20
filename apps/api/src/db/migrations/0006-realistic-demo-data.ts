import type { Migration } from '../migrator.js';
import { execute, queryAll } from '../helpers.js';
import {
  CLINIC_ADDRESS,
  PAYERS,
  PAYER_IDS,
  PHARMACIES,
  REFERENCE_LABS,
  URGENT_CARE_ADDRESS,
} from '../demo-directory.js';
import {
  COPAY_NOTE,
  DOCUMENT_TITLES,
  FAX_NUMBERS,
  LEGACY_GENERIC_MESSAGES,
  LEGACY_VISIT_REASONS,
  PATIENT_PROFILES,
  PATIENT_TASK_DESCRIPTION,
  PROVIDER_TASKS,
  SEEDED_PATIENT_COUNT,
  STAFF_TASKS,
  TIMELINE_TAGS,
  visitReason,
} from '../demo-patient-data.js';

function tableExists(table: string): boolean {
  return queryAll("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", table).length > 0;
}

function rename(table: string, column: string, map: Record<string, string>) {
  if (!tableExists(table)) return;
  for (const [from, to] of Object.entries(map)) {
    execute(`UPDATE ${table} SET ${column} = ? WHERE ${column} = ?`, to, from);
  }
}

const PAYER_RENAMES: Record<string, string> = {
  'Blue Cross Blue Shield': PAYERS.lakeshore,
  Aetna: PAYERS.prairie,
  UnitedHealthcare: PAYERS.keystone,
  Cigna: PAYERS.summit,
};

const LAB_RENAMES: Record<string, string> = {
  'Quest Diagnostics': REFERENCE_LABS[0],
  Quest: REFERENCE_LABS[0],
  LabCorp: REFERENCE_LABS[1],
};

const PHARMACY_RENAMES: Record<string, string> = {
  'Springfield Pharmacy': PHARMACIES.riverbend,
  'Westside Pharmacy': PHARMACIES.westgate,
  'Main Street Rx': PHARMACIES.mapleMain,
  'CareConnect Pharmacy': PHARMACIES.harborview,
  'CVS Pharmacy': PHARMACIES.riverbend,
};

function slugFile(title: string): string {
  return `${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}.pdf`;
}

/**
 * Databases seeded before the December 2026 redesign carry "[demo] <tag>"
 * visit reasons, real lab, payer and pharmacy brands, the earlier clinician
 * names and placeholder task, document and message text. Rewrite them in
 * place so the history reads as real and a restart finds its rows again
 * instead of adding copies. Patient-entered data is left alone.
 */
export const migration0006RealisticDemoData: Migration = {
  name: '0006-realistic-demo-data',
  up: () => {
    // Clinicians: the portal matches stand-in photos to these names. Logins stay the same.
    execute(
      "UPDATE users SET first_name = 'Maya' WHERE email = 'dr.chen@se-tools.net' AND first_name = 'Sarah' AND last_name = 'Chen'",
    );
    execute(
      "UPDATE users SET first_name = 'Samuel', last_name = 'Okafor' WHERE email = 'dr.torres@se-tools.net' AND first_name = 'Michael' AND last_name = 'Torres'",
    );
    if (tableExists('rendering_providers')) {
      execute("UPDATE rendering_providers SET name = 'Dr. Maya Chen' WHERE name = 'Dr. Sarah Chen'");
      execute(
        "UPDATE rendering_providers SET name = 'Dr. Samuel Okafor', specialty = 'Cardiology' WHERE name = 'Dr. Michael Torres'",
      );
    }

    for (const [from, to] of [
      ['Sarah Chen', 'Maya Chen'],
      ['Michael Torres', 'Samuel Okafor'],
    ]) {
      if (tableExists('unsolicited_lab_results')) {
        execute(
          'UPDATE unsolicited_lab_results SET ordering_provider = ? WHERE ordering_provider = ?',
          `Dr. ${to}`,
          `Dr. ${from}`,
        );
      }
      execute(
        'UPDATE encounters SET vitals_json = REPLACE(vitals_json, ?, ?) WHERE vitals_json LIKE ?',
        `"recordedByName":"${from}"`,
        `"recordedByName":"${to}"`,
        `%"recordedByName":"${from}"%`,
      );
    }

    // Fictional payers, labs and pharmacies.
    for (const table of ['claims', 'patient_coverages', 'eras']) rename(table, 'payer_name', PAYER_RENAMES);
    rename('insurance_payers', 'name', PAYER_RENAMES);
    for (const [name, payerId] of Object.entries(PAYER_IDS)) {
      execute('UPDATE insurance_payers SET payer_id = ? WHERE name = ?', payerId, name);
    }
    if (tableExists('patient_coverages')) {
      execute("UPDATE patient_coverages SET group_number = 'G-204418' WHERE group_number = 'GRP-DEMO'");
    }
    rename('external_lab_orders', 'lab_name', LAB_RENAMES);
    rename('unsolicited_lab_results', 'performing_lab', LAB_RENAMES);
    rename('erx_orders', 'pharmacy', PHARMACY_RENAMES);
    rename('refill_requests', 'pharmacy', PHARMACY_RENAMES);
    for (const [from, to] of Object.entries(PHARMACY_RENAMES)) {
      execute("UPDATE messages SET body = REPLACE(body, ?, ?) WHERE body LIKE '%' || ? || '%'", from, to, from);
    }

    // Clinic contact details: fictional streets, 555-01xx numbers.
    execute(
      "UPDATE locations SET address = ?, phone = '(217) 555-0100' WHERE name = 'Main Clinic' AND address = '100 Main Street, Springfield, IL 62701'",
      CLINIC_ADDRESS,
    );
    execute(
      "UPDATE locations SET address = ?, phone = '(217) 555-0101' WHERE name = 'Urgent Care West' AND address = '450 West Ave, Springfield, IL 62704'",
      URGENT_CARE_ADDRESS,
    );
    if (tableExists('service_facilities')) {
      execute("UPDATE service_facilities SET address = ? WHERE address = '100 Health Way'", CLINIC_ADDRESS);
    }
    if (tableExists('fax_outbound')) {
      execute(
        "UPDATE fax_outbound SET recipient_fax = ? WHERE recipient_fax = '(555) 400-2200'",
        FAX_NUMBERS.referralOutbound,
      );
    }
    ['(555) 900-1234', '(555) 900-5678', '(555) 900-9012'].forEach((from, i) => {
      execute('UPDATE fax_inbound SET sender_fax = ? WHERE sender_fax = ?', FAX_NUMBERS.inbound[i], from);
    });

    // Visit reasons. A patient who still matches their profile gets the reasons the seed now
    // uses, so a restart finds the visits; anyone else gets neutral wording.
    const patients = queryAll(
      'SELECT id, first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?',
      SEEDED_PATIENT_COUNT,
    );
    patients.forEach((p, i) => {
      const profile = PATIENT_PROFILES[i];
      const matches = profile && p.first_name === profile.firstName && p.last_name === profile.lastName;
      for (const tag of TIMELINE_TAGS) {
        const reason = matches ? visitReason(profile, tag) : LEGACY_VISIT_REASONS[tag];
        const old = `[demo] ${tag}`;
        execute(
          'UPDATE appointments SET reason_for_visit = ? WHERE patient_id = ? AND reason_for_visit = ?',
          reason,
          String(p.id),
          old,
        );
        execute(
          'UPDATE encounters SET chief_complaint = ? WHERE patient_id = ? AND chief_complaint = ?',
          reason,
          String(p.id),
          old,
        );
      }
    });
    // Any other patient carrying the tags (for example one an older script copied them to).
    for (const tag of TIMELINE_TAGS) {
      execute(
        'UPDATE appointments SET reason_for_visit = ? WHERE reason_for_visit = ?',
        LEGACY_VISIT_REASONS[tag],
        `[demo] ${tag}`,
      );
      execute(
        'UPDATE encounters SET chief_complaint = ? WHERE chief_complaint = ?',
        LEGACY_VISIT_REASONS[tag],
        `[demo] ${tag}`,
      );
    }
    execute(
      "UPDATE appointments SET reason_for_visit = TRIM(SUBSTR(reason_for_visit, 7)) WHERE reason_for_visit LIKE '[demo]%'",
    );
    execute(
      "UPDATE encounters SET chief_complaint = TRIM(SUBSTR(chief_complaint, 7)) WHERE chief_complaint LIKE '[demo]%'",
    );

    // Billing text.
    execute(
      "UPDATE claim_line_items SET description = 'Office visit, established patient, low complexity' WHERE description LIKE '% — office visit'",
    );
    execute("UPDATE claim_line_items SET description = 'CBC with differential' WHERE description LIKE '% — labs'");
    if (tableExists('claim_notes')) {
      execute("UPDATE claim_notes SET body = 'Submitted electronically.' WHERE body LIKE 'Demo claim note for %'");
    }
    if (tableExists('manual_payments')) {
      execute(
        "UPDATE manual_payments SET note = ?, method = 'card' WHERE note = 'Partial insurance adjustment (demo)'",
        COPAY_NOTE,
      );
    }

    // Tasks, documents and portal messages.
    [
      'Review ERA batch — 90d',
      'Verify insurance eligibility — 60d',
      'Review unsigned encounter — 45d',
      'Prior auth follow-up — 30d',
    ].forEach((from, i) => execute('UPDATE tasks SET title = ? WHERE title = ?', STAFF_TASKS[i].title, from));
    for (const t of STAFF_TASKS) {
      execute(
        "UPDATE tasks SET description = ? WHERE title = ? AND (description IS NULL OR description = 'Staff workflow demo task')",
        t.description,
        t.title,
      );
    }
    for (const t of PROVIDER_TASKS) {
      if (t.legacyDays === null) continue;
      execute('UPDATE tasks SET title = ? WHERE title = ?', t.title, `Provider inbox review — ${t.legacyDays}d`);
    }
    execute("UPDATE tasks SET description = 'Clinician inbox' WHERE description = 'Provider demo task'");
    execute(
      "UPDATE tasks SET description = ? WHERE description = 'Demo task for patient chart workflow'",
      PATIENT_TASK_DESCRIPTION,
    );

    if (tableExists('patient_documents')) {
      const docs: Record<string, string> = {
        'Visit summary — 90d': DOCUMENT_TITLES.physical,
        'Visit summary — 60d': DOCUMENT_TITLES.followUp,
        'Visit summary — 30d': DOCUMENT_TITLES.labReview,
      };
      for (const [from, to] of Object.entries(docs)) {
        execute('UPDATE patient_documents SET title = ?, file_name = ? WHERE title = ?', to, slugFile(to), from);
      }
    }

    for (const m of LEGACY_GENERIC_MESSAGES) {
      execute('UPDATE message_threads SET subject = ? WHERE subject = ?', m.subject, m.oldSubject);
      execute("UPDATE messages SET body = ? WHERE body = ? AND sender_role = 'provider'", m.body, m.oldBody);
    }

    // The old seed wrote each patient's medications again at every visit. Keep the first seeded
    // order per patient and medication; orders a person placed (status "sent") or that a refill
    // request points to are never removed.
    execute(
      `DELETE FROM erx_orders
       WHERE status = 'active'
         AND id NOT IN (SELECT erx_order_id FROM refill_requests WHERE erx_order_id IS NOT NULL)
         AND EXISTS (
           SELECT 1 FROM erx_orders o
           JOIN encounters e1 ON e1.id = o.encounter_id
           JOIN encounters e2 ON e2.id = erx_orders.encounter_id
           WHERE e1.patient_id = e2.patient_id
             AND o.medication = erx_orders.medication
             AND o.status = 'active'
             AND o.rowid < erx_orders.rowid
         )`,
    );
  },
};
