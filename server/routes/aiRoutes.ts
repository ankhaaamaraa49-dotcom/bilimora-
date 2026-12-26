import { Router, type Request, type RequestHandler, type Response } from 'express';
import { z } from 'zod';
import { createAiRateLimiters } from '../middleware/security.ts';
import { ensureVisitorOrUserSession, requireAdminUser } from '../middleware/auth.ts';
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
import { getSessionQuotaInfo, getUserSafetyPolicy, validateAndConsumeQuota } from '../quotaService.ts';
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
import { getSafetyStopState, isSafetyStopActive } from '../services/agiArchitectureService.ts';
import { generateContentWithTextFallback, safeJsonParse } from '../services/aiClient.ts';
import { getGeminiApiKey } from '../config/env.ts';
import {
  buildDeterministicArchi3DExperiment,
  type Archi3DArchetype,
  type Archi3DSimSpec,
} from '../../src/utils/archiLab3dEngine.ts';
import {
  ANTI_INJECTION_SYSTEM_FENCE,
  inspectPromptSafety,
  sanitizeAiOutputForClient,
} from '../utils/promptGuard.ts';
import { wrapUntrustedStudentAttempt } from '../utils/minorSafety.ts';
import {
  getUserActiveIndependenceMode,
  setUserActiveIndependenceMode,
} from '../services/independenceEngine.ts';

const lab3dExperimentSchema = z.object({
  prompt: z.string().trim().min(2).max(500),
});

const ALLOWED_ARCHETYPES: ReadonlySet<Archi3DArchetype> = new Set([
  'astronomy_distance',
  'free_fall_gravity',
  'atomic_bohr',
  'optics_prism',
  'electrostatics_coulomb',
  'chemical_molecule',
]);

const ALLOWED_EPISTEMIC = new Set<Archi3DSimSpec['epistemicKind']>([
  'Математическая модель',
  'Численная симуляция',
  'Подтверждённый факт',
  'Визуализация масштаба',
]);

function clampNum(v: unknown, fallback: number, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeAiLab3DSpec(raw: any, prompt: string): Archi3DSimSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const archetype = ALLOWED_ARCHETYPES.has(raw.archetype)
    ? (raw.archetype as Archi3DArchetype)
    : 'astronomy_distance';
  const epistemicKind = ALLOWED_EPISTEMIC.has(raw.epistemicKind)
    ? (raw.epistemicKind as Archi3DSimSpec['epistemicKind'])
    : 'Математическая модель';
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim().slice(0, 120) : '';
  const summary = typeof raw.summary === 'string' && raw.summary.trim() ? raw.summary.trim().slice(0, 600) : '';
  if (!title || !summary) return null;

  const metrics = Array.isArray(raw.metrics)
    ? raw.metrics
        .slice(0, 4)
        .filter((m: any) => m && typeof m.label === 'string' && typeof m.value === 'string')
        .map((m: any) => ({
          label: m.label.slice(0, 60),
          value: m.value.slice(0, 40),
          ...(typeof m.unit === 'string' ? { unit: m.unit.slice(0, 20) } : {}),
        }))
    : [];

  const p = raw.params && typeof raw.params === 'object' ? raw.params : {};
  const params: Archi3DSimSpec['params'] = {
    bodyALabel: typeof p.bodyALabel === 'string' ? p.bodyALabel.slice(0, 32) : undefined,
    bodyBLabel: typeof p.bodyBLabel === 'string' ? p.bodyBLabel.slice(0, 32) : undefined,
    bodyAColor: typeof p.bodyAColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.bodyAColor) ? p.bodyAColor : undefined,
    bodyBColor: typeof p.bodyBColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.bodyBColor) ? p.bodyBColor : undefined,
    bodyARadius: p.bodyARadius !== undefined ? clampNum(p.bodyARadius, 0.5, 0.1, 1.0) : undefined,
    bodyBRadius: p.bodyBRadius !== undefined ? clampNum(p.bodyBRadius, 0.25, 0.08, 0.8) : undefined,
    distanceKm: p.distanceKm !== undefined ? clampNum(p.distanceKm, 149_597_870, 1, 1e14) : undefined,
    lightTimeSeconds: p.lightTimeSeconds !== undefined ? clampNum(p.lightTimeSeconds, 499, 0.001, 1e9) : undefined,
    orbitalSpeedKms: p.orbitalSpeedKms !== undefined ? clampNum(p.orbitalSpeedKms, 29.78, 0.1, 300) : undefined,
    showOrbit: typeof p.showOrbit === 'boolean' ? p.showOrbit : true,
    dropHeightM: p.dropHeightM !== undefined ? clampNum(p.dropHeightM, 20, 1, 500) : undefined,
    g1Ms2: p.g1Ms2 !== undefined ? clampNum(p.g1Ms2, 9.81, 0.2, 100) : undefined,
    g2Ms2: p.g2Ms2 !== undefined ? clampNum(p.g2Ms2, 1.62, 0.2, 100) : undefined,
    world1Label: typeof p.world1Label === 'string' ? p.world1Label.slice(0, 24) : undefined,
    world2Label: typeof p.world2Label === 'string' ? p.world2Label.slice(0, 24) : undefined,
    elementSymbol: typeof p.elementSymbol === 'string' ? p.elementSymbol.slice(0, 4) : undefined,
    elementNameRu: typeof p.elementNameRu === 'string' ? p.elementNameRu.slice(0, 32) : undefined,
    atomicNumber: p.atomicNumber !== undefined ? Math.round(clampNum(p.atomicNumber, 6, 1, 118)) : undefined,
    shells: Array.isArray(p.shells)
      ? p.shells.slice(0, 7).map((n: unknown) => Math.round(clampNum(n, 2, 1, 32)))
      : undefined,
    atomColor: typeof p.atomColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(p.atomColor) ? p.atomColor : undefined,
    refractiveIndex: p.refractiveIndex !== undefined ? clampNum(p.refractiveIndex, 1.52, 1.05, 2.6) : undefined,
    incidentAngleDeg: p.incidentAngleDeg !== undefined ? clampNum(p.incidentAngleDeg, 45, 10, 80) : undefined,
    q1MicroC: p.q1MicroC !== undefined ? clampNum(p.q1MicroC, 4, -50, 50) : undefined,
    q2MicroC: p.q2MicroC !== undefined ? clampNum(p.q2MicroC, -2, -50, 50) : undefined,
    sepMeters: p.sepMeters !== undefined ? clampNum(p.sepMeters, 0.5, 0.05, 10) : undefined,
    moleculeFormula: typeof p.moleculeFormula === 'string' ? p.moleculeFormula.slice(0, 20) : undefined,
    atoms: Array.isArray(p.atoms)
      ? p.atoms.slice(0, 14).map((a: any) => ({
          el: typeof a?.el === 'string' ? a.el.slice(0, 3) : 'C',
          x: clampNum(a?.x, 0, -2, 2),
          y: clampNum(a?.y, 0, -2, 2),
          z: clampNum(a?.z, 0, -2, 2),
          color: typeof a?.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(a.color) ? a.color : '#64748B',
          r: clampNum(a?.r, 0.25, 0.1, 0.6),
        }))
      : undefined,
    bonds: Array.isArray(p.bonds)
      ? p.bonds
          .slice(0, 20)
          .filter((b: any) => Array.isArray(b) && b.length === 2)
          .map((b: any) => [Math.round(clampNum(b[0], 0, 0, 13)), Math.round(clampNum(b[1], 1, 0, 13))] as [number, number])
      : undefined,
  };

  return {
    id: `ai-lab3d-${Date.now()}`,
    prompt,
    title,
    domain: typeof raw.domain === 'string' && raw.domain.trim() ? raw.domain.trim().slice(0, 60) : 'Научный эксперимент',
    archetype,
    epistemicKind,
    summary,
    formulaLatex: typeof raw.formulaLatex === 'string' ? raw.formulaLatex.slice(0, 240) : '',
    explanation: typeof raw.explanation === 'string' ? raw.explanation.slice(0, 1200) : summary,
    limitsNote:
      typeof raw.limitsNote === 'string' && raw.limitsNote.trim()
        ? raw.limitsNote.trim().slice(0, 400)
        : '3D-сцена отображает научную модель в сжатом масштабе для наглядности.',
    sources: Array.isArray(raw.sources)
      ? raw.sources.slice(0, 4).filter((s: unknown) => typeof s === 'string').map((s: string) => s.slice(0, 120))
      : ['BILIMORA Scientific Model Solver'],
    metrics,
    params,
  };
}

export function enforceSafetyCoreActiveMiddleware(_req: Request, res: Response, next: () => void): void {
  if (isSafetyStopActive()) {
    const state = getSafetyStopState();
    res.status(503).json({
      error: `Выполнение ИИ приостановлено модулем Safety Core: ${state.reason}`,
      code: 'SAFETY_STOP_ACTIVE',
      safetyCore: state,
    });
    return;
  }
  next();
}

export function enforceMinorAndSchoolSafetyMiddleware(req: Request, res: Response, next: () => void): void {
  if (req.auth?.authenticated && !req.auth.userId.startsWith('g_')) {
    const policy = getUserSafetyPolicy(req.auth.userId);
    if (policy && !policy.aiInteractionAllowed) {
      res.status(403).json({
        error: 'Для пользователей младше 13 лет доступ к ИИ-модулям требует подтверждённого согласия родителя (Кабинет аккаунта → Защита и возраст).',
        code: 'PARENTAL_CONSENT_REQUIRED',
      });
      return;
    }
  }
  next();
}

function buildDefaultAiGuard(): RequestHandler[] {
  const { ipLimiter, userLimiter } = createAiRateLimiters();
  return [
    ensureVisitorOrUserSession,
    enforceSafetyCoreActiveMiddleware,
    enforceMinorAndSchoolSafetyMiddleware,
    ipLimiter,
    userLimiter,
  ];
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

export function createAiRouter(
  aiGuard: RequestHandler[] = buildDefaultAiGuard(),
  sharedIpLimiter?: RequestHandler
): Router {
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
      if (userKey && payload.independenceMode) {
        setUserActiveIndependenceMode(userKey, payload.independenceMode);
      }
      const effectiveIndependenceMode =
        payload.independenceMode ?? (userKey ? getUserActiveIndependenceMode(userKey) ?? undefined : undefined);

      const safetyPolicy =
        req.auth?.authenticated && !req.auth.userId.startsWith('g_')
          ? getUserSafetyPolicy(req.auth.userId)
          : null;
      const effectiveWebSearch = safetyPolicy && !safetyPolicy.webSearchAllowed ? false : payload.webSearch;
      const effectiveSubject =
        safetyPolicy?.safeAcademicFilterEnforced
          ? `${payload.subject ? `${payload.subject} | ` : ''}Школьный академический фильтр: строгий возрастной режим`
          : payload.subject;

      const isOwnerOrAdmin = Boolean(req.auth?.authenticated && req.auth.role === 'admin');
      const orchestrated = await orchestrateArchiChat({
        message: payload.message,
        mode: payload.mode,
        subject: effectiveSubject,
        history: payload.history,
        aiVersion: payload.aiVersion,
        answerStyle: payload.answerStyle,
        deepReasoning: payload.deepReasoning,
        lang: payload.lang,
        webSearch: effectiveWebSearch,
        studentAttempt: payload.studentAttempt,
        agentId: payload.agentId,
        userKey,
        isOwnerOrAdmin,
        independenceMode: effectiveIndependenceMode,
      });

      res.json({
        text: orchestrated.reply,
        reply: orchestrated.reply,
        activeAgent: orchestrated.activeAgent,
        orchestration: orchestrated.orchestration,
        evaluation: orchestrated.evaluation,
        ...(orchestrated.codeAudit ? { codeAudit: orchestrated.codeAudit } : {}),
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
      if (userKey && payload.independenceMode) {
        setUserActiveIndependenceMode(userKey, payload.independenceMode);
      }
      const effectiveIndependenceMode =
        payload.independenceMode ?? (userKey ? getUserActiveIndependenceMode(userKey) ?? undefined : undefined);

      const safetyPolicy =
        req.auth?.authenticated && !req.auth.userId.startsWith('g_')
          ? getUserSafetyPolicy(req.auth.userId)
          : null;
      const effectiveWebSearch = safetyPolicy && !safetyPolicy.webSearchAllowed ? false : payload.webSearch;
      const effectiveSubject =
        safetyPolicy?.safeAcademicFilterEnforced
          ? `${payload.subject ? `${payload.subject} | ` : ''}Школьный академический фильтр: строгий возрастной режим`
          : payload.subject;

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      req.setTimeout?.(0);
      res.setTimeout?.(0);
      res.flushHeaders?.();

      const writeSse = (event: string, data: unknown) => {
        if (res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const keepAliveTimer = setInterval(() => {
        if (!res.writableEnded) {
          res.write(': keepalive\n\n');
        }
      }, 15_000);

      const abortController = new AbortController();
      res.on('close', () => {
        clearInterval(keepAliveTimer);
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
        const isOwnerOrAdmin = Boolean(req.auth?.authenticated && req.auth.role === 'admin');
        const orchestrated = await orchestrateArchiChatStream(
          {
            message: payload.message,
            mode: payload.mode,
            subject: effectiveSubject,
            history: payload.history,
            aiVersion: payload.aiVersion,
            answerStyle: payload.answerStyle,
            deepReasoning: payload.deepReasoning,
            lang: payload.lang,
            webSearch: effectiveWebSearch,
            studentAttempt: payload.studentAttempt,
            agentId: payload.agentId,
            userKey,
            isOwnerOrAdmin,
            independenceMode: effectiveIndependenceMode,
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
          evaluation: orchestrated.evaluation,
          ...(orchestrated.finishReason ? { finishReason: orchestrated.finishReason } : {}),
          ...(orchestrated.truncated ? { truncated: true } : {}),
          ...(orchestrated.codeAudit ? { codeAudit: orchestrated.codeAudit } : {}),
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
        clearInterval(keepAliveTimer);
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
      const userKey = req.auth?.authenticated
        ? req.auth.email || req.auth.userId
        : req.auth?.userId || undefined;
      const effectiveIndependenceMode =
        payload.independenceMode ?? (userKey ? getUserActiveIndependenceMode(userKey) ?? undefined : undefined);
      const hasStudentDraft = Boolean(payload.studentDraft?.trim());

      if (
        effectiveIndependenceMode === 'independent' &&
        payload.solveMode !== 'describe_drawing' &&
        !hasStudentDraft
      ) {
        res.status(403).json({
          error:
            'Активен строгий режим MODE A (Independent): прямой решатель заблокирован до вашей собственной попытки (передайте черновик решения или переключите режим автономии).',
          code: 'MODE_A_INDEPENDENT_ACTIVE',
        });
        return;
      }

      const token = req.auth?.rawToken;
      const quota = validateAndConsumeQuota(token, 'solve');
      if (!quota.allowed) {
        res.status(quota.statusCode || 429).json({ error: quota.reason, quota });
        return;
      }

      const effectiveSolveMode =
        effectiveIndependenceMode === 'independent' &&
        payload.solveMode !== 'describe_drawing' &&
        hasStudentDraft
          ? 'verify_attempt'
          : payload.solveMode;

      const solution = await handleSolveProblem(
        payload.problemText || 'Реши задачу с прикреплённого изображения',
        payload.subject,
        {
          imageDataUrl: payload.imageDataUrl,
          solveMode: effectiveSolveMode,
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

  const ipLimiter = sharedIpLimiter || createAiRateLimiters().ipLimiter;
  router.post('/api/lab3d/experiment', ipLimiter, async (req: Request, res: Response, next) => {
    try {
      const payload = validateInput(lab3dExperimentSchema, req.body);
      const deterministic = buildDeterministicArchi3DExperiment(payload.prompt);
      if (deterministic) {
        res.json({ spec: deterministic, source: 'deterministic' });
        return;
      }

      const safetyCheck = inspectPromptSafety(payload.prompt);
      if (!safetyCheck.allowed) {
        res.status(400).json({
          error: safetyCheck.refusalMessage || 'Запрос отклонён системой безопасности.',
          code: 'UNSAFE_PROMPT',
        });
        return;
      }

      const policy =
        req.auth?.authenticated && !req.auth.userId.startsWith('g_')
          ? getUserSafetyPolicy(req.auth.userId)
          : null;
      const canUseLiveAi =
        Boolean(getGeminiApiKey()) &&
        !isSafetyStopActive() &&
        Boolean(req.auth?.authenticated) &&
        (!policy || policy.aiInteractionAllowed);

      if (!canUseLiveAi) {
        const fallback = buildDeterministicArchi3DExperiment('Насколько далеко Солнце от Земли?')!;
        res.json({
          spec: {
            ...fallback,
            prompt: safetyCheck.sanitizedText,
            limitsNote:
              'Для произвольного запроса сейчас показан ближайший эталонный 3D-расчёт. Войдите в аккаунт для генерации собственных ИИ-сцен или попробуйте: Солнце–Земля, Луна, падение с 20 м, атом золота, призма, Кулон или молекула H₂O.',
          },
          source: 'fallback',
        });
        return;
      }

      const systemPrompt = `Ты — ARCHI (BILIMORA UNIVERSAL SCIENCE ENGINE). Тебя создал Амаржаргал.
${ANTI_INJECTION_SYSTEM_FENCE}
Преобразуй научный вопрос пользователя в СТРОГИЙ JSON для интерактивной 3D-сцены.
Выбери ТОЛЬКО один archetype из:
- "astronomy_distance" (distanceKm, lightTimeSeconds, bodyALabel, bodyBLabel, bodyAColor, bodyBColor, bodyARadius, bodyBRadius, orbitalSpeedKms, showOrbit)
- "free_fall_gravity" (dropHeightM, g1Ms2, g2Ms2, world1Label, world2Label)
- "atomic_bohr" (elementSymbol, elementNameRu, atomicNumber, shells, atomColor)
- "optics_prism" (refractiveIndex, incidentAngleDeg)
- "electrostatics_coulomb" (q1MicroC, q2MicroC, sepMeters)
- "chemical_molecule" (moleculeFormula, atoms:[{el,x,y,z,color,r}], bonds:[[i,j]])

Отвечай ТОЛЬКО валидным JSON без markdown-ограждений со схемой:
{
  "title": string,
  "domain": string,
  "archetype": string,
  "epistemicKind": "Математическая модель" | "Численная симуляция" | "Подтверждённый факт" | "Визуализация масштаба",
  "summary": string,
  "formulaLatex": string,
  "explanation": string,
  "limitsNote": string,
  "sources": string[],
  "metrics": [{"label": string, "value": string, "unit"?: string}],
  "params": { ... }
}
Проверяй числа в СИ. Язык всех текстов: русский.`;

      const result = await generateContentWithTextFallback({
        contents: `${systemPrompt}\n\n${wrapUntrustedStudentAttempt('lab3d_query', safetyCheck.sanitizedText)}`,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.25,
          maxOutputTokens: 1800,
        },
        primaryTimeoutMs: 18_000,
        preferFastModel: true,
        operationName: 'lab3d_experiment',
      });

      const parsed = safeJsonParse<any>(sanitizeAiOutputForClient(result.text || ''));
      const sanitized = sanitizeAiLab3DSpec(parsed, safetyCheck.sanitizedText);
      if (sanitized) {
        res.json({ spec: sanitized, source: 'ai' });
        return;
      }

      const fallback = buildDeterministicArchi3DExperiment('Покажи 3D молекулу воды H₂O')!;
      res.json({
        spec: { ...fallback, prompt: safetyCheck.sanitizedText },
        source: 'fallback',
      });
    } catch (err: any) {
      if (err?.status === 400) {
        next(err);
        return;
      }
      console.error('[lab3d/experiment]', sanitizeLogMessage(err?.message || String(err)));
      const fallback = buildDeterministicArchi3DExperiment('Насколько далеко Солнце от Земли?')!;
      res.json({
        spec: { ...fallback, prompt: String(req.body?.prompt || '') },
        source: 'fallback',
      });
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
