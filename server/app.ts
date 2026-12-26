import express, { type Express, type Request, type RequestHandler, type Response } from 'express';
import {
  corsMiddleware,
  createAiRateLimiters,
  createRateLimiter,
  csrfProtectionMiddleware,
  globalErrorHandler,
  securityHeadersMiddleware,
} from './middleware/security.ts';
import { attachAuthContext, requireAdminUser, requireAuthenticatedUser } from './middleware/auth.ts';
import { createAuthRouter } from './routes/authRoutes.ts';
import { createAiRouter, enforceMinorAndSchoolSafetyMiddleware, enforceSafetyCoreActiveMiddleware } from './routes/aiRoutes.ts';
import { createMediaAndGmailRouter } from './routes/mediaAndGmailRoutes.ts';
import { createResearchAndKnowledgeRouter } from './routes/researchAndKnowledgeRoutes.ts';
import { createCognitiveRouter } from './routes/cognitiveRoutes.ts';
import { createShivaRouter } from './routes/shivaRoutes.ts';
import { createAgiRouter } from './routes/agiRoutes.ts';
import { createInnovationRouter } from './routes/innovationRoutes.ts';
import { createDeepResearchRouter } from './routes/deepResearchRoutes.ts';
import { createLearningDynamicsRouter } from './routes/learningDynamicsRoutes.ts';
import { isSafetyStopActive } from './services/agiArchitectureService.ts';
import { getAiTelemetry } from './services/aiClient.ts';
import { BILIMORA_AGENTS } from '../src/data/agentsCatalog.ts';
import {
  checkStorageReadiness,
  getObservabilitySnapshot,
  isShuttingDown,
  requestObservabilityMiddleware,
} from './utils/observability.ts';
import { getAllCircuitBreakerSnapshots } from './utils/circuitBreaker.ts';
import { verifyLatestBackupIntegrity } from './utils/atomicStore.ts';
import { predictiveEngine } from './predictivePreGenEngine.ts';

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(securityHeadersMiddleware);
  app.use(corsMiddleware);
  app.use('/api', requestObservabilityMiddleware);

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
      safetyStopActive: isSafetyStopActive(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get(['/api/ready', '/readyz'], (_req: Request, res: Response) => {
    const draining = isShuttingDown();
    const storage = checkStorageReadiness();
    const breakers = getAllCircuitBreakerSnapshots();
    const ready = !draining && storage.ok;

    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      draining,
      storage: { ok: storage.ok, ...(storage.reason ? { reason: storage.reason } : {}) },
      circuitBreakers: breakers,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/admin/telemetry', requireAdminUser, (_req: Request, res: Response) => {
    const backups = [
      '.server_user_store.json',
      '.server_cognitive_store.json',
      '.server_thinking_store.json',
      '.server_programs_store.json',
      '.server_research_store.json',
      '.server_shiva_store.json',
      '.server_agi_store.json',
      '.server_deep_research_store.json',
      '.server_predictive_store.json',
      '.server_independence_store.json',
      '.server_transfer_store.json',
      '.server_learning_dynamics_store.json',
    ].map((f) => verifyLatestBackupIntegrity(f));

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      observability: getObservabilitySnapshot(),
      ai: getAiTelemetry(),
      predictiveCache: predictiveEngine.getStats(),
      circuitBreakers: getAllCircuitBreakerSnapshots(),
      backups,
    });
  });

  const { ipLimiter: aiIpLimiter, userLimiter: aiUserLimiter } = createAiRateLimiters();
  const aiGuard: RequestHandler[] = [
    requireAuthenticatedUser,
    enforceSafetyCoreActiveMiddleware,
    enforceMinorAndSchoolSafetyMiddleware,
    aiIpLimiter,
    aiUserLimiter,
  ];

  app.use(createAuthRouter());
  app.use(createAiRouter(aiGuard, aiIpLimiter));
  app.use(createMediaAndGmailRouter());
  app.use(createResearchAndKnowledgeRouter(aiGuard));
  app.use(createCognitiveRouter(aiGuard));
  app.use(createShivaRouter(aiGuard));
  app.use(createAgiRouter());
  app.use(createInnovationRouter(aiGuard, aiIpLimiter));
  app.use(createDeepResearchRouter(aiGuard));
  app.use(createLearningDynamicsRouter());

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint не найден', code: 'NOT_FOUND' });
  });

  app.use(globalErrorHandler);

  return app;
}
