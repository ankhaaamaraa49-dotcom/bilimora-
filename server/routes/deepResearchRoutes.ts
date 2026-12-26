import { Router, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { requireAuthenticatedUser } from '../middleware/auth.ts';
import { validateInput } from '../validators/schemas.ts';
import {
  ALLOWED_DURATIONS_MIN,
  deleteDeepResearchSession,
  getDeepResearchSessionForUser,
  listDeepResearchSessionsForUser,
  pauseDeepResearchSession,
  resumeDeepResearchSession,
  startDeepResearchSession,
  stopDeepResearchSession,
  synthesizeDeepResearchReport,
} from '../services/deepResearchMarathon.ts';
import { handleAiRouteError } from './aiRoutes.ts';

const startMarathonSchema = z.object({
  prompt: z.string().trim().min(6, 'Опишите гипотезу или формулу подробнее.').max(8000),
  targetDurationMinutes: z
    .number()
    .int()
    .min(15)
    .max(720)
    .refine((v) => ALLOWED_DURATIONS_MIN.includes(v as any), {
      message: 'Допустимая длительность: 15, 30, 60, 120, 240, 360 или 720 минут.',
    }),
  lang: z.enum(['ru', 'mn', 'en']).optional().default('ru'),
});

const idParamSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]{3,80}$/, 'Некорректный идентификатор сессии.');

export function createDeepResearchRouter(aiGuard: RequestHandler[]): Router {
  const router = Router();

  const resolveOwnerId = (req: Request): string => req.auth?.userId || '';

  router.get('/api/deep-research', requireAuthenticatedUser, (req: Request, res: Response) => {
    const ownerId = resolveOwnerId(req);
    res.json({ sessions: listDeepResearchSessionsForUser(ownerId) });
  });

  router.get('/api/deep-research/:id', requireAuthenticatedUser, (req: Request, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
      return;
    }
    const session = getDeepResearchSessionForUser(resolveOwnerId(req), parsedId.data);
    if (!session) {
      res.status(404).json({ error: 'Сессия исследования не найдена.' });
      return;
    }
    res.json({ session });
  });

  router.post('/api/deep-research/start', ...aiGuard, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(startMarathonSchema, req.body);
      const result = startDeepResearchSession({
        ownerId: resolveOwnerId(req),
        prompt: payload.prompt,
        targetDurationMinutes: payload.targetDurationMinutes,
        lang: payload.lang,
      });
      if (!result.ok) {
        res.status(result.status || 400).json({ error: result.error });
        return;
      }
      res.status(201).json({ session: result.session });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      handleAiRouteError(res, err, 'Не удалось запустить многочасовое исследование');
    }
  });

  router.post('/api/deep-research/:id/pause', requireAuthenticatedUser, (req: Request, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
      return;
    }
    const session = pauseDeepResearchSession(resolveOwnerId(req), parsedId.data);
    if (!session) {
      res.status(404).json({ error: 'Сессия не найдена.' });
      return;
    }
    res.json({ session });
  });

  router.post('/api/deep-research/:id/resume', ...aiGuard, (req: Request, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
      return;
    }
    const result = resumeDeepResearchSession(resolveOwnerId(req), parsedId.data);
    if (!result.ok) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.json({ session: result.session });
  });

  router.post('/api/deep-research/:id/stop', requireAuthenticatedUser, (req: Request, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
      return;
    }
    const session = stopDeepResearchSession(resolveOwnerId(req), parsedId.data);
    if (!session) {
      res.status(404).json({ error: 'Сессия не найдена.' });
      return;
    }
    res.json({ session });
  });

  router.post(
    '/api/deep-research/:id/synthesize',
    ...aiGuard,
    async (req: Request, res: Response) => {
      try {
        const parsedId = idParamSchema.safeParse(req.params.id);
        if (!parsedId.success) {
          res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
          return;
        }
        const result = await synthesizeDeepResearchReport(resolveOwnerId(req), parsedId.data);
        if (!result.ok) {
          res.status(result.status || 400).json({ error: result.error });
          return;
        }
        res.json({ session: result.session });
      } catch (err: any) {
        handleAiRouteError(res, err, 'Ошибка синтеза итогового отчёта');
      }
    }
  );

  router.delete('/api/deep-research/:id', requireAuthenticatedUser, (req: Request, res: Response) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Некорректный идентификатор сессии.' });
      return;
    }
    const deleted = deleteDeepResearchSession(resolveOwnerId(req), parsedId.data);
    if (!deleted) {
      res.status(404).json({ error: 'Сессия не найдена.' });
      return;
    }
    res.json({ ok: true });
  });

  return router;
}
