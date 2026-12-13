import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { apiRoutes } from './routes/api.routes.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errors.js';
import { log } from './utils/logger.js';

dotenv.config();

const app = express();
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()),
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 180, standardHeaders: 'draft-8', legacyHeaders: false }));
app.use('/api/v1', apiRoutes);
app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
  log('info', 'engine de análise de risco ativa', { port: env.PORT });
});
