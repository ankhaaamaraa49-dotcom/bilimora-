import { Router, type Request, type RequestHandler, type Response } from 'express';
import { createAiRateLimiters } from '../middleware/security.ts';
import { requireAuthenticatedUser } from '../middleware/auth.ts';
import {
  councilRequestSchema,
  humanVsAiRequestSchema,
  ideaGenomeRequestSchema,
  inventionReviewRequestSchema,
  researchReviewRequestSchema,
  universalProblemRequestSchema,
} from '../validators/innovationSchemas.ts';
import { validateInput } from '../validators/schemas.ts';
import {
  compareHumanVsAi,
  generateIdeaGenome,
  generateUniversalProblem,
  reviewInventionAsConsultant,
  reviewResearchProject,
  runAiCouncil,
} from '../services/innovationService.ts';
import {
  enforceMinorAndSchoolSafetyMiddleware,
  enforceSafetyCoreActiveMiddleware,
  handleAiRouteError,
} from './aiRoutes.ts';

function buildDefaultInnovationGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [
    requireAuthenticatedUser,
    enforceSafetyCoreActiveMiddleware,
    enforceMinorAndSchoolSafetyMiddleware,
    ipLimiter,
    userLimiter,
  ];
}

/**
 * Innovation & Bilimora Research router.
 * Endpoints gracefully degrade to structured deterministic analysis when unauthenticated or AI is unavailable
 * so learners can always explore every mode cleanly. Safety Core kill switch, parental consent gates, and rate limiting enforce strictly.
 */
export function createInnovationRouter(
  aiGuard: RequestHandler[] = buildDefaultInnovationGuard(),
  sharedIpLimiter?: RequestHandler
): Router {
  const router = Router();
  const ipLimiter = sharedIpLimiter || createAiRateLimiters().ipLimiter;
  const lightGuard: RequestHandler[] = [
    enforceSafetyCoreActiveMiddleware,
    enforceMinorAndSchoolSafetyMiddleware,
    ipLimiter,
  ];

  void aiGuard;

  router.post('/api/innovation/council', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(councilRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await runAiCouncil(payload.hypothesis, payload.domain, payload.lang, allowGemini);
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка работы AI Council');
    }
  });

  router.post('/api/innovation/idea-genome', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(ideaGenomeRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await generateIdeaGenome(payload.idea, payload.context, payload.lang, allowGemini);
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка анализа Idea Genome');
    }
  });

  router.post('/api/innovation/universal-problem', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(universalProblemRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await generateUniversalProblem(
        payload.domains,
        payload.difficulty,
        payload.theme,
        payload.lang,
        allowGemini
      );
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка генерации междисциплинарной задачи');
    }
  });

  router.post('/api/innovation/human-vs-ai', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(humanVsAiRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await compareHumanVsAi(
        payload.problem,
        payload.studentSolution,
        payload.studentAssumptions,
        payload.lang,
        allowGemini
      );
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка сравнения Human vs AI');
    }
  });

  router.post('/api/innovation/invention-review', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(inventionReviewRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await reviewInventionAsConsultant(payload, payload.lang, allowGemini);
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка консультации Invention Studio');
    }
  });

  router.post('/api/innovation/research-review', ...lightGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(researchReviewRequestSchema, req.body);
      const allowGemini = Boolean(req.auth?.authenticated);
      const result = await reviewResearchProject(payload, payload.lang, allowGemini);
      res.json(result);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка рецензии Bilimora Research');
    }
  });

  return router;
}
