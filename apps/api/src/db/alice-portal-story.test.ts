import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const tmpDir = mkdtempSync(path.join(tmpdir(), 'careconnect-alice-story-test-'));
process.env.CARECONNECT_DATA_DIR = tmpDir;
process.env.CARECONNECT_DB_PATH = path.join(tmpDir, 'test.db');

const { initializeDatabase } = await import('./initialize.js');
const { ALICE_NEXT_VISIT_REASON, ALICE_LIPID_THREAD } = await import('./demo-patient-data.js');
const { execute, queryAll, queryOne, queryCount } = await import('./helpers.js');

function alice() {
  const row = queryOne('SELECT id FROM patients ORDER BY created_at, rowid LIMIT 1');
  return String(row?.id);
}

function storyCounts(patientId: string) {
  return {
    visits: queryCount('SELECT count(*) AS count FROM appointments WHERE patient_id = ?', patientId),
    encounters: queryCount('SELECT count(*) AS count FROM encounters WHERE patient_id = ?', patientId),
    claims: queryCount('SELECT count(*) AS count FROM claims WHERE patient_id = ?', patientId),
    threads: queryCount('SELECT count(*) AS count FROM message_threads WHERE patient_id = ?', patientId),
    refills: queryCount('SELECT count(*) AS count FROM refill_requests WHERE patient_id = ?', patientId),
  };
}

// One shared SQLite file (schema.ts opens a module-level connection), so this is one test.
test('a database seeded before Alice had her story gets the story, and her login stays', () => {
  initializeDatabase();
  const patientId = alice();
  const fresh = storyCounts(patientId);
  const login = queryOne('SELECT id FROM users WHERE patient_id = ?', patientId);
  assert.ok(login, 'Alice has a portal login');

  // Stand in for the older seed: generic visits and messages instead of her story.
  execute(
    "UPDATE appointments SET reason_for_visit = '[demo] hist-' || rowid WHERE patient_id = ?",
    patientId,
  );
  execute("UPDATE message_threads SET subject = 'Annual lab review' WHERE patient_id = ?", patientId);
  execute("DELETE FROM schema_migrations WHERE name = '0009-alice-portal-story'");

  initializeDatabase();
  assert.equal(alice(), patientId, 'her patient record stays');
  assert.equal(queryOne('SELECT id FROM users WHERE patient_id = ?', patientId)?.id, login?.id, 'her login stays');
  assert.deepEqual(storyCounts(patientId), fresh, 'she has the story and nothing from before');
  assert.equal(
    queryCount("SELECT count(*) AS count FROM appointments WHERE reason_for_visit LIKE '[demo]%'"),
    0,
  );
  assert.ok(queryOne('SELECT id FROM appointments WHERE reason_for_visit = ?', ALICE_NEXT_VISIT_REASON));
  assert.ok(queryOne('SELECT id FROM message_threads WHERE subject = ?', ALICE_LIPID_THREAD));
  for (const [child, parent, column] of [
    ['encounters', 'appointments', 'appointment_id'],
    ['claim_line_items', 'claims', 'claim_id'],
    ['messages', 'message_threads', 'thread_id'],
    ['lab_results', 'lab_orders', 'lab_order_id'],
  ]) {
    const orphans = queryAll(
      `SELECT c.id FROM ${child} c LEFT JOIN ${parent} p ON p.id = c.${column} WHERE p.id IS NULL`,
    );
    assert.equal(orphans.length, 0, `no ${child} left without their ${parent}`);
  }

  // A database that has the story is left alone.
  execute("DELETE FROM schema_migrations WHERE name = '0009-alice-portal-story'");
  const visitIds = queryAll('SELECT id FROM appointments WHERE patient_id = ? ORDER BY id', patientId);
  initializeDatabase();
  assert.deepEqual(queryAll('SELECT id FROM appointments WHERE patient_id = ? ORDER BY id', patientId), visitIds);
});
