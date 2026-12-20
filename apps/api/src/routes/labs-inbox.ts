import type { Router } from 'express';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { flagResult, formatReferenceInterval, referenceIntervalFor } from '../services/lab-reference.js';

function mapInboxRow(r: Record<string, unknown>) {
  const testName = String(r.test_name);
  const matched = r.matched_patient_id
    ? queryOne('SELECT first_name, last_name, mrn FROM patients WHERE id = ?', String(r.matched_patient_id))
    : undefined;
  return {
    id: String(r.id),
    patientName: String(r.reported_name ?? r.patient_name),
    reportedName: String(r.reported_name ?? r.patient_name),
    reportedDob: r.reported_dob ? String(r.reported_dob) : null,
    reportedSex: r.reported_sex ? String(r.reported_sex) : null,
    orderingProvider: r.ordering_provider ? String(r.ordering_provider) : null,
    performingLab: r.performing_lab ? String(r.performing_lab) : null,
    testName,
    resultValue: r.result_value === null ? undefined : String(r.result_value),
    resultUnit: r.result_unit === null ? undefined : String(r.result_unit),
    flag: flagResult(testName, r.result_value, r.result_unit),
    referenceRange: formatReferenceInterval(referenceIntervalFor(testName)),
    receivedAt: String(r.received_at),
    status: String(r.status),
    matchedPatientId: r.matched_patient_id ? String(r.matched_patient_id) : null,
    matchedPatientName: matched ? `${matched.first_name} ${matched.last_name}` : null,
    matchedPatientMrn: matched?.mrn ? String(matched.mrn) : null,
    matchedAt: r.matched_at ? String(r.matched_at) : null,
    matchedBy: r.matched_by ? String(r.matched_by) : null,
  };
}

function normalizeName(s: string) {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Unsolicited results from outside labs: list, compare identifiers, match with confirmation, undo. */
export function registerLabsInboxRoutes(router: Router) {
  router.get('/unsolicited', (req, res) => {
    const status = req.query.status === 'matched' ? 'matched' : 'inbox';
    const order = status === 'matched' ? 'matched_at DESC' : 'received_at DESC';
    res.json(
      queryAll(`SELECT * FROM unsolicited_lab_results WHERE status = ? ORDER BY ${order} LIMIT 200`, status).map(
        mapInboxRow,
      ),
    );
  });

  /** Charts that could be the reported patient, strongest identifier agreement first. */
  router.get('/unsolicited/:id/candidates', (req, res) => {
    const row = queryOne('SELECT * FROM unsolicited_lab_results WHERE id = ?', String(req.params.id));
    if (!row) {
      res.status(404).json({ error: 'Lab result not found' });
      return;
    }
    const reportedName = normalizeName(String(row.reported_name ?? row.patient_name));
    const [first = '', ...rest] = reportedName.split(' ');
    const last = rest.join(' ');
    const dob = row.reported_dob ? String(row.reported_dob) : '';
    const rows = queryAll(
      `SELECT id, first_name, last_name, date_of_birth, gender, phone, mrn FROM patients
       WHERE lower(last_name) = ? OR lower(first_name) = ? OR date_of_birth = ? LIMIT 25`,
      last,
      first,
      dob,
    );
    const candidates = rows
      .map((p) => {
        const nameMatch = normalizeName(`${p.first_name} ${p.last_name}`) === reportedName;
        const dobMatch = Boolean(dob) && String(p.date_of_birth) === dob;
        const sexMatch = !row.reported_sex || String(p.gender) === String(row.reported_sex);
        return {
          id: String(p.id),
          name: `${p.first_name} ${p.last_name}`,
          dateOfBirth: String(p.date_of_birth),
          sex: String(p.gender),
          phone: p.phone ? String(p.phone) : null,
          mrn: p.mrn ? String(p.mrn) : null,
          nameMatch,
          dobMatch,
          sexMatch,
          score: (nameMatch ? 2 : 0) + (dobMatch ? 2 : 0) + (sexMatch ? 1 : 0),
        };
      })
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    res.json({ result: mapInboxRow(row), candidates });
  });

  /** Earlier results of the same test for a chart: in-house orders and previously matched outside results. */
  router.get('/unsolicited/:id/history/:patientId', (req, res) => {
    const row = queryOne('SELECT test_name FROM unsolicited_lab_results WHERE id = ?', String(req.params.id));
    if (!row) {
      res.status(404).json({ error: 'Lab result not found' });
      return;
    }
    const test = String(row.test_name);
    const patientId = String(req.params.patientId);
    const outside = queryAll(
      `SELECT received_at AS d, result_value AS v, result_unit AS u FROM unsolicited_lab_results
       WHERE matched_patient_id = ? AND lower(test_name) = lower(?) AND status = 'matched'`,
      patientId,
      test,
    ).map((r) => ({ date: String(r.d), value: Number(r.v), unit: String(r.u ?? ''), source: 'Outside lab' }));
    const inHouse = queryAll(
      `SELECT r.resulted_at AS d, r.result_value AS v, r.result_unit AS u FROM lab_results r
       JOIN lab_orders o ON o.id = r.lab_order_id JOIN encounters e ON e.id = o.encounter_id
       WHERE e.patient_id = ? AND lower(o.test_name) = lower(?) AND r.resulted_at IS NOT NULL`,
      patientId,
      test,
    ).map((r) => ({ date: String(r.d), value: Number(r.v), unit: String(r.u ?? ''), source: 'CareConnect order' }));
    const ref = referenceIntervalFor(test);
    res.json({
      testName: test,
      referenceLow: ref?.low ?? null,
      referenceHigh: ref?.high ?? null,
      unit: ref?.unit ?? null,
      points: [...outside, ...inHouse]
        .filter((p) => Number.isFinite(p.value))
        .sort((a, b) => a.date.localeCompare(b.date)),
    });
  });

  router.post('/unsolicited/:id/match', (req, res) => {
    const id = String(req.params.id);
    const { patientId } = req.body as { patientId?: string };
    const row = queryOne('SELECT * FROM unsolicited_lab_results WHERE id = ?', id);
    const patient = patientId
      ? queryOne('SELECT first_name, last_name FROM patients WHERE id = ?', String(patientId))
      : undefined;
    if (!row || !patient) {
      res.status(404).json({ error: 'Lab result or patient not found' });
      return;
    }
    if (row.status !== 'inbox') {
      res.status(409).json({ error: 'This result has already been matched.' });
      return;
    }
    const by = req.user ? `${req.user.firstName} ${req.user.lastName}`.trim() : null;
    execute(
      `UPDATE unsolicited_lab_results SET status = 'matched', patient_name = ?, matched_patient_id = ?, matched_at = ?,
         matched_by = ?, reported_name = COALESCE(reported_name, patient_name) WHERE id = ?`,
      `${patient.first_name} ${patient.last_name}`,
      String(patientId),
      new Date().toISOString(),
      by,
      id,
    );
    res.json(mapInboxRow(queryOne('SELECT * FROM unsolicited_lab_results WHERE id = ?', id)!));
  });

  /** Undo a match: the result goes back to the inbox under the name the lab reported. */
  router.post('/unsolicited/:id/unmatch', (req, res) => {
    const id = String(req.params.id);
    const row = queryOne('SELECT * FROM unsolicited_lab_results WHERE id = ?', id);
    if (!row) {
      res.status(404).json({ error: 'Lab result not found' });
      return;
    }
    execute(
      `UPDATE unsolicited_lab_results SET status = 'inbox', patient_name = COALESCE(reported_name, patient_name),
         matched_patient_id = NULL, matched_at = NULL, matched_by = NULL WHERE id = ?`,
      id,
    );
    res.json(mapInboxRow(queryOne('SELECT * FROM unsolicited_lab_results WHERE id = ?', id)!));
  });
}
