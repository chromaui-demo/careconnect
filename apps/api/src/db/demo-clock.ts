import { db } from './schema.js';
import { queryAll, queryOne, execute } from './helpers.js';
import { ALICE_NEXT_VISIT_DAYS, ALICE_NEXT_VISIT_REASON } from './demo-patient-data.js';

/*
 * The demo data is written relative to the day it was seeded: today's visits,
 * Alice's visit in four days, results from last week. A database that keeps
 * running (a shared environment, or a laptop over a weekend) would drift into
 * the past, leaving today's tracking board empty. The demo clock records the
 * day the data is current for and moves every timestamp forward by the whole
 * days since then, so the story always reads as if it was seeded this morning.
 *
 * Birth dates and clinic hours are not moments in the story, so they stay put.
 */

const KEEP = new Set(['patients.date_of_birth', 'unsolicited_lab_results.reported_dob', 'schema_migrations.applied_at']);
const TIMESTAMP_COLUMN = /(_at|_time|_date)$|^date$/;
const TABLE_NAME = /^[a-z_][a-z0-9_]*$/;

/** The server's local calendar day, which is what the seed data is anchored to. */
export function localDay(at = new Date()): string {
  const y = at.getFullYear();
  const m = String(at.getMonth() + 1).padStart(2, '0');
  const d = String(at.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

function ensureClockTable() {
  db.exec('CREATE TABLE IF NOT EXISTS demo_clock (id INTEGER PRIMARY KEY CHECK (id = 1), current_day TEXT NOT NULL)');
}

function storedDay(): string | undefined {
  const row = queryOne('SELECT current_day FROM demo_clock WHERE id = 1');
  return row ? String(row.current_day) : undefined;
}

function storeDay(day: string) {
  execute(
    'INSERT INTO demo_clock (id, current_day) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET current_day = excluded.current_day',
    day,
  );
}

/**
 * The day a database seeded before the demo clock existed is current for: Alice's
 * next visit is always seeded ALICE_NEXT_VISIT_DAYS after it.
 */
function inferredDay(): string | undefined {
  try {
    const row = queryOne('SELECT scheduled_time FROM appointments WHERE reason_for_visit = ? LIMIT 1', ALICE_NEXT_VISIT_REASON);
    if (!row?.scheduled_time) return undefined;
    const next = new Date(String(row.scheduled_time));
    if (Number.isNaN(next.getTime())) return undefined;
    next.setDate(next.getDate() - ALICE_NEXT_VISIT_DAYS);
    return localDay(next);
  } catch {
    return undefined; // no appointments table yet
  }
}

function timestampColumns(): Array<[table: string, column: string]> {
  const tables = queryAll("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .map((row) => String(row.name))
    .filter((name) => TABLE_NAME.test(name) && name !== 'demo_clock');
  return tables.flatMap((table) =>
    queryAll(`PRAGMA table_info(${table})`)
      .map((col) => String(col.name))
      .filter((column) => TIMESTAMP_COLUMN.test(column) && !KEEP.has(`${table}.${column}`))
      .map((column): [string, string] => [table, column]),
  );
}

/** Move every demo timestamp forward by `days`, keeping each value's format. */
function shiftTimestamps(days: number) {
  const offset = `${days >= 0 ? '+' : ''}${days} days`;
  for (const [table, column] of timestampColumns()) {
    execute(
      `UPDATE ${table} SET ${column} = CASE
         WHEN ${column} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T*' THEN strftime('%Y-%m-%dT%H:%M:%fZ', ${column}, ?)
         WHEN ${column} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9] [0-9]*' THEN datetime(${column}, ?)
         WHEN ${column} GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' THEN date(${column}, ?)
         ELSE ${column} END
       WHERE typeof(${column}) = 'text'`,
      offset,
      offset,
      offset,
    );
  }
}

/**
 * Bring the demo data up to today. Run before migrations and seeding, so anything
 * they add relative to now is not moved again. Returns the days moved.
 */
export function advanceDemoClock(today = localDay()): number {
  ensureClockTable();
  const current = storedDay() ?? inferredDay();
  if (!current) return 0;
  const days = daysBetween(current, today);
  if (days <= 0) {
    if (!storedDay()) storeDay(current);
    return 0;
  }
  db.exec('BEGIN');
  try {
    shiftTimestamps(days);
    storeDay(today);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return days;
}

/** A newly seeded database is current for today. */
export function startDemoClock(today = localDay()) {
  ensureClockTable();
  if (!storedDay()) storeDay(today);
}
