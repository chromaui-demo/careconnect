import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const tmpDir = mkdtempSync(path.join(tmpdir(), 'careconnect-demo-clock-test-'));
process.env.CARECONNECT_DATA_DIR = tmpDir;
process.env.CARECONNECT_DB_PATH = path.join(tmpDir, 'test.db');

const { initializeDatabase } = await import('./initialize.js');
const { advanceDemoClock, localDay } = await import('./demo-clock.js');
const { ALICE_NEXT_VISIT_DAYS, ALICE_NEXT_VISIT_REASON } = await import('./demo-patient-data.js');
const { execute, queryOne } = await import('./helpers.js');

function dayPlus(day: string, days: number): string {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDay(d);
}

function aliceNextVisitDay(): string {
  const row = queryOne('SELECT scheduled_time FROM appointments WHERE reason_for_visit = ?', ALICE_NEXT_VISIT_REASON);
  return localDay(new Date(String(row?.scheduled_time)));
}

// One shared SQLite file (schema.ts opens a module-level connection), so this is
// a single test that walks through several days.
test('the demo data moves forward to today and leaves birth dates alone', () => {
  initializeDatabase();
  const seeded = localDay();
  assert.equal(aliceNextVisitDay(), dayPlus(seeded, ALICE_NEXT_VISIT_DAYS));
  const dob = queryOne('SELECT date_of_birth FROM patients ORDER BY created_at, rowid LIMIT 1')?.date_of_birth;
  const createdTask = queryOne('SELECT id, created_at FROM tasks ORDER BY created_at LIMIT 1');

  // Nine days later.
  const later = dayPlus(seeded, 9);
  assert.equal(advanceDemoClock(later), 9);
  assert.equal(aliceNextVisitDay(), dayPlus(later, ALICE_NEXT_VISIT_DAYS), 'Alice still has a visit in four days');
  assert.equal(queryOne('SELECT date_of_birth FROM patients ORDER BY created_at, rowid LIMIT 1')?.date_of_birth, dob);
  const movedTask = queryOne('SELECT created_at FROM tasks WHERE id = ?', String(createdTask?.id));
  assert.equal(
    Date.parse(String(movedTask?.created_at)) - Date.parse(String(createdTask?.created_at)),
    9 * 86400000,
    'ISO timestamps keep their time of day',
  );

  // Same day again: nothing moves.
  assert.equal(advanceDemoClock(later), 0);

  // A database from before the demo clock: the day comes from Alice's next visit.
  execute('DELETE FROM demo_clock');
  const muchLater = dayPlus(later, 3);
  assert.equal(advanceDemoClock(muchLater), 3);
  assert.equal(aliceNextVisitDay(), dayPlus(muchLater, ALICE_NEXT_VISIT_DAYS));
});
