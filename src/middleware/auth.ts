import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { verifyToken, type Role, type TokenPayload } from '../auth/jwt.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

const ROLE_RANK: Record<Role, number> = { viewer: 1, auditor: 2, admin: 3 };

/**
 * Autenticação: JWT Bearer (login em POST /auth/login).
 * Compatibilidade: se API_TOKEN estiver definido, x-api-key válido
 * também autentica, com papel admin (integrações legadas).
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) {
    const payload = verifyToken(header.slice(7), env.JWT_SECRET);
    if (!payload) return res.status(401).json({ error: 'invalid_token' });
    req.user = payload;
    return next();
  }
  if (env.API_TOKEN && req.get('x-api-key') === env.API_TOKEN) {
    req.user = { sub: 'api-token', email: 'api-token', role: 'admin', iat: 0, exp: 0 };
    return next();
  }
  return res.status(401).json({ error: 'unauthorized', message: 'Faça login em POST /api/v1/auth/login.' });
}

/** Autorização RBAC: exige papel mínimo (viewer < auditor < admin). */
export function requireRole(minimum: Role) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'unauthorized' });
    if (ROLE_RANK[req.user.role] < ROLE_RANK[minimum]) {
      return res.status(403).json({ error: 'forbidden', required_role: minimum, your_role: req.user.role });
    }
    return next();
  };
}

/** @deprecated mantido para compatibilidade; use authenticate + requireRole. */
export const requireApiToken = authenticate;
