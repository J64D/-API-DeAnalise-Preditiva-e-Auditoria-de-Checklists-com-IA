import { Router } from 'express';
import { IncidentController } from '../controllers/incident.controller.js';
import { BoardController } from '../controllers/board.controller.js';
import { requireApiToken } from '../middleware/auth.js';
import { openApiSpec, swaggerHtml } from '../docs/openapi.js';

export const apiRoutes = Router();

apiRoutes.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'api-analise-preditiva', timestamp: new Date().toISOString() });
});
apiRoutes.get('/openapi.json', (_req, res) => res.status(200).json(openApiSpec));
apiRoutes.get('/docs', (_req, res) => res.status(200).type('html').send(swaggerHtml));

apiRoutes.post('/risk/analyze', requireApiToken, IncidentController.analyzeSingle);
apiRoutes.get('/board/executive-summary', requireApiToken, BoardController.getExecutiveSummary);
