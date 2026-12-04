import { Router, type Request, type Response } from 'express';
import { createRateLimiter } from '../middleware/security.ts';
import { resolveScopedCognitiveUser } from '../middleware/auth.ts';
import {
  cognitiveDecayReviewSchema,
  cognitiveErrorDrillSchema,
  cognitiveEventSchema,
  cognitiveMirrorSchema,
  cognitivePersonalProfileSchema,
  cognitiveReverseEvalSchema,
  cognitiveTransferEvalSchema,
  cognitiveTransferGenSchema,
  validateInput,
} from '../validators/schemas.ts';
import {
  deleteUserProfile,
  evaluateReverseLearningExplanation,
  evaluateTransferAttempt,
  exportUserCognitiveProfile,
  generateErrorDnaDrill,
  generateTransferChallenge,
  getOrCreateProfile,
  recordLearningEvent,
  reviewKnowledgeDecayTopic,
  runCognitiveMirrorAnalysis,
  updatePersonalProfile,
} from '../cognitiveService.ts';
import { validateAndConsumeQuota } from '../quotaService.ts';
import { handleAiRouteError } from './aiRoutes.ts';

const cogAiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 35,
  message: 'Слишком много запросов к когнитивному анализатору. Попробуйте через минуту.',
  keyGenerator: (req) => req.auth?.userId || req.ip || 'anon',
});

export function createCognitiveRouter(): Router {
  const router = Router();

  router.get('/api/cognitive/profile', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const profile = getOrCreateProfile(scoped.targetKey);
    res.json({ profile });
  });

  router.get('/api/cognitive/export', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const profile = exportUserCognitiveProfile(scoped.targetKey);
    res.json({
      exportedAt: new Date().toISOString(),
      profile,
    });
  });

  router.put('/api/cognitive/profile', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitivePersonalProfileSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const profile = updatePersonalProfile(scoped.targetKey, payload.personalProfile);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/api/cognitive/profile', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const profile = deleteUserProfile(scoped.targetKey);
    res.json({ success: true, profile });
  });

  router.post('/api/cognitive/record-event', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveEventSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const profile = recordLearningEvent({
        ...payload,
        userId: scoped.targetKey,
      });
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/cognitive/mirror', cogAiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveMirrorSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const solutionText = payload.studentSolution || payload.studentApproach;
      if (!solutionText) {
        res.status(400).json({ error: 'Ход решения ученика обязателен' });
        return;
      }

      const result = await runCognitiveMirrorAnalysis({
        userId: scoped.targetKey,
        subject: payload.subject,
        problemText: payload.problemText,
        studentSolution: solutionText,
        usedAiHelp: payload.usedAiHelp,
      });
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка анализа когнитивного зеркала');
    }
  });

  router.post('/api/cognitive/error-drill', cogAiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveErrorDrillSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const errorCategory = payload.errorCategory || payload.focusCategory;
      if (!errorCategory) {
        res.status(400).json({ error: 'Категория ошибки обязательна' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const drill = await generateErrorDnaDrill({
        userId: scoped.targetKey,
        subject: payload.subject,
        errorCategory,
      });
      res.json({ drill });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка генерации Error DNA тренажёра');
    }
  });

  router.post('/api/cognitive/decay/review', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveDecayReviewSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const topicOrId = payload.topicOrId || payload.topicId || payload.topic;
      if (!topicOrId) {
        res.status(400).json({ error: 'Идентификатор или название темы обязательны' });
        return;
      }

      const rawScore = payload.qualityScore ?? (payload.quality !== undefined ? payload.quality * 20 : 80);
      const profile = reviewKnowledgeDecayTopic(
        scoped.targetKey,
        topicOrId,
        payload.subject,
        rawScore
      );
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/cognitive/transfer/generate', cogAiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveTransferGenSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const challenge = await generateTransferChallenge({
        userId: scoped.targetKey,
        sourceTopic: payload.sourceTopic || payload.sourceConcept,
        subject: payload.subject,
      });
      res.json({ challenge });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка генерации задачи на перенос знаний');
    }
  });

  router.post('/api/cognitive/transfer/evaluate', cogAiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveTransferEvalSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const problemText = payload.problemText || payload.challengePrompt;
      if (!problemText) {
        res.status(400).json({ error: 'Условие задачи обязательно' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const evaluation = await evaluateTransferAttempt({
        userId: scoped.targetKey,
        sourceConcept: payload.sourceConcept,
        problemText,
        studentSolution: payload.studentSolution,
      });
      res.json(evaluation);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка проверки решения переноса');
    }
  });

  router.post('/api/cognitive/reverse/evaluate', cogAiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(cognitiveReverseEvalSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const result = await evaluateReverseLearningExplanation({
        userId: scoped.targetKey,
        topic: payload.topic,
        studentExplanation: payload.studentExplanation,
      });
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка оценки объяснения');
    }
  });

  return router;
}
