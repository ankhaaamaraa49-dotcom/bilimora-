import express, { type Express, type Request, type Response } from 'express';
import {
  corsMiddleware,
  createRateLimiter,
  csrfProtectionMiddleware,
  globalErrorHandler,
  securityHeadersMiddleware,
} from './middleware/security.ts';
import { attachAuthContext } from './middleware/auth.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createAiRouter } from './routes/aiRoutes.ts';
import { createMediaAndGmailRouter } from './routes/mediaAndGmailRoutes.ts';
import { createResearchAndKnowledgeRouter } from './routes/researchAndKnowledgeRoutes.ts';
import { createCognitiveRouter } from './routes/cognitiveRoutes.ts';
import { getAiTelemetry } from './services/aiClient.ts';
import { BILIMORA_AGENTS } from '../src/data/agentsCatalog.ts';

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);

  const globalApiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    max: 300,
    message: 'Слишком много запросов с вашего адреса. Попробуйте чуть позже.',
  });

  app.use('/api', globalApiLimiter);
  app.use('/api', express.json({ limit: '2mb' }));
  app.use('/api', express.urlencoded({ extended: false, limit: '512kb' }));
  app.use('/api', csrfProtectionMiddleware);
  app.use('/api', attachAuthContext);

  app.get(['/api/health', '/healthz'], (_req: Request, res: Response) => {
    const ai = getAiTelemetry();
    res.json({
      status: 'ok',
      service: 'bilimora-platform',
      agentsCount: BILIMORA_AGENTS.length,
      aiConfigured: ai.configured,
      timestamp: new Date().toISOString(),
    });
  });

  app.use(createAuthRouter());
  app.use(createAiRouter());
  app.use(createMediaAndGmailRouter());
  app.use(createResearchAndKnowledgeRouter());
  app.use(createCognitiveRouter());

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint не найден', code: 'NOT_FOUND' });
  });

  app.use(globalErrorHandler);

  return app;
}
