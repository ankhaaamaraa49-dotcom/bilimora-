import { Router, type Request, type RequestHandler, type Response } from 'express';
import { createAiRateLimiters, createRateLimiter } from '../middleware/security.ts';
import { ensureVisitorOrUserSession, resolveScopedCognitiveUser } from '../middleware/auth.ts';
import {
  cognitiveDecayReviewSchema,
  cognitiveErrorDrillSchema,
  cognitiveEventSchema,
  cognitiveMirrorSchema,
  cognitivePersonalProfileSchema,
  cognitiveReverseEvalSchema,
  cognitiveTransferEvalSchema,
  cognitiveTransferGenSchema,
  mentalSimulationRunSchema,
  mentalSimulationHypothesisSchema,
  thinkingLoopSchema,
  programCompleteDaySchema,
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
  recordConfidenceCalibration,
  recordLearningEvent,
  reviewKnowledgeDecayTopic,
  runCognitiveMirrorAnalysis,
  updatePersonalProfile,
} from '../cognitiveService.ts';
import {
  MENTAL_SIMULATION_SCENARIOS,
  executeSimulationScenarioRun,
  evaluateMentalSimulationHypothesis,
} from '../services/mentalSimulationService.ts';
import {
  getOrInitProgramState,
  completeProgramMissionDay,
  deleteProgramStatesForUser,
} from '../services/developmentProgramsService.ts';
import {
  MODALITY_CHALLENGES,
  getUserThinkingModalityScores,
  getUserCapabilityMetrics,
  processUnifiedCognitiveLoop,
  recordSimulationModalityImpact,
  deleteThinkingAndCapabilitiesData,
  AMAR_LABORATORY_SPECIFICATION,
} from '../services/universalThinkingEngine.ts';
import { validateAndConsumeQuota } from '../quotaService.ts';
import { handleAiRouteError } from './aiRoutes.ts';

const cogLoopLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 35,
  message: 'Слишком много запросов к когнитивному анализатору. Попробуйте через минуту.',
  keyGenerator: (req) => req.auth?.userId || req.ip || 'anon',
});

function buildDefaultCogAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [ensureVisitorOrUserSession, ipLimiter, userLimiter];
}

export function createCognitiveRouter(
  aiGuard: RequestHandler[] = buildDefaultCogAiGuard()
): Router {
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
    deleteThinkingAndCapabilitiesData(scoped.targetKey);
    deleteProgramStatesForUser(scoped.targetKey);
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

  router.post('/api/cognitive/mirror', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/cognitive/error-drill', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/cognitive/transfer/generate', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/cognitive/transfer/evaluate', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/cognitive/reverse/evaluate', ...aiGuard, async (req: Request, res: Response, next) => {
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

  // --- Universal Thinking Engine Endpoints ---
  router.get('/api/thinking/modalities', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const modalities = getUserThinkingModalityScores(scoped.targetKey);
    res.json({ modalities });
  });

  router.get('/api/thinking/capabilities', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const capabilities = getUserCapabilityMetrics(scoped.targetKey);
    res.json({ capabilities });
  });

  router.get('/api/thinking/challenges', (_req: Request, res: Response) => {
    res.json({ challenges: MODALITY_CHALLENGES });
  });

  router.post('/api/thinking/loop', cogLoopLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(thinkingLoopSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const result = processUnifiedCognitiveLoop({
        userId: scoped.targetKey,
        taskTitle: payload.taskTitle,
        modality: payload.modality,
        studentReasoning: payload.studentReasoning,
        hintsUsed: payload.hintsUsed,
        isSelfSolved: payload.isSelfSolved,
        reflection: payload.reflection,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // --- Mental Simulation Engine Endpoints ---
  router.get('/api/simulation/scenarios', (_req: Request, res: Response) => {
    res.json({ scenarios: MENTAL_SIMULATION_SCENARIOS });
  });

  router.post('/api/simulation/run', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(mentalSimulationRunSchema, req.body);
      const result = executeSimulationScenarioRun(
        payload.scenarioId,
        payload.inputs,
        payload.noisySensors
      );
      res.json({ result });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/simulation/evaluate', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(mentalSimulationHypothesisSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const quota = validateAndConsumeQuota(req.auth?.rawToken, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const evaluation = await evaluateMentalSimulationHypothesis({
        scenarioId: payload.scenarioId,
        studentHypothesis: payload.studentHypothesis,
        derivedFormulaCandidate: payload.derivedFormulaCandidate,
        reasoningTrace: payload.reasoningTrace,
        confidencePercent: payload.confidencePercent,
        observations: payload.observations,
      });

      // Persist modality & capability score updates to atomic store
      recordSimulationModalityImpact(
        scoped.targetKey,
        evaluation.modalityImpact.modality,
        evaluation.modalityImpact.delta,
        evaluation.patternRecognitionPassed,
        evaluation.scenarioId
      );

      if (typeof payload.confidencePercent === 'number') {
        recordConfidenceCalibration(
          scoped.targetKey,
          payload.confidencePercent,
          evaluation.hypothesisSoundnessScore
        );
      }

      res.json({ evaluation });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка оценки гипотезы моделирования');
    }
  });

  // --- Development Programs: 30 DAYS & 90 DAYS ---
  router.get('/api/programs/:track', (req: Request, res: Response) => {
    const rawTrack = req.params.track === '90_days' ? '90_days' : '30_days';
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const program = getOrInitProgramState(scoped.targetKey, rawTrack);
    res.json({ program, programState: program });
  });

  router.post('/api/programs/:track/complete-day', (req: Request, res: Response, next) => {
    try {
      const rawTrack = req.params.track === '90_days' ? '90_days' : '30_days';
      const payload = validateInput(programCompleteDaySchema, req.body);
      const maxDays = rawTrack === '90_days' ? 90 : 30;
      if (payload.day > maxDays) {
        res.status(400).json({
          error: `День ${payload.day} выходит за пределы трека ${rawTrack} (1..${maxDays}).`,
          code: 'VALIDATION_ERROR',
        });
        return;
      }
      const scoped = resolveScopedCognitiveUser(req, res);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const preState = getOrInitProgramState(scoped.targetKey, rawTrack);
      const missionMeta = preState.missions.find((m) => m.day === payload.day);

      if (missionMeta && payload.reflection) {
        processUnifiedCognitiveLoop({
          userId: scoped.targetKey,
          taskTitle: `Программа ${rawTrack} · День ${payload.day}: ${missionMeta.title}`,
          modality: missionMeta.focusModality,
          studentReasoning: payload.reflection,
          hintsUsed: 0,
          isSelfSolved: true,
        });
      }

      const result = completeProgramMissionDay(
        scoped.targetKey,
        rawTrack,
        payload.day,
        payload.score,
        payload.reflection,
        payload.timeSpentMinutes
      );
      const profile = getOrCreateProfile(scoped.targetKey);

      res.json({
        success: true,
        state: result.state,
        programState: result.state,
        newlyReachedCheckpoint: result.newlyReachedCheckpoint,
        profile,
      });
    } catch (err) {
      next(err);
    }
  });

  // --- AMAR LABORATORY Specification (Module 9) ---
  router.get('/api/amar-laboratory/spec', (_req: Request, res: Response) => {
    res.json({
      ...AMAR_LABORATORY_SPECIFICATION,
      spec: AMAR_LABORATORY_SPECIFICATION,
    });
  });

  return router;
}
