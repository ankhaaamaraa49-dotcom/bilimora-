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
  reasoningVerifySchema,
  independenceSessionSchema,
  independenceActionCheckSchema,
  independenceModeSetSchema,
  transferGenerateParametricSchema,
  transferSubmitAttemptSchema,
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
import { verifyStepByStepReasoning } from '../../src/math/reasoningVerifier.ts';
import {
  buildIndependenceSummary,
  checkHintPolicyForMode,
  deleteUserIndependenceMetrics,
  getIndependenceModeSpec,
  getUserActiveIndependenceMode,
  getUserIndependenceMetrics,
  recordIndependenceSession,
  setUserActiveIndependenceMode,
} from '../services/independenceEngine.ts';
import {
  deleteUserTransferData,
  generateAndStoreTransferTask,
  getUserTransferAnalytics,
  submitTransferTaskAttempt,
} from '../services/transferAnalyticsService.ts';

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
    deleteUserIndependenceMetrics(scoped.targetKey);
    deleteUserTransferData(scoped.targetKey);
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

  // --- Priority Zero: Step-by-Step Reasoning Verification Engine ---
  router.post('/api/cognitive/verify-reasoning', cogLoopLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(reasoningVerifySchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const report = verifyStepByStepReasoning({
        problemStatement: payload.problemStatement,
        givenContext: payload.givenContext,
        solutionText: payload.solutionText,
        statedConfidencePct: payload.statedConfidencePct ?? undefined,
      });

      let profile: ReturnType<typeof getOrCreateProfile> | undefined;
      if (
        payload.recordCalibration &&
        typeof payload.statedConfidencePct === 'number' &&
        Number.isFinite(payload.statedConfidencePct)
      ) {
        const calResult = recordConfidenceCalibration(
          scoped.targetKey,
          payload.statedConfidencePct,
          report.confidenceCalibration.verifiedCoveragePct
        );
        profile = calResult.profile;
      }

      res.json({
        report,
        ...(profile ? { profile } : {}),
      });
    } catch (err) {
      next(err);
    }
  });

  // --- Priority Zero: Human Independence Engine (MODES A-D + 8 Signals) ---
  router.get('/api/cognitive/independence', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const metrics = getUserIndependenceMetrics(scoped.targetKey);
    const summary = buildIndependenceSummary(metrics);
    res.json({ metrics, summary });
  });

  router.post('/api/cognitive/independence/session', cogLoopLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(independenceSessionSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const { metrics, summary } = recordIndependenceSession(scoped.targetKey, {
        topic: payload.topic,
        mode: payload.mode,
        startedIndependently: payload.startedIndependently,
        hintsCount: payload.hintsCount,
        hintTypesUsed: payload.hintTypesUsed,
        continuedWithoutFurtherHelp: payload.continuedWithoutFurtherHelp,
        selfDetectedErrors: payload.selfDetectedErrors,
        selfCorrected: payload.selfCorrected,
        explanationQualityScore: payload.explanationQualityScore ?? null,
        solvedUnfamiliarTask: payload.solvedUnfamiliarTask,
        transferredAcrossDomain: payload.transferredAcrossDomain,
        solvedSuccessfully: payload.solvedSuccessfully,
      });
      res.json({ metrics, summary });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/cognitive/independence/mode', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const mode = getUserActiveIndependenceMode(scoped.targetKey);
    res.json({ mode });
  });

  router.put('/api/cognitive/independence/mode', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(independenceModeSetSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const mode = setUserActiveIndependenceMode(scoped.targetKey, payload.mode);
      res.json({ mode });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/cognitive/independence/check-action', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(independenceActionCheckSchema, req.body);
      const policy = checkHintPolicyForMode(payload.mode, payload.requestedAction);
      const spec = getIndependenceModeSpec(payload.mode);
      res.json({
        ...policy,
        mode: payload.mode,
        code: spec.code,
        aiAllowedHints: spec.aiAllowedHints,
        aiAllowedFullSolution: spec.aiAllowedFullSolution,
      });
    } catch (err) {
      next(err);
    }
  });

  // --- Priority One: Parametric Transfer Intelligence & Analytics ---
  router.get('/api/cognitive/transfer-lab/analytics', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const result = getUserTransferAnalytics(scoped.targetKey);
    res.json(result);
  });

  router.post('/api/cognitive/transfer-lab/generate', cogLoopLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(transferGenerateParametricSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const generated = generateAndStoreTransferTask(scoped.targetKey, {
        principleId: payload.principleId,
        variantKind: payload.variantKind,
        difficulty: payload.difficulty,
        seed: payload.seed,
      });
      res.json(generated);
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/cognitive/transfer-lab/submit', cogLoopLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(transferSubmitAttemptSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }

      const submitted = submitTransferTaskAttempt(scoped.targetKey, {
        taskId: payload.taskId,
        answerText: payload.answerText,
        explanationText: payload.explanationText,
        usedHint: payload.usedHint,
        independenceMode: payload.independenceMode,
      });

      const profile = recordLearningEvent({
        userId: scoped.targetKey,
        eventType: submitted.record.isTrueTransfer ? 'transfer_attempt' : 'self_attempt',
        subject: submitted.record.domain,
        topic: `${submitted.record.principleId} (${submitted.record.variantKind})`,
        hintsUsed: submitted.record.usedHint ? 1 : 0,
        hasStudentAttempt: true,
        transferSolved: submitted.record.isTrueTransfer && submitted.evaluation.correct,
        rubricScore: submitted.evaluation.correct ? 92 : 38,
      });

      const independenceMetrics = getUserIndependenceMetrics(scoped.targetKey);
      const independenceSummary = buildIndependenceSummary(independenceMetrics);

      res.json({
        ...submitted,
        profile,
        independenceSummary,
      });
    } catch (err: any) {
      if (err?.message === 'TRANSFER_TASK_NOT_FOUND') {
        res.status(404).json({
          error: 'Задача переноса не найдена или устарела — сгенерируйте новую задачу.',
          code: 'TRANSFER_TASK_NOT_FOUND',
        });
        return;
      }
      next(err);
    }
  });

  return router;
}
