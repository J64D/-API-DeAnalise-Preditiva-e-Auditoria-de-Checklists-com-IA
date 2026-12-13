import { NextFunction, Request, Response } from 'express';
import { log } from '../utils/logger.js';

export function notFound(_req: Request, res: Response) {
  return res.status(404).json({ error: 'Rota não encontrada.' });
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  log('error', 'erro não tratado', { error: err.message });
  return res.status(500).json({ error: 'Falha interna no processamento.' });
}
