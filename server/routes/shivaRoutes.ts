import { Router, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { createAiRateLimiters, createRateLimiter, HttpError } from '../middleware/security.ts';
import { ensureVisitorOrUserSession, resolveScopedCognitiveUser } from '../middleware/auth.ts';
import { validateInput } from '../validators/schemas.ts';
import {
  converseWithShivaAgent,
  createShivaBackup,
  executeShivaCommand,
  generateShivaExperimentAnalysis,
  generateShivaProactiveThought,
  getShivaAuditSnapshot,
  getShivaWorkspaceState,
  listShivaBackups,
  recordShivaSimulationEvent,
  resetShivaWorkspaceMemory,
  restoreShivaBackup,
  syncClientShivaTelemetry,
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

const activityStateEnum = z.enum([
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
]);

const memoryCategoryEnum = z.enum([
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
]);

const memorySystemEnum = z.enum(['episodic', 'semantic', 'procedural', 'spatial', 'social']);

const gaugesSchema = z.object({
  energy: z.number().min(0).max(100).optional(),
  curiosity: z.number().min(0).max(100).optional(),
  fatigue: z.number().min(0).max(100).optional(),
  exploration: z.number().min(0).max(100).optional(),
  safety: z.number().min(0).max(100).optional(),
});

const positionSchema = z.object({
  x: z.number().finite().min(-50).max(50),
  y: z.number().finite().min(-10).max(30),
  z: z.number().finite().min(-50).max(50),
});

const shivaEventSchema = z.object({
  agentId: agentIdSchema,
  category: memoryCategoryEnum,
  memorySystem: memorySystemEnum.optional(),
  title: z.string().trim().min(1).max(220),
  details: z.string().trim().min(1).max(2000),
  zone: z.string().trim().min(1).max(160),
  tags: z.array(z.string().trim().max(40)).max(6).optional(),
  resolved: z.boolean().optional(),
  importance: z.number().min(0).max(100).optional(),
  outcome: z.enum(['success', 'failure', 'neutral']).optional(),
  coords: z.object({ x: z.number().finite(), z: z.number().finite() }).optional(),
  gauges: gaugesSchema.optional(),
  activityState: activityStateEnum.optional(),
  activityLabel: z.string().trim().max(240).optional(),
  position: positionSchema.optional(),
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

const syncMemoryEntrySchema = z.object({
  id: z.string().max(100),
  agentId: z.literal('archi'),
  category: memoryCategoryEnum,
  memorySystem: memorySystemEnum.optional(),
  title: z.string().max(220),
  details: z.string().max(2000),
  zone: z.string().max(160),
  timestamp: z.string().max(64),
  resolved: z.boolean().optional(),
  tags: z.array(z.string().max(40)).max(8),
  importance: z.number().min(0).max(100).optional(),
  coords: z.object({ x: z.number().finite(), z: z.number().finite() }).optional(),
  outcome: z.enum(['success', 'failure', 'neutral']).optional(),
});

const syncProactiveMsgSchema = z.object({
  id: z.string().max(100),
  agentId: z.literal('archi'),
  engineSource: z.enum(['curiosity', 'observation', 'reflection', 'survival', 'breakthrough']),
  topic: z.enum(['philosophy', 'physics', 'mathematics', 'ecology', 'hypothesis', 'survival', 'engineering']),
  text: z.string().max(2000),
  groundedMemoryId: z.string().max(100).optional(),
  importance: z.number().min(0).max(100).optional(),
  timestamp: z.string().max(64),
  acknowledged: z.boolean(),
});

const syncAnimalSchema = z.object({
  id: z.string().max(80),
  species: z.enum(['deer', 'hare', 'bird', 'wolf', 'bear']),
  name: z.string().max(120),
  temperament: z.enum(['friendly', 'potentially_dangerous']),
  x: z.number().finite().min(-50).max(50),
  z: z.number().finite().min(-50).max(50),
  headingRad: z.number().finite(),
  behavior: z.enum(['foraging', 'roaming', 'resting', 'alert', 'fleeing', 'hunting']),
  speed: z.number().min(0).max(10),
  hp: z.number().min(0).max(500),
  maxHp: z.number().min(1).max(500),
  alive: z.boolean(),
  respawnAtMs: z.number().finite().optional(),
});

const shivaSyncSchema = z.object({
  agents: z
    .object({
      archi: z
        .object({
          position: positionSchema.optional(),
          headingRad: z.number().finite().optional(),
          activityState: activityStateEnum.optional(),
          activityLabel: z.string().max(240).optional(),
          currentZone: z.string().max(160).optional(),
          gauges: gaugesSchema.optional(),
          stepsWalked: z.number().min(0).max(10_000_000).optional(),
        })
        .optional(),
    })
    .optional(),
  environment: shivaSettingsSchema.shape.environment,
  needs: z
    .object({
      hunger: z.number().finite().min(0).max(100).optional(),
      thirst: z.number().finite().min(0).max(100).optional(),
      energy: z.number().finite().min(0).max(100).optional(),
      sleep: z.number().finite().min(0).max(100).optional(),
      hygiene: z.number().finite().min(0).max(100).optional(),
      health: z.number().finite().min(0).max(100).optional(),
      temperature: z.number().finite().min(0).max(100).optional(),
      safety: z.number().finite().min(0).max(100).optional(),
      curiosity: z.number().finite().min(0).max(100).optional(),
      socialNeed: z.number().finite().min(0).max(100).optional(),
    })
    .optional(),
  cognitive: z
    .object({
      phase: z
        .enum(['perception', 'analysis', 'memory_retrieval', 'goal_selection', 'planning', 'action', 'evaluation', 'learning'])
        .optional(),
      cycleCount: z.number().int().min(0).max(1_000_000).optional(),
      currentGoal: z.string().max(300).optional(),
      goalHorizon: z.enum(['short', 'mid', 'long']).optional(),
      planSteps: z.array(z.string().max(240)).max(10).optional(),
      activeStepIndex: z.number().int().min(0).max(20).optional(),
      currentHypothesis: z.string().max(600).optional(),
      lastEvaluation: z.string().max(500).optional(),
    })
    .optional(),
  animals: z.array(syncAnimalSchema).max(40).optional(),
  memories: z.array(syncMemoryEntrySchema).max(200).optional(),
  proactiveFeed: z.array(syncProactiveMsgSchema).max(60).optional(),
  discoveredZones: z.array(z.string().max(120)).max(40).optional(),
  userTaskDirective: z.string().max(400).nullable().optional(),
});

const shivaCommandSchema = z.discriminatedUnion('command', [
  z.object({
    command: z.literal('craft'),
    recipeId: z.string().trim().min(1).max(80),
  }),
  z.object({
    command: z.literal('consume'),
    templateId: z.enum(['berries', 'cooked_meat', 'raw_meat']),
  }),
  z.object({
    command: z.literal('heal'),
  }),
  z.object({
    command: z.literal('harvest'),
    nodeId: z.string().trim().min(1).max(80),
  }),
  z.object({
    command: z.literal('experiment'),
    hypothesis: z.string().trim().max(1000).default(''),
    ingredients: z.array(z.string().trim().max(60)).max(8),
  }),
  z.object({
    command: z.literal('gravity_trial'),
    heightMeters: z.number().finite().min(0.5).max(250),
    planetGravity: z.number().finite().min(0.5).max(35),
    massKg: z.number().finite().min(0.1).max(100).optional(),
    airDrag: z.boolean().optional(),
    predictedTimeSec: z.number().finite().min(0.01).max(500).optional(),
  }),
  z.object({
    command: z.literal('set_directive'),
    directive: z.string().trim().max(350).nullable(),
  }),
  z.object({
    command: z.literal('stress_test'),
    condition: z.enum(['storm_snow', 'infect_wound', 'spawn_supply', 'restore_health']),
  }),
]);

const shivaProactiveSchema = z.object({
  agentId: agentIdSchema,
  force: z.boolean().optional().default(true),
});

const shivaConverseSchema = z.object({
  agentId: agentIdSchema,
  message: z.string().trim().min(1, 'Введите сообщение агенту').max(80000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        parts: z.string().max(80000),
      })
    )
    .max(20)
    .optional(),
  language: z.enum(['ru', 'mn', 'en']).optional(),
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
    throw new HttpError(403, scoped.error, 'FORBIDDEN');
  }
  return scoped.targetKey;
}

function buildDefaultShivaAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [ensureVisitorOrUserSession, ipLimiter, userLimiter];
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
      const state = syncClientShivaTelemetry(userKey, payload);
      res.json({ state });
    } catch (err) {
      next(err);
    }
  });

  router.post('/api/shiva/command', shivaLimiter, (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(shivaCommandSchema, req.body);
      const userKey = resolveScopedShivaUser(req, res);
      const result = executeShivaCommand(userKey, payload, {
        isAdmin: req.auth?.role === 'admin',
      });
      res.json(result);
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
        language: payload.language,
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
