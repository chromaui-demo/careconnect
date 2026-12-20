import express from 'express';
import { isIPv4 } from 'node:net';
import helmet from 'helmet';
import { createServer } from 'node:https';
import { readFileSync } from 'node:fs';
import { authRequired } from './middleware/auth.js';
import { clientGuard, accessGuard, handleError } from './middleware/security.js';
import { initializeDatabase } from './db/initialize.js';
import { advanceDemoClock } from './db/demo-clock.js';
import { authRouter, adminRouter } from './routes/auth.js';
import { patientsRouter } from './routes/patients.js';
import { appointmentsRouter } from './routes/appointments.js';
import { encountersRouter, reportsRouter, tasksRouter } from './routes/encounters.js';
import { paperworkRouter } from './routes/paperwork.js';
import { telemedRouter } from './routes/telemed.js';
import { labsRouter, erxRouter } from './routes/clinical.js';
import { billingRouter } from './routes/billing.js';
import { billingExtendedRouter } from './routes/billing-extended.js';
import { faxRouter } from './routes/fax.js';
import { aiRouter, labsInboxRouter } from './routes/ai.js';
import {
  clinicalExtendedRouter,
  documentsRouter,
  auditRouter,
  externalLabsRouter,
  inhouseLabsRouter,
  radiologyRouter,
} from './routes/clinical-extended.js';
import { reportsExtendedRouter } from './routes/reports-extended.js';
import { portalRouter } from './routes/portal.js';
import { APP_VERSION } from './version.js';

const PORT = Number(process.env.PORT ?? 5000);
const HOST = '127.0.0.1';
const phoneHost = process.env.CARECONNECT_API_HOST;
const phoneEnabled = phoneHost && phoneHost !== HOST;
if (
  phoneEnabled &&
  (!process.env.CARECONNECT_TLS_KEY ||
    !process.env.CARECONNECT_TLS_CERT ||
    (process.env.SEEDED_PASSWORD?.trim().length ?? 0) < 16 ||
    Buffer.byteLength(process.env.SEEDED_PASSWORD ?? '') > 72 ||
    !/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(phoneHost) ||
    !isIPv4(phoneHost))
) {
  throw new Error(
    'Phone mode requires a specific LAN address, TLS key and certificate and a private SEEDED_PASSWORD of at least 16 characters.',
  );
}

initializeDatabase();
// Keep the demo current past midnight on a server that stays up.
setInterval(() => {
  try {
    const days = advanceDemoClock();
    if (days > 0) console.log(`Demo data moved forward ${days} day${days === 1 ? '' : 's'} to today.`);
  } catch (error) {
    console.error('Could not move the demo data forward', error);
  }
}, 3600000).unref();
const app = express();
// Deployed, the API sits behind a reverse proxy on the same machine. Trust only
// that hop, so rate limits see each client's address instead of the proxy's.
app.set('trust proxy', 'loopback');
app.use(helmet({ strictTransportSecurity: false }));
app.use(express.json({ limit: '2mb' }));

// The demo data is dated by the server's calendar day. Clients that must see the
// same "today", such as the end-to-end suite, read the zone from here.
const SERVER_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'careconnect-api', version: APP_VERSION, timeZone: SERVER_TIME_ZONE });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'careconnect-api', version: APP_VERSION, timeZone: SERVER_TIME_ZONE });
});

app.use('/api', clientGuard);
app.use('/api/auth', authRouter);
app.use('/api', authRequired, accessGuard);
app.use('/api/admin', adminRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/encounters', encountersRouter);
app.use('/api/paperwork', paperworkRouter);
app.use('/api/telemed', telemedRouter);
app.use('/api/labs', labsRouter);
app.use('/api/labs-inbox', labsInboxRouter);
app.use('/api/erx', erxRouter);
app.use('/api/billing', billingRouter);
app.use('/api/billing', billingExtendedRouter);
app.use('/api/fax', faxRouter);
app.use('/api/ai-scribe', aiRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/reports', reportsExtendedRouter);
app.use('/api/clinical', clinicalExtendedRouter);
app.use('/api/external-labs', externalLabsRouter);
app.use('/api/inhouse-labs', inhouseLabsRouter);
app.use('/api/radiology', radiologyRouter);
app.use('/api/documents', documentsRouter);
app.use('/api/audit-logs', auditRouter);
app.use('/api/portal', portalRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(handleError);
if (phoneEnabled) {
  createServer(
    { key: readFileSync(process.env.CARECONNECT_TLS_KEY!), cert: readFileSync(process.env.CARECONNECT_TLS_CERT!) },
    app,
  ).listen(PORT + 1, phoneHost);
}

app.listen(PORT, HOST, () => {
  console.log(`CareConnect API listening on http://${HOST}:${PORT}`);
});
