import { Router, type Request, type Response } from 'express';
import { createRateLimiter } from '../middleware/security.ts';
import { requireAdminUser } from '../middleware/auth.ts';
import {
  chatSchema,
  drawImageSchema,
  generateMaterialSchema,
  generateQuizSchema,
  refineSlideSchema,
  regenerateSlideSchema,
  solveProblemSchema,
  ttsSchema,
  validateInput,
} from '../validators/schemas.ts';
import {
  handleGenerateMaterial,
  handleGenerateQuiz,
  handleSolveProblem,
} from '../geminiService.ts';
import { refineSingleSlide, regenerateSingleSlide } from '../presentationService.ts';
import { getSessionQuotaInfo, validateAndConsumeQuota } from '../quotaService.ts';
import {
  GeminiQuotaExceededError,
  GeminiUnavailableError,
  sanitizeLogMessage,
} from '../geminiResilience.ts';
import {
  getAgentCatalogSummary,
  getOrchestratorMetrics,
  orchestrateArchiChat,
} from '../services/agentOrchestrator.ts';
import {
  generateArchiDrawing,
  generateArchiSpeech,
} from '../services/mediaAiService.ts';

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 45,
  message: 'Слишком много запросов к ИИ за минуту. Пожалуйста, сделайте короткую паузу.',
  keyGenerator: (req) => req.auth?.userId || req.ip || 'anon',
});

export function handleAiRouteError(res: Response, err: unknown, fallbackMessage: string): void {
  if (err instanceof GeminiQuotaExceededError) {
    res.status(429).json({
      error: err.message,
      code: err.code,
      retryAfter: err.retryAfterSeconds,
    });
    return;
  }
  if (err instanceof GeminiUnavailableError) {
    res.status(503).json({
      error: err.message,
      code: err.code,
    });
    return;
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  console.error('[AI Route Error]', sanitizeLogMessage(msg));
  res.status(500).json({ error: fallbackMessage, code: 'AI_ERROR' });
}

export function createAiRouter(): Router {
  const router = Router();

  router.post('/api/chat', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(chatSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const userKey = req.auth?.authenticated
        ? req.auth.email || req.auth.userId
        : req.auth?.userId || undefined;

      const orchestrated = await orchestrateArchiChat({
        message: payload.message,
        mode: payload.mode,
        subject: payload.subject,
        history: payload.history,
        aiVersion: payload.aiVersion,
        answerStyle: payload.answerStyle,
        deepReasoning: payload.deepReasoning,
        lang: payload.lang,
        webSearch: payload.webSearch,
        studentAttempt: payload.studentAttempt,
        agentId: payload.agentId,
        userKey,
      });

      res.json({
        text: orchestrated.reply,
        reply: orchestrated.reply,
        activeAgent: orchestrated.activeAgent,
        orchestration: orchestrated.orchestration,
        quota,
      });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при обращении к ИИ-учителю Архи');
    }
  });

  router.post('/api/generate-material', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(generateMaterialSchema, req.body);
      const token = req.auth?.rawToken;
      const format = payload.format || 'presentation';
      const slidesCount =
        payload.slidesCount ||
        (typeof (payload.details as any)?.slidesCount === 'number'
          ? (payload.details as any).slidesCount
          : 10);

      const quota = validateAndConsumeQuota(
        token,
        format === 'presentation' ? 'presentation' : 'material',
        slidesCount
      );
      if (!quota.allowed) {
        res.status(quota.statusCode || 403).json({ error: quota.reason, quota });
        return;
      }

      const material = await handleGenerateMaterial(
        payload.topic,
        format,
        payload.details,
        payload.aiVersion || payload.model,
        payload.imageStrategy
      );
      res.json({ material, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при генерации учебного материала');
    }
  });

  router.post('/api/regenerate-slide', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(regenerateSlideSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'regenerate-slide');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const slideNum = payload.slideNumber ?? (payload.slideIndex !== undefined ? payload.slideIndex + 1 : 1);
      const slide = await regenerateSingleSlide(
        payload.topic,
        slideNum,
        payload.totalSlides,
        payload.stylePreset,
        payload.templateId,
        payload.aiVersion
      );
      res.json({ slide, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при перегенерации слайда');
    }
  });

  router.post('/api/refine-slide', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(refineSlideSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'regenerate-slide');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const instruction =
        payload.instruction ||
        payload.customInstruction ||
        (payload.action ? `Улучши слайд в стиле: ${payload.action}` : 'Сделай слайд яснее и выразительнее');

      const slide = await refineSingleSlide(
        payload.topic,
        payload.slide,
        instruction,
        payload.totalSlides,
        payload.stylePreset
      );
      res.json({ slide, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при улучшении слайда');
    }
  });

  router.post('/api/solve-problem', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(solveProblemSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'solve');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const solution = await handleSolveProblem(
        payload.problemText || 'Реши задачу с прикреплённого изображения',
        payload.subject,
        {
          imageDataUrl: payload.imageDataUrl,
          solveMode: payload.solveMode,
          studentDraft: payload.studentDraft,
          lang: payload.lang,
        }
      );
      res.json({ solution, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при разборе задачи');
    }
  });

  router.post('/api/generate-quiz', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(generateQuizSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'quiz');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const quiz = await handleGenerateQuiz(payload.subject, payload.count);
      res.json({ ...quiz, quota: getSessionQuotaInfo(token) });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при генерации викторины');
    }
  });

  router.post('/api/draw', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(drawImageSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'draw');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const drawing = await generateArchiDrawing({
        prompt: payload.prompt,
        aspectRatio: payload.aspectRatio,
        style: payload.style,
        lang: payload.lang,
      });

      res.json({ ...drawing, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при создании рисунка');
    }
  });

  router.post('/api/tts', aiLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(ttsSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'tts');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const speech = await generateArchiSpeech({
        text: payload.text,
        lang: payload.lang,
        voiceName: payload.voiceName,
      });

      res.json(speech);
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при озвучивании ответа');
    }
  });

  router.get('/api/agents/catalog', (_req: Request, res: Response) => {
    res.json(getAgentCatalogSummary());
  });

  router.get('/api/agents/metrics', requireAdminUser, (_req: Request, res: Response) => {
    res.json(getOrchestratorMetrics());
  });

  return router;
}
