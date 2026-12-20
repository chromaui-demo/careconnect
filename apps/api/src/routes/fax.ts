import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired } from '../middleware/auth.js';

export const faxRouter = Router();
faxRouter.use(authRequired);

faxRouter.get('/outbound', (_req, res) => {
  res.json(
    queryAll(
      `SELECT f.*, p.first_name, p.last_name FROM fax_outbound f LEFT JOIN patients p ON p.id = f.patient_id
       ORDER BY COALESCE(f.sent_at, f.created_at) DESC`,
    ).map(mapOutbound),
  );
});

/** US fax numbers: 10 digits (an optional leading 1 is dropped), stored as (555) 123-4567. */
export function normalizeFaxNumber(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1);
  if (digits.length !== 10 || /^[01]/.test(digits)) return null;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

faxRouter.post('/outbound', (req, res) => {
  const { recipientFax, subject, patientId, pages } = req.body as Record<string, unknown>;
  const fax = normalizeFaxNumber(String(recipientFax ?? ''));
  if (!fax) {
    res.status(400).json({ error: 'Enter a 10-digit US fax number, e.g. (555) 123-4567.' });
    return;
  }
  const pageCount = Number(pages ?? 1);
  if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 200) {
    res.status(400).json({ error: 'Pages must be a whole number from 1 to 200.' });
    return;
  }
  const id = uuid();
  const sentAt = new Date().toISOString();
  execute(
    'INSERT INTO fax_outbound (id, patient_id, recipient_fax, subject, pages, status, sent_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    id,
    patientId ? String(patientId) : null,
    fax,
    String(subject ?? '').trim() || 'Medical records',
    pageCount,
    'sent',
    sentAt,
  );
  res.status(201).json({ id, status: 'sent', recipientFax: fax, sentAt });
});

faxRouter.get('/inbound', (_req, res) => {
  res.json(queryAll('SELECT * FROM fax_inbound ORDER BY received_at DESC').map(mapInbound));
});

faxRouter.patch('/inbound/:id/match', (req, res) => {
  const { patientId } = req.body as { patientId?: string };
  if (!patientId || !queryOne('SELECT id FROM patients WHERE id = ?', String(patientId))) {
    res.status(404).json({ error: 'Patient not found' });
    return;
  }
  execute("UPDATE fax_inbound SET patient_id = ?, status = 'matched' WHERE id = ?", patientId, String(req.params.id));
  const row = queryOne('SELECT * FROM fax_inbound WHERE id = ?', String(req.params.id));
  res.json(row ? mapInbound(row) : { ok: true });
});

faxRouter.get('/inbound/:id', (req, res) => {
  const row = queryOne('SELECT * FROM fax_inbound WHERE id = ?', String(req.params.id));
  if (!row) {
    res.status(404).json({ error: 'Fax not found' });
    return;
  }
  res.json(mapInbound(row));
});

/** Undo a match: the fax goes back to the unmatched queue. */
faxRouter.patch('/inbound/:id/unmatch', (req, res) => {
  execute("UPDATE fax_inbound SET patient_id = NULL, status = 'unmatched' WHERE id = ?", String(req.params.id));
  const row = queryOne('SELECT * FROM fax_inbound WHERE id = ?', String(req.params.id));
  res.json(row ? mapInbound(row) : { ok: true });
});

function mapOutbound(row: Record<string, unknown>) {
  return {
    id: row.id,
    recipientFax: row.recipient_fax,
    subject: row.subject,
    patientName: row.first_name ? `${row.first_name} ${row.last_name}` : null,
    status: row.status,
    pages: row.pages,
    sentAt: row.sent_at,
    createdAt: row.created_at,
  };
}

function mapInbound(row: Record<string, unknown>) {
  const patient = row.patient_id
    ? queryOne('SELECT first_name, last_name FROM patients WHERE id = ?', String(row.patient_id))
    : null;
  return {
    id: row.id,
    senderFax: row.sender_fax,
    status: row.status,
    pages: row.pages,
    receivedAt: row.received_at,
    patientId: row.patient_id,
    patientName: patient ? `${patient.first_name} ${patient.last_name}` : null,
  };
}
