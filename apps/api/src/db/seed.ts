import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { DEFAULT_QUESTIONNAIRES } from '@careconnect/types';
import { initDb } from './schema.js';
import { execute, queryCount, queryAll } from './helpers.js';
import { seedParityDefaults } from './parity-migrate.js';
import { PATIENT_PROFILES, ensureDemoPatientWorkflows } from './demo-patient-data.js';
import { CLINIC_ADDRESS, PAYER_IDS, URGENT_CARE_ADDRESS } from './demo-directory.js';
import { seededPassword } from './seeded-password.js';
import { backfillPatientMrns } from '../services/mrn.js';
import { ensureBillingWorkflowData } from './billing-workflow-data.js';

export function seedDatabase() {
  initDb();
  seedParityDefaults();

  if (queryCount('SELECT COUNT(*) as c FROM users') > 0) {
    console.log('Database already seeded.');
    return;
  }

  const password = seededPassword();
  const hash = bcrypt.hashSync(password, 10);

  const users = [
    { id: uuid(), email: 'admin@se-tools.net', first: 'Admin', last: 'User', role: 'Administrator' },
    { id: uuid(), email: 'dr.chen@se-tools.net', first: 'Maya', last: 'Chen', role: 'Provider' },
    // The login predates the rename; README.md documents it.
    { id: uuid(), email: 'dr.torres@se-tools.net', first: 'Samuel', last: 'Okafor', role: 'Provider' },
    { id: uuid(), email: 'dr.raman@se-tools.net', first: 'Priya', last: 'Raman', role: 'Provider' },
    { id: uuid(), email: 'staff@se-tools.net', first: 'Lisa', last: 'Wong', role: 'Staff' },
    { id: uuid(), email: 'billing@se-tools.net', first: 'Rita', last: 'Alvarez', role: 'Billing' },
    { id: uuid(), email: 'manager@se-tools.net', first: 'James', last: 'Patel', role: 'Manager' },
  ];

  for (const u of users) {
    execute(
      'INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?, ?)',
      u.id,
      u.email,
      hash,
      u.first,
      u.last,
      u.role,
    );
  }

  const locMain = uuid();
  const locWest = uuid();
  execute(
    'INSERT INTO locations (id, name, address, phone) VALUES (?, ?, ?, ?)',
    locMain,
    'Main Clinic',
    CLINIC_ADDRESS,
    '(217) 555-0100',
  );
  execute(
    'INSERT INTO locations (id, name, address, phone) VALUES (?, ?, ?, ?)',
    locWest,
    'Urgent Care West',
    URGENT_CARE_ADDRESS,
    '(217) 555-0101',
  );

  for (const s of [
    { name: 'Urgent Care Visit', mode: 'in-person', desc: 'In-person urgent care' },
    { name: 'Virtual Visit', mode: 'virtual', desc: 'Telemedicine appointment' },
    { name: 'Follow-up', mode: 'in-person', desc: 'Follow-up visit' },
    { name: 'Annual Physical', mode: 'in-person', desc: 'Preventive care' },
  ]) {
    execute(
      'INSERT INTO service_categories (id, name, mode, description) VALUES (?, ?, ?, ?)',
      uuid(),
      s.name,
      s.mode,
      s.desc,
    );
  }

  const providers = users.filter((u) => u.role === 'Provider');
  for (let day = 1; day <= 5; day++) {
    for (const p of providers) {
      execute(
        'INSERT INTO schedules (id, practitioner_id, location_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)',
        uuid(),
        p.id,
        locMain,
        day,
        '08:00',
        '17:00',
      );
    }
  }

  for (const p of PATIENT_PROFILES) {
    execute(
      `INSERT INTO patients (id, first_name, last_name, date_of_birth, gender, phone, email, address_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      uuid(),
      p.firstName,
      p.lastName,
      p.dateOfBirth,
      p.gender,
      p.phone,
      `${p.firstName.toLowerCase()}.${p.lastName.toLowerCase()}@se-tools.net`,
      JSON.stringify(p.address),
    );
  }
  backfillPatientMrns();

  for (const [name, payerId] of Object.entries(PAYER_IDS)) {
    execute('INSERT INTO insurance_payers (id, name, payer_id) VALUES (?, ?, ?)', uuid(), name, payerId);
  }

  for (const q of DEFAULT_QUESTIONNAIRES) {
    execute(
      'INSERT INTO questionnaires (id, title, slug, schema_json) VALUES (?, ?, ?, ?)',
      uuid(),
      q.title,
      q.slug,
      JSON.stringify(q.schema),
    );
  }

  const demoPatients = queryAll('SELECT id, first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT 2');
  for (const p of demoPatients) {
    const email = `${String(p.first_name).toLowerCase()}.${String(p.last_name).toLowerCase()}@se-tools.net`;
    execute(
      'INSERT INTO users (id, email, password_hash, first_name, last_name, role, patient_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      uuid(),
      email,
      hash,
      String(p.first_name),
      String(p.last_name),
      'Patient',
      String(p.id),
    );
  }

  // Staff and clinician tasks come with the demo history below.
  ensureDemoPatientWorkflows();
  ensureBillingWorkflowData();

  console.log('Demo accounts initialized. See README.md for local sign-in instructions.');
}
