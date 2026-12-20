import type { Request, Response, NextFunction } from 'express';
import { randomBytes } from 'node:crypto';
import { parseCookie } from 'cookie';
import { queryOne } from '../db/helpers.js';
import type { UserRole, AuthUser } from '@careconnect/types';

export type { UserRole, AuthUser };
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// A single local API owns all sessions. Restarting it invalidates every credential.
const sessions = new Map<string, { user: AuthUser; expires: number; client: string }>();
const lifetime = 8 * 60 * 60 * 1000;
const cookieOptions = { httpOnly: true, sameSite: 'strict', path: '/api' } as const;
function cookieName(req: Request) {
  const client = req.get('X-CareConnect-Client');
  if (client === 'ehr' || client === 'portal') return 'cc_' + client;
}
function credential(req: Request) {
  const name = cookieName(req);
  return name ? parseCookie(req.headers.cookie ?? '')[name] : req.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];
}
export function revoke(req: Request, res: Response) {
  sessions.delete(credential(req) ?? '');
  const name = cookieName(req);
  if (name) res.clearCookie(name, cookieOptions);
}
export function startSession(req: Request, res: Response, user: AuthUser) {
  const name = cookieName(req);
  const patient = user.role === 'Patient';
  const wrongClient = name === 'cc_ehr' ? patient : !patient;
  if (wrongClient || (patient && !user.patientId)) {
    res.status(403).json({ error: name === 'cc_ehr' ? 'Use a staff account' : 'Use a linked patient account' });
    return;
  }
  sessions.delete(credential(req) ?? '');
  for (const [key, session] of sessions) if (session.expires <= Date.now()) sessions.delete(key);
  const token = randomBytes(32).toString('base64url');
  sessions.set(token, { user, expires: Date.now() + lifetime, client: req.get('X-CareConnect-Client')! });
  if (name) {
    res.cookie(name, token, { ...cookieOptions, secure: req.secure, maxAge: lifetime });
    res.json({ user });
  } else res.json({ token, user });
}
export function authRequired(req: Request, res: Response, next: NextFunction) {
  if (req.user) return next();
  const token = credential(req) ?? '';
  const session = sessions.get(token);
  const user = session?.user;
  if (
    !session ||
    session.client !== req.get('X-CareConnect-Client') ||
    !user ||
    session.expires <= Date.now() ||
    !queryOne(
      'SELECT id FROM users WHERE id=? AND active=1 AND role=? AND patient_id IS ?',
      user.id,
      user.role,
      user.patientId ?? null,
    )
  ) {
    sessions.delete(token);
    res.status(401).json({ error: 'Sign in required' });
    return;
  }
  req.user = user;
  next();
}
export function requireRoles(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }
    next();
  };
}
