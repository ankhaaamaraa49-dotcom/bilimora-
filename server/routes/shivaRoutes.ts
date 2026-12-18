import { Router, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { createAiRateLimiters, createRateLimiter } from '../middleware/security.ts';
import { requireAuthenticatedUser, resolveScopedCognitiveUser } from '../middleware/auth.ts';
import { validateInput } from '../validators/schemas.ts';
import {
  converseWithShivaAgent,
  createShivaBackup,
  generateShivaExperimentAnalysis,
  generateShivaProactiveThought,
  getShivaAuditSnapshot,
  getShivaWorkspaceState,
  listShivaBackups,
  recordShivaSimulationEvent,
  resetShivaWorkspaceMemory,
  restoreShivaBackup,
  syncShivaFullState,
  updateShivaSettingsAndWorld,
} from '../services/shivaEngine.ts';
import { getAiTelemetry } from '../services/aiClient.ts';

const shivaLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Слишком много запросов к среде SHIVA. Сделайте короткую паузу.',
  keyGenerator: (req) => req.auth?.userId || req.ip || 'anon',
});

const agentIdSchema = z.enum(['archi']).default('archi');

const shivaEventSchema = z.object({
  agentId: agentIdSchema,
  category: z.enum([
    'location',
    'animal',
    'event',
    'observation',
    'conversation',
    'hypothesis',
    'research',
    'crafting',
    'survival',
    'combat',
  ]),
  memorySystem: z.enum(['episodic', 'semantic', 'procedural', 'spatial', 'social']).optional(),
  title: z.string().trim().min(1).max(220),
  details: z.string().trim().min(1).max(2000),
  zone: z.string().trim().min(1).max(160),
  tags: z.array(z.string().trim().max(40)).max(6).optional(),
  resolved: z.boolean().optional(),
  importance: z.number().min(0).max(100).optional(),
  outcome: z.enum(['success', 'failure', 'neutral']).optional(),
  coords: z.object({ x: z.number().finite(), z: z.number().finite() }).optional(),
  gauges: z
    .object({
      energy: z.number().min(0).max(100).optional(),
      curiosity: z.number().min(0).max(100).optional(),
      fatigue: z.number().min(0).max(100).optional(),
      exploration: z.number().min(0).max(100).optional(),
      safety: z.number().min(0).max(100).optional(),
    })
    .optional(),
  activityState: z
    .enum([
      'exploring',
      'observing',
      'resting',
      'retreating',
      'receiving_query',
      'seeking_stump',
      'seated_thinking',
      'conversing',
      'foraging',
      'drinking',
      'eating',
      'bathing',
      'sleeping',
      'gathering',
      'hunting',
      'crafting',
      'building',
      'treating',
      'fighting',
      'experimenting',
    ])
    .optional(),
  activityLabel: z.string().trim().max(240).optional(),
  position: z
    .object({
      x: z.number().finite(),
      y: z.number().finite(),
      z: z.number().finite(),
    })
    .optional(),
  stepsDelta: z.number().min(0).max(500).optional(),
});

const shivaSettingsSchema = z.object({
  settings: z
    .object({
      proactiveIntervalSec: z.number().int().min(15).max(300).optional(),
      quietHoursEnabled: z.boolean().optional(),
      notificationsMuted: z.boolean().optional(),
      autoSpeakResponses: z.boolean().optional(),
    })
    .optional(),
  environment: z
    .object({
      timeOfDay: z.number().min(0).max(24).optional(),
      autoCycleTime: z.boolean().optional(),
      weather: z.enum(['clear', 'mist', 'rain', 'snow']).optional(),
      season: z.enum(['spring', 'summer', 'autumn', 'winter']).optional(),
      dayCount: z.number().int().min(1).optional(),
    })
    .optional(),
});

const shivaSyncSchema = z.object({
  agents: z.record(z.string(), z.any()).optional(),
  environment: z.record(z.string(), z.any()).optional(),
  needs: z.record(z.string(), z.number().finite()).optional(),
  infection: z.record(z.string(), z.any()).optional(),
  inventory: z.array(z.record(z.string(), z.any())).max(120).optional(),
  equipment: z.record(z.string(), z.any()).optional(),
  worldNodes: z.array(z.record(z.string(), z.any())).max(100).optional(),
  structures: z.array(z.record(z.string(), z.any())).max(40).optional(),
  experiments: z.array(z.record(z.string(), z.any())).max(60).optional(),
  cognitive: z.record(z.string(), z.any()).optional(),
  animals: z.array(z.record(z.string(), z.any())).max(40).optional(),
  memories: z.array(z.record(z.string(), z.any())).max(200).optional(),
  proactiveFeed: z.array(z.record(z.string(), z.any())).max(60).optional(),
  discoveredZones: z.array(z.string()).max(40).optional(),
  techStage: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  userTaskDirective: z.string().max(400).nullable().optional(),
});

const shivaProactiveSchema = z.object({
  agentId: agentIdSchema,
  force: z.boolean().optional().default(true),
});

const shivaConverseSchema = z.object({
  agentId: agentIdSchema,
  message: z.string().trim().min(1, 'Введите сообщение агенту').max(8000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        parts: z.string().max(8000),
      })
    )
    .max(20)
    .optional(),
});

const shivaExperimentAiSchema = z.object({
  experiment: z.object({
    id: z.string(),
    title: z.string().max(200),
    hypothesis: z.string().max(1000),
    ingredients: z.array(z.string()).max(10),
    predictedOutcome: z.string().max(500),
    actualOutcome: z.string().max(500),
    success: z.boolean(),
    insightGained: z.string().max(500),
    techUnlocked: z.string().optional(),
    timestamp: z.string(),
  }),
});

const shivaBackupCreateSchema = z.object({
  label: z.string().trim().max(100).optional(),
});

const shivaBackupRestoreSchema = z.object({
  backupId: z.string().trim().min(1).max(80),
});

function resolveScopedShivaUser(req: Request, res: Response): string {
  const scoped = resolveScopedCognitiveUser(req, res);
  if (!scoped.allowed) {
    throw new Error(scoped.error);
  }
  return scoped.targetKey;
}

function buildDefaultShivaAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [requireAuthenticatedUser, ipLimiter, userLimiter];
}

export function createShivaRouter(
  aiGuard: RequestHandler[] = buildDefaultShivaAiGuard()
): Router {
  const router = Router();

  router.get('/api/shiva/state', shivaLimiter, (req: Request, res: Response) => {
    const userKey = resolveScopedShivaUser(req, res);
    const state = getShivaWorkspaceState(userKey);
    res.json({
      state,
      backups: listShivaBackups(userKey),
      audit: getShivaAuditSnapshot(),
      aiTelemetry: getAiTelemetry(),
    });
  });

  router.post('/api/shiva/sync', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaSyncSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const state = syncShivaFullState(userKey, payload as any);
      res.json({ state });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/event', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaEventSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const state = recordShivaSimulationEvent(userKey, payload);
      res.json({ state });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/settings', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaSettingsSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const state = updateShivaSettingsAndWorld(userKey, payload);
      res.json({ state });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/proactive', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaProactiveSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const result = await generateShivaProactiveThought(userKey, payload.agentId, payload.force);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/experiment', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaExperimentAiSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const result = await generateShivaExperimentAnalysis({
        userKey,
        experiment: payload.experiment,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/converse', ...aiGuard, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaConverseSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const result = await converseWithShivaAgent({
        userKey,
        agentId: payload.agentId,
        message: payload.message,
        history: payload.history,
      });
      res.json({
        ...result,
        aiTelemetry: getAiTelemetry(),
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/shiva/backups', shivaLimiter, (req: Request, res: Response) => {
    const userKey = resolveScopedShivaUser(req, res);
    res.json({ backups: listShivaBackups(userKey) });
  });

  router.post('/api/shiva/backups', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaBackupCreateSchema, req.body || {});
      const userKey = resolveScopedShivaUser(req, res);
      const entry = createShivaBackup(userKey, payload.label);
      res.json({ backup: entry, backups: listShivaBackups(userKey) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/backups/restore', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaBackupRestoreSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const restored = restoreShivaBackup(userKey, payload.backupId);
      if (!restored) {
        res.status(404).json({ error: 'Снимок не найден' });
        return;
      }
      res.json({ state: restored });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/api/shiva/memory', shivaLimiter, (req: Request, res: Response) => {
    const userKey = resolveScopedShivaUser(req, res);
    const state = resetShivaWorkspaceMemory(userKey);
    res.json({ state });
  });

  return router;
}
