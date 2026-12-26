import { Router, type Request, type RequestHandler, type Response } from 'express';
import { createAiRateLimiters } from '../middleware/security.ts';
import {
  ensureVisitorOrUserSession,
  requireAdminUser,
  resolveScopedCognitiveUser,
} from '../middleware/auth.ts';
import {
  knowledgeVerifySchema,
  pedagogyCompareSchema,
  predictiveBenchmarkSchema,
  predictiveQuerySchema,
  recordResearchSessionSchema,
  socraticStepSchema,
  validateInput,
} from '../validators/schemas.ts';
import { compareAIApproaches, processSocraticStep } from '../pedagogyService.ts';
import {
  RESEARCH_BATTERIES,
  generateScientificResearchReport,
  loadSessionsFromDisk,
  recordExperimentSession,
} from '../researchStore.ts';
import { predictiveEngine } from '../predictivePreGenEngine.ts';
import { verifyScientificClaim } from '../cognitiveService.ts';
import { validateAndConsumeQuota } from '../quotaService.ts';
import {
  enforceMinorAndSchoolSafetyMiddleware,
  enforceSafetyCoreActiveMiddleware,
  handleAiRouteError,
} from './aiRoutes.ts';

function buildDefaultLabAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [
    ensureVisitorOrUserSession,
    enforceSafetyCoreActiveMiddleware,
    enforceMinorAndSchoolSafetyMiddleware,
    ipLimiter,
    userLimiter,
  ];
}

export function createResearchAndKnowledgeRouter(
  aiGuard: RequestHandler[] = buildDefaultLabAiGuard()
): Router {
  const router = Router();

  router.post('/api/pedagogy/socratic-step', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(socraticStepSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const action =
        payload.action ??
        (payload.requestedHintLevel === 1
          ? 'hint_level_1'
          : payload.requestedHintLevel === 2
          ? 'hint_level_2'
          : payload.requestedHintLevel === 3
          ? 'hint_level_3_full'
          : payload.studentInput || payload.studentMessage
          ? 'check_student_step'
          : 'ask_initial_question');

      const result = await processSocraticStep({
        problemText: payload.problemText,
        studentInput: payload.studentInput ?? payload.studentMessage ?? '',
        action,
        hintsUsedSoFar: payload.hintsUsedSoFar ?? payload.hintsUsedCount ?? 0,
        history: (payload.history || []).map((h) => ({
          role: h.role === 'model' || h.role === 'tutor' ? 'model' : 'user',
          parts: h.parts ?? h.text ?? '',
        })),
      });
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка сократического разбора шага');
    }
  });

  router.post('/api/pedagogy/compare', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(pedagogyCompareSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }
      const comparison = await compareAIApproaches(payload.topic, payload.problem);
      res.json(comparison);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка сравнительного анализа');
    }
  });

  router.get('/api/research/batteries', (_req: Request, res: Response) => {
    res.json({ batteries: RESEARCH_BATTERIES });
  });

  router.post('/api/research/record-session', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(recordResearchSessionSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error });
        return;
      }

      const delta =
        typeof payload.deltaScorePercent === 'number'
          ? payload.deltaScorePercent
          : payload.postTestResult.scorePercent - payload.preTestResult.scorePercent;

      const saved = recordExperimentSession({
        userId: scoped.targetKey,
        userEmail: req.auth?.email,
        topicId: payload.topicId,
        topicTitle: payload.topicTitle,
        method: payload.method,
        isDemonstrationSample: false,
        preTestResult: payload.preTestResult,
        learningPhase: payload.learningPhase,
        postTestResult: payload.postTestResult,
        deltaScorePercent: delta,
      });
      res.json({ success: true, session: saved });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/research/sessions', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const sessions = loadSessionsFromDisk();

    if (req.auth?.authenticated && req.auth.role === 'admin') {
      const filtered = requested ? sessions.filter((s) => s.userId === requested.toLowerCase()) : sessions;
      res.json({ sessions: filtered });
      return;
    }

    const ownKeys = new Set(
      [req.auth?.userId?.toLowerCase(), req.auth?.email?.toLowerCase()].filter(Boolean) as string[]
    );
    if (requested && !ownKeys.has(requested.trim().toLowerCase())) {
      res.status(req.auth?.authenticated ? 403 : 401).json({
        error: 'Доступ к экспериментальным сессиям другого пользователя запрещён.',
      });
      return;
    }

    const filtered = ownKeys.size > 0 ? sessions.filter((s) => ownKeys.has(s.userId.toLowerCase())) : [];
    res.json({ sessions: filtered });
  });

  router.get('/api/research/report', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId.trim() : undefined;
    const isAdmin = Boolean(req.auth?.authenticated && req.auth.role === 'admin');

    if (isAdmin) {
      const reportData = generateScientificResearchReport(requested || undefined);
      res.json(reportData);
      return;
    }

    const ownKeys = Array.from(
      new Set([req.auth?.userId?.toLowerCase(), req.auth?.email?.toLowerCase()].filter(Boolean) as string[])
    );
    if (requested && !ownKeys.includes(requested.toLowerCase())) {
      res.status(req.auth?.authenticated ? 403 : 401).json({
        error: 'Доступ к научному отчёту другого пользователя запрещён.',
      });
      return;
    }

    const reportData = generateScientificResearchReport(ownKeys);
    res.json(reportData);
  });

  router.post('/api/predictive/query', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(predictiveQuerySchema, req.body);
      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }
      const result = await predictiveEngine.resolveQuery(payload.query, {
        bypassCache: payload.strategy === 'A_REALTIME_LLM',
        forceRealtime: payload.strategy === 'A_REALTIME_LLM',
      });
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка predictive query');
    }
  });

  router.post('/api/predictive/run-nightly', requireAdminUser, async (_req: Request, res: Response) => {
    try {
      const batchResult = await predictiveEngine.runNightlyPreGenerationBatch();
      res.json(batchResult);
    } catch (err) {
      handleAiRouteError(res, err, 'Ошибка фоновой предгенерации');
    }
  });

  router.get('/api/predictive/stats', (_req: Request, res: Response) => {
    res.json(predictiveEngine.getStats());
  });

  router.post('/api/predictive/benchmark', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(predictiveBenchmarkSchema, req.body || {});
      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }
      const results = await predictiveEngine.runComparativeBenchmark(payload.queries);
      res.json({ metrics: results, results });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка запуска бенчмарка');
    }
  });

  router.post('/api/knowledge/verify', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(knowledgeVerifySchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const report = await verifyScientificClaim({
        claim: payload.claim,
        domain: payload.domain || payload.nodeTitle,
      });
      res.json({ report });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка верификации утверждения');
    }
  });

  return router;
}
