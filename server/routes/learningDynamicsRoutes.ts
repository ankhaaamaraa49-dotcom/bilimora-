import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { requireAdminUser, resolveScopedCognitiveUser } from '../middleware/auth.ts';
import { validateInput } from '../validators/schemas.ts';
import {
  COMPETENCY_DIMENSIONS,
  computeCompetencyCorrelationMatrix,
  evaluateCohortByLearnerHoldout,
  fitAndEvaluateLearningDynamics,
  getLearningDynamicsState,
  recordLearningMeasurement,
  type CompetencyDimension,
} from '../services/learningDynamicsService.ts';

const dimensionSchema = z.enum(['knowledge', 'reasoning', 'transfer', 'independence', 'memory']);
const phaseSchema = z.enum(['pre_test', 'learning_step', 'post_test', 'transfer_test', 'delayed_test']);

const measureSchema = z.object({
  userId: z.string().max(120).optional(),
  timestampDays: z.number().finite().min(0).max(3650),
  phase: phaseSchema,
  dimension: dimensionSchema,
  score: z.number().finite().min(0).max(1),
  factors: z
    .object({
      A: z.number().finite().min(0).max(1),
      F: z.number().finite().min(0).max(1),
      R: z.number().finite().min(0).max(1),
      C: z.number().finite().min(0).max(1),
    })
    .optional(),
  pIndependent: z.number().finite().min(0).max(1).optional(),
  pAssisted: z.number().finite().min(0).max(1).optional(),
  difficulty: z.number().finite().min(0).max(1).optional(),
  note: z.string().max(300).optional(),
});

const fitCheckSchema = z.object({
  userId: z.string().max(120).optional(),
  dimension: dimensionSchema,
});

export function createLearningDynamicsRouter(): Router {
  const router = Router();

  router.get('/api/learning-dynamics/state', (req: Request, res: Response) => {
    const requested = typeof req.query.userId === 'string' ? req.query.userId : undefined;
    const scoped = resolveScopedCognitiveUser(req, res, requested);
    if (!scoped.allowed) {
      res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
      return;
    }
    const state = getLearningDynamicsState(scoped.targetKey);
    res.json({ state });
  });

  router.post('/api/learning-dynamics/measure', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(measureSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const state = recordLearningMeasurement(scoped.targetKey, {
        timestampDays: payload.timestampDays,
        phase: payload.phase,
        dimension: payload.dimension,
        score: payload.score,
        factors: payload.factors,
        pIndependent: payload.pIndependent,
        pAssisted: payload.pAssisted,
        difficulty: payload.difficulty,
        note: payload.note,
      });
      res.json({ state });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/learning-dynamics/fit-check', (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(fitCheckSchema, req.body);
      const scoped = resolveScopedCognitiveUser(req, res, payload.userId);
      if (!scoped.allowed) {
        res.status(scoped.status).json({ error: scoped.error, code: 'FORBIDDEN' });
        return;
      }
      const dim: CompetencyDimension = COMPETENCY_DIMENSIONS.includes(payload.dimension)
        ? payload.dimension
        : 'reasoning';
      const evaluation = fitAndEvaluateLearningDynamics(scoped.targetKey, dim);
      res.json({ evaluation });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/learning-dynamics/cohort-validation', requireAdminUser, (req: Request, res: Response) => {
    const rawDim = typeof req.query.dimension === 'string' ? req.query.dimension : 'reasoning';
    const dim: CompetencyDimension = COMPETENCY_DIMENSIONS.includes(rawDim as CompetencyDimension)
      ? (rawDim as CompetencyDimension)
      : 'reasoning';
    const learnerHoldoutEvaluation = evaluateCohortByLearnerHoldout(dim);
    const competencyCorrelationMatrix = computeCompetencyCorrelationMatrix();
    res.json({
      scientificStatus: 'hypothesis_research_prototype',
      learnerHoldoutEvaluation,
      competencyCorrelationMatrix,
    });
  });

  return router;
}
