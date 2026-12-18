import { Router, type Request, type RequestHandler, type Response } from 'express';
import { createAiRateLimiters } from '../middleware/security.ts';
import { requireAdminUser, requireAuthenticatedUser } from '../middleware/auth.ts';
import {
  chatSchema,
  drawImageSchema,
  generateMaterialSchema,
  generateQuizSchema,
  juryAnswerSchema,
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
  getAgentContract,
  getOrchestratorMetrics,
  orchestrateArchiChat,
  orchestrateArchiChatStream,
} from '../services/agentOrchestrator.ts';
import {
  generateArchiDrawing,
  generateArchiSpeech,
} from '../services/mediaAiService.ts';
import { answerJuryQuestion } from '../services/juryDefenseService.ts';

function buildDefaultAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [requireAuthenticatedUser, ipLimiter, userLimiter];
}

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

export function createAiRouter(aiGuard: RequestHandler[] = buildDefaultAiGuard()): Router {
  const router = Router();

  router.post('/api/chat', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/chat/stream', ...aiGuard, async (req: Request, res: Response, next) => {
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

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      const writeSse = (event: string, data: unknown) => {
        if (res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const abortController = new AbortController();
      res.on('close', () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      });

      const resolvedMeta = getAgentContract(payload.agentId, payload.message, payload.mode || 'teacher');
      writeSse('meta', {
        activeAgent: {
          id: resolvedMeta.agent.id,
          name: resolvedMeta.agent.name,
          divisionId: resolvedMeta.agent.divisionId,
          routedBy: resolvedMeta.routedBy,
        },
      });

      try {
        const orchestrated = await orchestrateArchiChatStream(
          {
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
            abortSignal: abortController.signal,
          },
          (chunk) => {
            writeSse('delta', { text: chunk });
          }
        );

        writeSse('done', {
          text: orchestrated.reply,
          reply: orchestrated.reply,
          activeAgent: orchestrated.activeAgent,
          orchestration: orchestrated.orchestration,
          source: orchestrated.source,
          quota,
        });
      } catch (streamErr: any) {
        if (!abortController.signal.aborted) {
          writeSse('error', {
            error: streamErr?.message || 'Ошибка потоковой генерации',
            code: streamErr?.code || 'STREAM_ERROR',
          });
        }
      } finally {
        if (!res.writableEnded) {
          res.end();
        }
      }
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      if (!res.headersSent) {
        handleAiRouteError(res, err, 'Ошибка при обращении к ИИ-учителю Архи');
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  router.post('/api/generate-material', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/regenerate-slide', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/refine-slide', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/solve-problem', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/generate-quiz', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/draw', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/tts', ...aiGuard, async (req: Request, res: Response, next) => {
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

  router.post('/api/jury/answer', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(juryAnswerSchema, req.body);
      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'chat');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const userKey = req.auth?.authenticated
        ? req.auth.email || req.auth.userId
        : req.auth?.userId || undefined;

      const answer = await answerJuryQuestion({
        question: payload.question,
        category: payload.category,
        liveSnapshot: payload.liveSnapshot,
        history: payload.history,
        userKey,
      });

      res.json({ answer, quota });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Ошибка при подготовке ответа для жюри');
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
