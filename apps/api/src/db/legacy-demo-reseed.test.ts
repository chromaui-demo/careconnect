import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const tmpDir = mkdtempSync(path.join(tmpdir(), 'careconnect-legacy-reseed-test-'));
process.env.CARECONNECT_DATA_DIR = tmpDir;
process.env.CARECONNECT_DB_PATH = path.join(tmpDir, 'test.db');

const { initializeDatabase } = await import('./initialize.js');
const { localDay } = await import('./demo-clock.js');
const { PATIENT_PROFILES, SEEDED_PATIENT_COUNT } = await import('./demo-patient-data.js');
const { execute, queryAll, queryCount, queryOne } = await import('./helpers.js');

function patientNames() {
  return queryAll('SELECT first_name, last_name FROM patients ORDER BY created_at, rowid LIMIT ?', SEEDED_PATIENT_COUNT).map(
    (row) => `${String(row.first_name)} ${String(row.last_name)}`,
  );
}

function inOfficeToday() {
  return queryAll("SELECT scheduled_time FROM appointments WHERE status = 'in-office'").filter(
    (row) => localDay(new Date(String(row.scheduled_time))) === localDay(),
  ).length;
}

const profileNames = PATIENT_PROFILES.slice(0, SEEDED_PATIENT_COUNT).map((p) => `${p.firstName} ${p.lastName}`);

// One shared SQLite file (schema.ts opens a module-level connection), so this is one test.
test('a database from the older seed is reseeded once; a current one is left alone', () => {
  initializeDatabase();
  assert.deepEqual(patientNames(), profileNames);
  const fresh = {
    users: queryCount('SELECT count(*) AS count FROM users'),
    appointments: queryCount('SELECT count(*) AS count FROM appointments'),
    inOffice: inOfficeToday(),
  };
  assert.ok(fresh.inOffice > 0, 'a new database fills today’s board');
  const emails = queryAll('SELECT email FROM users ORDER BY email').map((r) => r.email);

  // A current database: the migration changes nothing.
  const walkIn = queryOne('SELECT id FROM appointments LIMIT 1');
  execute("UPDATE appointments SET reason_for_visit = 'Kept' WHERE id = ?", String(walkIn?.id));
  execute("DELETE FROM schema_migrations WHERE name = '0010-reseed-legacy-demo-data'");
  initializeDatabase();
  assert.equal(queryOne('SELECT reason_for_visit FROM appointments WHERE id = ?', String(walkIn?.id))?.reason_for_visit, 'Kept');

  // Stand in for the older seed: another patient at a seeded position, and visits weeks out of date.
  const third = queryAll('SELECT id FROM patients ORDER BY created_at, rowid LIMIT 3')[2];
  execute("UPDATE patients SET first_name = 'Charlie', last_name = 'Williams' WHERE id = ?", String(third.id));
  execute("UPDATE appointments SET scheduled_time = strftime('%Y-%m-%dT%H:%M:%fZ', scheduled_time, '-40 days')");
  assert.equal(inOfficeToday(), 0);
  execute("DELETE FROM schema_migrations WHERE name = '0010-reseed-legacy-demo-data'");

  initializeDatabase();
  assert.deepEqual(patientNames(), profileNames, 'the seeded patients are today’s profiles');
  assert.equal(inOfficeToday(), fresh.inOffice, 'today’s board fills again');
  assert.equal(queryCount('SELECT count(*) AS count FROM appointments'), fresh.appointments);
  assert.deepEqual(
    queryAll('SELECT email FROM users ORDER BY email').map((r) => r.email),
    emails,
    'the same logins',
  );
  assert.ok(queryOne("SELECT name FROM schema_migrations WHERE name = '0001-parity-schema'"), 'migrations stay recorded');
});
