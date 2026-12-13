import { Router } from 'express';
import { IncidentController } from '../controllers/incident.controller.js';
import { BoardController } from '../controllers/board.controller.js';
import { requireApiToken } from '../middleware/auth.js';
import { openApiSpec, swaggerHtml } from '../docs/openapi.js';
import { auditsRepository } from '../db/audits.repository.js';
import { z } from 'zod';

export const apiRoutes = Router();

apiRoutes.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-analise-preditiva', database: auditsRepository.persistent ? 'postgresql' : 'memory', timestamp: new Date().toISOString() });
});
apiRoutes.get('/openapi.json', (_req, res) => res.status(200).json(openApiSpec));
apiRoutes.get('/docs', (_req, res) => res.status(200).type('html').send(swaggerHtml));

apiRoutes.post('/risk/analyze', requireApiToken, IncidentController.analyzeSingle);
apiRoutes.get('/board/executive-summary', requireApiToken, BoardController.getExecutiveSummary);

const createAudit = z.object({
  id_auditoria: z.string().min(3).max(40),
  setor: z.enum(['LOGISTICA', 'SEGURANCA', 'COMPLIANCE']),
  item_controle: z.string().min(3).max(200),
  status: z.enum(['CONFORME', 'NAO_CONFORME']),
  evidencia_descrita: z.string().min(3).max(2000),
  data_auditoria: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

apiRoutes.post('/audits', requireApiToken, async (req, res) => {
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
