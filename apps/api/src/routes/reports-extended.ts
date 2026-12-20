import { Router } from 'express';
import { queryAll, queryOne, queryCount } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';
import { listClaims, patientLedger } from '../services/claims.js';

export const reportsExtendedRouter = Router();
reportsExtendedRouter.use(authRequired);

const DAY = 86_400_000;

function startOfLocalDay(d = new Date()): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function startOfWeek(d: Date): Date {
  const day = startOfLocalDay(d);
  const offset = (day.getDay() + 6) % 7; // Monday
  return new Date(day.getTime() - offset * DAY);
}

/**
 * A no-show is a past appointment that was never checked in or cancelled:
 * it is still "prebooked" (or explicitly "no-show") after its start time.
 */
const NO_SHOW_SQL = "(status IN ('prebooked', 'no-show') AND check_in_time IS NULL)";

reportsExtendedRouter.get('/overview', (_req, res) => {
  const todayStart = startOfLocalDay();
  const todayEnd = new Date(todayStart.getTime() + DAY);
  const from = todayStart.toISOString();
  const to = todayEnd.toISOString();
  const today = {
    scheduled: queryCount(
      "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status != 'cancelled'",
      from,
      to,
    ),
    checkedIn: queryCount(
      "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status = 'in-office'",
      from,
      to,
    ),
    completed: queryCount(
      "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status = 'completed'",
      from,
      to,
    ),
    cancelled: queryCount(
      "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status = 'cancelled'",
      from,
      to,
    ),
  };

  const windowStart = new Date(todayStart.getTime() - 90 * DAY).toISOString();
  const kept = queryCount(
    "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status IN ('completed', 'in-office')",
    windowStart,
    from,
  );
  const noShows = queryCount(
    `SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND ${NO_SHOW_SQL}`,
    windowStart,
    from,
  );

  const weeks: Array<{ weekStart: string; completed: number; cancelled: number; noShow: number; upcoming: number }> =
    [];
  const thisWeek = startOfWeek(new Date());
  for (let i = 11; i >= 0; i--) {
    const ws = new Date(thisWeek.getTime() - i * 7 * DAY);
    const we = new Date(ws.getTime() + 7 * DAY);
    const range = [ws.toISOString(), we.toISOString()] as const;
    const pastEnd = we < todayStart ? we.toISOString() : from;
    weeks.push({
      weekStart: ws.toISOString().slice(0, 10),
      completed: queryCount(
        "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status IN ('completed', 'in-office')",
        ...range,
      ),
      cancelled: queryCount(
        "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status = 'cancelled'",
        ...range,
      ),
      noShow: queryCount(
        `SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND ${NO_SHOW_SQL}`,
        range[0],
        pastEnd,
      ),
      upcoming: queryCount(
        "SELECT COUNT(*) FROM appointments WHERE scheduled_time >= ? AND scheduled_time < ? AND status = 'prebooked'",
        from > range[0] ? from : range[0],
        range[1],
      ),
    });
  }

  res.json({
    today,
    noShow: { windowDays: 90, noShows, kept, rate: kept + noShows > 0 ? noShows / (kept + noShows) : null },
    openTasks: queryCount("SELECT COUNT(*) FROM tasks WHERE status = 'open'"),
    weeks,
  });
});

reportsExtendedRouter.get('/visits-by-status', (_req, res) => {
  const todayStart = startOfLocalDay().toISOString();
  const rows = queryAll('SELECT status, COUNT(*) AS cnt FROM appointments GROUP BY status');
  const noShows = queryCount(
    `SELECT COUNT(*) FROM appointments WHERE scheduled_time < ? AND ${NO_SHOW_SQL}`,
    todayStart,
  );
  const result = rows.map((r) => ({ status: String(r.status), count: Number(r.cnt) }));
  const pre = result.find((r) => r.status === 'prebooked');
  if (pre) pre.count -= noShows;
  if (noShows > 0) result.push({ status: 'no-show', count: noShows });
  res.json(result.filter((r) => r.count > 0));
});

reportsExtendedRouter.get('/complete-encounters', (_req, res) => {
  res.json(
    queryAll(
      `SELECT e.*, p.first_name, p.last_name, p.mrn, a.scheduled_time FROM encounters e
       JOIN patients p ON p.id = e.patient_id LEFT JOIN appointments a ON a.id = e.appointment_id
       WHERE e.status = 'signed' ORDER BY e.signed_at DESC LIMIT 50`,
    ).map((r) => ({
      id: r.id,
      patientName: `${r.first_name} ${r.last_name}`,
      patientMrn: r.mrn ?? null,
      visitDate: r.scheduled_time ?? null,
      signedAt: r.signed_at,
      chiefComplaint: r.chief_complaint,
    })),
  );
});

reportsExtendedRouter.get('/visits-overview', (_req, res) => {
  const byStatus = queryAll('SELECT status, COUNT(*) as cnt FROM appointments GROUP BY status');
  res.json({
    byStatus: byStatus.map((r) => ({ status: r.status, count: r.cnt })),
    total: queryCount('SELECT COUNT(*) FROM appointments'),
  });
});

reportsExtendedRouter.get('/practice-kpis', (_req, res) => {
  res.json({
    totalPatients: queryCount('SELECT COUNT(*) FROM patients'),
    signedEncounters: queryCount("SELECT COUNT(*) FROM encounters WHERE status = 'signed'"),
    unsignedEncounters: queryCount("SELECT COUNT(*) FROM encounters WHERE status != 'signed'"),
    draftClaims: queryCount("SELECT COUNT(*) FROM claims WHERE status IN ('draft', 'ready')"),
    claimsAwaitingPayer: queryCount("SELECT COUNT(*) FROM claims WHERE status = 'submitted'"),
    deniedOrRejectedClaims: queryCount("SELECT COUNT(*) FROM claims WHERE status IN ('denied', 'rejected')"),
    unmatchedEraLines: queryCount("SELECT COUNT(*) FROM era_payments WHERE status = 'unmatched'"),
  });
});

/** Money received: insurance remits (ERA lines) and patient payments, newest first. */
reportsExtendedRouter.get('/payments-received', (_req, res) => {
  const insurance = queryAll(
    `SELECT ep.id, e.received_at AS d, e.payer_name, e.check_number, ep.patient_name, ep.paid_amount, c.claim_number
     FROM era_payments ep JOIN eras e ON e.id = ep.era_id LEFT JOIN claims c ON c.id = ep.claim_id
     WHERE ep.paid_amount > 0`,
  ).map((r) => ({
    id: String(r.id),
    date: String(r.d),
    source: 'insurance' as const,
    from: String(r.payer_name),
    reference: r.check_number ? `Check ${r.check_number}` : null,
    patientName: r.patient_name ? String(r.patient_name) : null,
    claimNumber: r.claim_number ? String(r.claim_number) : null,
    amount: Number(r.paid_amount),
  }));
  const patient = queryAll(
    `SELECT mp.id, mp.paid_at AS d, mp.method, mp.note, mp.amount, p.first_name, p.last_name, c.claim_number
     FROM manual_payments mp JOIN patients p ON p.id = mp.patient_id LEFT JOIN claims c ON c.id = mp.claim_id`,
  ).map((r) => ({
    id: String(r.id),
    date: String(r.d),
    source: 'patient' as const,
    from: `Patient (${r.method})`,
    reference: r.note ? String(r.note) : null,
    patientName: `${r.first_name} ${r.last_name}`,
    claimNumber: r.claim_number ? String(r.claim_number) : null,
    amount: Number(r.amount),
  }));
  res.json([...insurance, ...patient].sort((a, b) => b.date.localeCompare(a.date)));
});

/** Blood pressure recorded at each of a patient's visits, oldest first. */
reportsExtendedRouter.get('/vitals/:patientId', (req, res) => {
  const rows = queryAll(
    `SELECT e.id, e.vitals_json, a.scheduled_time FROM encounters e JOIN appointments a ON a.id = e.appointment_id
     WHERE e.patient_id = ? AND e.vitals_json IS NOT NULL ORDER BY a.scheduled_time`,
    String(req.params.patientId),
  );
  res.json(
    rows
      .map((r) => {
        let v: Record<string, number>;
        try {
          v = JSON.parse(String(r.vitals_json)) as Record<string, number>;
        } catch {
          v = {};
        }
        return {
          encounterId: String(r.id),
          visitDate: String(r.scheduled_time),
          systolic: Number(v.bloodPressureSystolic ?? v.systolic ?? NaN),
          diastolic: Number(v.bloodPressureDiastolic ?? v.diastolic ?? NaN),
          heartRate: v.heartRate !== undefined ? Number(v.heartRate) : null,
        };
      })
      .filter((r) => Number.isFinite(r.systolic) && Number.isFinite(r.diastolic)),
  );
});

reportsExtendedRouter.get('/data-exports/patients', (_req, res) => {
  res.json(
    queryAll('SELECT id, first_name, last_name, date_of_birth, email, mrn FROM patients ORDER BY last_name').map(
      (p) => ({
        id: p.id,
        name: `${p.first_name} ${p.last_name}`,
        mrn: p.mrn ?? null,
        dob: p.date_of_birth,
        email: p.email,
      }),
    ),
  );
});

reportsExtendedRouter.post('/ad-hoc', (req, res) => {
  const { reportType } = req.body as { reportType: string };
  if (reportType === 'claims') {
    return res.json(
      listClaims().map((c) => ({
        claimNumber: c.claimNumber,
        patientName: c.patientName,
        dateOfService: c.dateOfService,
        payerName: c.payerName,
        status: c.status,
        totalAmount: c.totalAmount,
        balance: c.balance,
      })),
    );
  }
  if (reportType === 'patients') {
    return res.json(
      queryAll('SELECT first_name, last_name, date_of_birth, email, phone, mrn FROM patients ORDER BY last_name').map(
        (p) => ({
          name: `${p.first_name} ${p.last_name}`,
          mrn: p.mrn ?? null,
          dateOfBirth: p.date_of_birth,
          phone: p.phone ?? null,
          email: p.email ?? null,
        }),
      ),
    );
  }
  res.status(400).json({ error: `Unknown report type "${reportType}".` });
});

/** Patients with a balance due, with the date of their last statement, for invoicing. */
reportsExtendedRouter.get('/invoiceable-patients', (_req, res) => {
  const patients = queryAll(
    `SELECT DISTINCT p.id, p.first_name, p.last_name, p.mrn FROM patients p JOIN claims c ON c.patient_id = p.id
     WHERE c.status IN ('submitted','rejected','denied','paid')`,
  );
  res.json(
    patients
      .map((p) => {
        const last = queryOne(
          'SELECT sent_at FROM patient_statements WHERE patient_id = ? ORDER BY sent_at DESC LIMIT 1',
          String(p.id),
        );
        return {
          patientId: String(p.id),
          name: `${p.first_name} ${p.last_name}`,
          mrn: p.mrn ?? null,
          amount: patientLedger(String(p.id)).balance,
          lastStatementAt: last?.sent_at ? String(last.sent_at) : null,
        };
      })
      .filter((p) => p.amount > 0)
      .sort((a, b) => b.amount - a.amount),
  );
});

reportsExtendedRouter.get('/mailed-statements', (_req, res) => {
  res.json(
    queryAll(
      `SELECT s.id, s.amount, s.sent_at, s.sent_by, p.first_name, p.last_name FROM patient_statements s
       JOIN patients p ON p.id = s.patient_id ORDER BY s.sent_at DESC`,
    ).map((s) => ({
      id: s.id,
      patientName: `${s.first_name} ${s.last_name}`,
      amount: s.amount,
      sentAt: s.sent_at,
      sentBy: s.sent_by ?? null,
    })),
  );
});

reportsExtendedRouter.get('/ai-assisted-encounters', (_req, res) => {
  res.json(
    queryAll(
      'SELECT s.*, e.patient_id FROM ai_scribe_sessions s JOIN encounters e ON e.id = s.encounter_id WHERE s.status = ?',
      'applied',
    ).map((s) => {
      const p = queryOne('SELECT first_name, last_name FROM patients WHERE id = ?', String(s.patient_id));
      return { sessionId: s.id, patientName: p ? `${p.first_name} ${p.last_name}` : null, status: s.status };
    }),
  );
});
