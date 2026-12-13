import { Router } from 'express';
import { IncidentController } from '../controllers/incident.controller.js';
import { BoardController } from '../controllers/board.controller.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { usersRepository } from '../auth/users.repository.js';
import { signToken } from '../auth/jwt.js';
import { env } from '../config/env.js';
import { openApiSpec, swaggerHtml } from '../docs/openapi.js';
import { auditsRepository } from '../db/audits.repository.js';
import { z } from 'zod';

export const apiRoutes = Router();

apiRoutes.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-analise-preditiva', database: auditsRepository.persistent ? 'postgresql' : 'memory', timestamp: new Date().toISOString() });
});
apiRoutes.get('/openapi.json', (_req, res) => res.status(200).json(openApiSpec));
apiRoutes.get('/docs', (_req, res) => res.status(200).type('html').send(swaggerHtml));

apiRoutes.post('/risk/analyze', authenticate, requireRole('auditor'), IncidentController.analyzeSingle);
apiRoutes.get('/board/executive-summary', authenticate, requireRole('viewer'), BoardController.getExecutiveSummary);

const createAudit = z.object({
  id_auditoria: z.string().min(3).max(40),
  setor: z.enum(['LOGISTICA', 'SEGURANCA', 'COMPLIANCE']),
  item_controle: z.string().min(3).max(200),
  status: z.enum(['CONFORME', 'NAO_CONFORME']),
  evidencia_descrita: z.string().min(3).max(2000),
  data_auditoria: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

apiRoutes.post('/audits', authenticate, requireRole('auditor'), async (req, res) => {
  const parsed = createAudit.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation', issues: parsed.error.issues });
  try {
    const created = await auditsRepository.create(parsed.data);
    return res.status(201).json(created);
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      return res.status(409).json({ error: 'audit_already_exists' });
    }
    throw error;
  }
});

const loginInput = z.object({ email: z.string().email(), password: z.string().min(1).max(200) });

apiRoutes.post('/auth/login', async (req, res) => {
  const parsed = loginInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation' });
  const user = await usersRepository.authenticate(parsed.data.email, parsed.data.password);
  if (!user) return res.status(401).json({ error: 'invalid_credentials' });
  const token = signToken({ sub: user.id, email: user.email, role: user.role }, env.JWT_SECRET);
  return res.status(200).json({ token, token_type: 'Bearer', expires_in: 3600, user });
});

apiRoutes.get('/auth/me', authenticate, (req, res) => {
  return res.status(200).json({ id: req.user!.sub, email: req.user!.email, role: req.user!.role });
});
