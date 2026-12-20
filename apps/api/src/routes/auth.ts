import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { execute, queryAll, queryOne } from '../db/helpers.js';
import { authRequired, requireRoles, startSession, revoke, type AuthUser } from '../middleware/auth.js';
import { onPhoneListener } from '../middleware/security.js';
import { seededPassword } from '../db/seeded-password.js';

export const authRouter = Router();

function mapAuthUser(row: Record<string, unknown>): AuthUser {
  const user: AuthUser = {
    id: String(row.id),
    email: String(row.email),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    role: row.role as AuthUser['role'],
  };
  if (row.patient_id) user.patientId = String(row.patient_id);
  return user;
}

const loginSchema = z.object({
  email: z.email().max(254),
  password: z
    .string()
    .min(1)
    .refine((value) => Buffer.byteLength(value) <= 72),
});
authRouter.post(
  '/login',
  rateLimit({
    windowMs: 60000,
    limit: 15,
    skipSuccessfulRequests: true,
    message: { error: 'Try again in one minute' },
  }),
  (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const row = queryOne(
      'SELECT id,email,password_hash,first_name,last_name,role,patient_id FROM users WHERE email=? AND active=1',
      email,
    );
    if (
      !row ||
      (onPhoneListener(req) && password !== process.env.SEEDED_PASSWORD) ||
      !bcrypt.compareSync(password, String(row.password_hash))
    ) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }
    startSession(req, res, mapAuthUser(row));
  },
);
/**
 * The accounts the EHR and Portal login forms arrive prefilled with. Their sign-in forms send the
 * email alone, and the server checks it against the seeded password, so people sign in to a demo
 * environment without knowing the password and the browser never receives it.
 */
export const DEMO_SIGN_IN_EMAILS = ['admin@se-tools.net', 'alice.smith@se-tools.net'] as const;

const demoLoginSchema = z.object({ email: z.enum(DEMO_SIGN_IN_EMAILS) });

/** The seeded password, or nothing where demo sign-in is off or no password is configured. */
function demoSignInPassword(): string | undefined {
  if (process.env.DEMO_SIGN_IN === 'off') return undefined;
  try {
    return seededPassword();
  } catch {
    return undefined;
  }
}

authRouter.post(
  '/demo-login',
  rateLimit({
    windowMs: 60000,
    limit: 15,
    skipSuccessfulRequests: true,
    message: { error: 'Try again in one minute' },
  }),
  (req, res) => {
    const password = demoSignInPassword();
    const parsed = demoLoginSchema.safeParse(req.body);
    if (!password || onPhoneListener(req) || !parsed.success) {
      res.status(404).json({ error: 'Demo sign-in is not available. Enter the password.' });
      return;
    }
    const row = queryOne(
      'SELECT id,email,password_hash,first_name,last_name,role,patient_id FROM users WHERE email=? AND active=1',
      parsed.data.email,
    );
    // Only while the account still has the seeded password: one given its own password keeps it.
    if (!row || !bcrypt.compareSync(password, String(row.password_hash))) {
      res.status(401).json({ error: 'This demo account has its own password. Enter it to sign in.' });
      return;
    }
    startSession(req, res, mapAuthUser(row));
  },
);

authRouter.post('/logout', (req, res) => {
  revoke(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

export const adminRouter = Router();
// Reference lists every signed-in user reads — patients choose a service and a
// location when booking, and all staff filter the tracking board by service,
// location and provider — so they are registered ahead of the admin-role
// guard below. Providers come back as names only, and only to staff: the full
// employee list, with emails and roles, stays behind the guard.
adminRouter.get('/service-categories', authRequired, (_req, res) =>
  res.json(queryAll('SELECT * FROM service_categories ORDER BY name')),
);
adminRouter.get('/locations', authRequired, (_req, res) => res.json(queryAll('SELECT * FROM locations ORDER BY name')));
adminRouter.get('/providers', authRequired, (req, res) => {
  if (req.user!.role === 'Patient') {
    res.status(403).json({ error: 'Insufficient permissions' });
    return;
  }
  res.json(
    queryAll(
      "SELECT id, first_name, last_name FROM users WHERE role IN ('Provider', 'Administrator') AND active = 1 ORDER BY last_name",
    ).map((u) => ({ id: u.id, firstName: u.first_name, lastName: u.last_name })),
  );
});
adminRouter.use(authRequired, requireRoles('Administrator', 'Manager', 'CustomerSupport'));

adminRouter.get('/employees', (_req, res) => {
  res.json(
    queryAll('SELECT id, email, first_name, last_name, role, active, created_at FROM users ORDER BY last_name').map(
      mapUser,
    ),
  );
});

adminRouter.post('/employees', requireRoles('Administrator'), (req, res) => {
  const { email, password, firstName, lastName, role } = loginSchema
    .extend({
      password: z
        .string()
        .min(12)
        .refine((value) => Buffer.byteLength(value) <= 72),
      firstName: z.string().trim().min(1).max(80),
      lastName: z.string().trim().min(1).max(80),
      role: z
        .enum(['Administrator', 'Manager', 'Staff', 'Provider', 'Clinician', 'CustomerSupport', 'Billing'])
        .default('Staff'),
    })
    .parse(req.body);
  const id = uuid();
  execute(
    'INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    email,
    bcrypt.hashSync(password, 10),
    firstName,
    lastName,
    role ?? 'Staff',
  );
  res.status(201).json({ id });
});

adminRouter.get('/schedules', (_req, res) =>
  res.json(
    queryAll(`
    SELECT s.*, u.first_name || ' ' || u.last_name as practitioner_name, l.name as location_name
    FROM schedules s JOIN users u ON u.id = s.practitioner_id JOIN locations l ON l.id = s.location_id
    ORDER BY s.day_of_week, s.start_time`),
  ),
);
adminRouter.get('/insurance-payers', (_req, res) =>
  res.json(queryAll('SELECT * FROM insurance_payers WHERE active = 1')),
);
adminRouter.get('/questionnaires', (_req, res) =>
  res.json(queryAll('SELECT id, title, slug, active FROM questionnaires')),
);
adminRouter.get('/questionnaires/:id', (req, res) => {
  const row = queryOne(
    'SELECT * FROM questionnaires WHERE id = ? OR slug = ?',
    String(req.params.id),
    String(req.params.id),
  );
  if (!row) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({
    id: row.id,
    title: row.title,
    slug: row.slug,
    active: row.active === 1,
    schema: JSON.parse(String(row.schema_json)),
  });
});
adminRouter.post('/questionnaires', (req, res) => {
  const { title, slug, schema } = req.body;
  const id = uuid();
  execute(
    'INSERT INTO questionnaires (id, title, slug, schema_json) VALUES (?, ?, ?, ?)',
    id,
    title,
    slug,
    JSON.stringify(schema),
  );
  res.status(201).json({ id });
});
adminRouter.put('/questionnaires/:id', (req, res) => {
  const { title, slug, schema, active } = req.body;
  execute(
    'UPDATE questionnaires SET title = COALESCE(?, title), slug = COALESCE(?, slug), schema_json = COALESCE(?, schema_json), active = COALESCE(?, active) WHERE id = ?',
    title,
    slug,
    schema ? JSON.stringify(schema) : null,
    active,
    String(req.params.id),
  );
  res.json({ ok: true });
});
adminRouter.delete('/questionnaires/:id', (req, res) => {
  execute('UPDATE questionnaires SET active = 0 WHERE id = ?', String(req.params.id));
  res.json({ ok: true });
});

adminRouter.get('/audit-logs', (_req, res) =>
  res.json(
    queryAll('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 50').map((a) => ({
      id: a.id,
      action: a.action,
      resource_type: a.resource_type,
      created_at: a.created_at,
    })),
  ),
);

adminRouter.post('/locations', (req, res) => {
  const { name, address, phone } = req.body;
  const id = uuid();
  execute('INSERT INTO locations (id, name, address, phone) VALUES (?, ?, ?, ?)', id, name, address, phone);
  res.status(201).json({ id });
});

adminRouter.post('/schedules', (req, res) => {
  const { practitionerId, locationId, dayOfWeek, startTime, endTime } = req.body;
  const id = uuid();
  execute(
    'INSERT INTO schedules (id, practitioner_id, location_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    practitionerId,
    locationId,
    dayOfWeek,
    startTime,
    endTime,
  );
  res.status(201).json({ id });
});

function mapUser(row: Record<string, unknown>) {
  return {
    id: row.id,
    email: row.email,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    active: row.active === 1,
    createdAt: row.created_at,
  };
}
