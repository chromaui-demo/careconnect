import type { Request, RequestHandler, ErrorRequestHandler } from 'express';
import type { TLSSocket } from 'node:tls';
import { z } from 'zod';
import { isStaffRole } from '../services/patient-access.js';

// Deployed APIs listen on loopback behind a reverse proxy (nginx) that serves each web app and
// its /api from the same public host, so the public host name and same-host origins are expected
// there. Only requests that reached the loopback listener count: the optional LAN listener for
// phones (CARECONNECT_API_HOST) keeps the local-only rules.
const proxied = process.env.NODE_ENV === 'production';
const loopbackAddresses = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];
// The optional phone listener is the API's own TLS server. Behind the deployed HTTPS proxy
// req.secure is also true, so check the socket rather than the forwarded protocol.
export function onPhoneListener(req: Request) {
  return (req.socket as TLSSocket).encrypted === true;
}
function sameHost(origin: string, hostname: string) {
  try {
    return new URL(origin).hostname === hostname;
  } catch {
    return false;
  }
}

// Web apps proxy /api on their own origins. Never grant cross-origin credentials.
export const clientGuard: RequestHandler = (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  const client = req.get('X-CareConnect-Client');
  const origin = req.get('origin');
  const port = client === 'ehr' ? 4000 : 4001;
  const localOrigins = ['http://localhost:' + port, 'http://127.0.0.1:' + port];
  const behindProxy = proxied && loopbackAddresses.includes(req.socket.localAddress ?? '');
  if (
    (!onPhoneListener(req) && !behindProxy && !['localhost', '127.0.0.1', '10.0.2.2'].includes(req.hostname)) ||
    !['ehr', 'portal', 'mobile'].includes(client ?? '') ||
    (origin &&
      (client === 'mobile' ||
        !(localOrigins.includes(origin) || (behindProxy && sameHost(origin, req.hostname))))) ||
    (onPhoneListener(req) && client !== 'mobile') ||
    (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
  ) {
    res.status(403).json({ error: 'Unsupported client or origin' });
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method) && !req.is('application/json') && req.headers['content-length'] !== '0') {
    res.status(415).json({ error: 'JSON required' });
    return;
  }
  if (
    !['GET', 'HEAD'].includes(req.method) &&
    req.body != null &&
    !z.record(z.string(), z.unknown()).safeParse(req.body).success
  ) {
    res.status(400).json({ error: 'Expected a JSON object' });
    return;
  }
  next();
};
export const accessGuard: RequestHandler = (req, res, next) => {
  const root = req.path.split('/')[1]?.toLowerCase();
  const role = req.user?.role;
  if (
    role &&
    (isStaffRole(role) ||
      root === 'auth' ||
      (role === 'Patient' && ['portal', 'appointments', 'paperwork', 'telemed', 'admin'].includes(root)) ||
      (role === 'Billing' && ['billing', 'admin'].includes(root)))
  )
    return next();
  res.status(403).json({ error: 'Insufficient permissions' });
};
export const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = err.status === 413 ? 413 : err.status === 400 || err instanceof z.ZodError ? 400 : 500;
  res.status(status).json({ error: status === 500 ? 'Request failed' : 'Invalid request' });
};
