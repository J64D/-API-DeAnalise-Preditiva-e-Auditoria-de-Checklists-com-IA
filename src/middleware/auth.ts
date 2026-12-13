import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';

/** Se API_TOKEN estiver definido, exige o header x-api-key. Sem token, libera (demo local). */
export function requireApiToken(req: Request, res: Response, next: NextFunction) {
  if (!env.API_TOKEN) return next();
  if (req.get('x-api-key') !== env.API_TOKEN) {
    return res.status(401).json({ error: 'Token de API inválido ou ausente.' });
  }
  return next();
}
