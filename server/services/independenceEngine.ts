/**
 * Bilimora Priority Zero — Human Independence Engine.
 *
 * Enforces four explicit learner autonomy modes:
 *   - MODE A ('independent'): Learner solves alone; AI hints & solutions blocked until post-attempt audit.
 *   - MODE B ('socrates'): Archi asks guiding questions without revealing answers.
 *   - MODE C ('guided'): Graduated hints (conceptual -> structural -> worked step) with full transparency.
 *   - MODE D ('demonstration'): Full worked demonstration by Archi to teach method structure.
 *
 * Tracks 8 real autonomy signals without punishing learners for requesting hints,
 * focusing on gradual shift from demonstration/guided support toward independent transfer.
 */

import { readJsonStore, writeJsonStore } from '../utils/atomicStore.ts';
import type { TeacherMode } from '../../src/types.ts';

const STORE_FILENAME = '.server_independence_store.json';
const MODES_STORE_FILENAME = '.server_independence_modes.json';

export type IndependenceMode = 'independent' | 'socrates' | 'guided' | 'demonstration';

export type HintKind = 'conceptual' | 'structural' | 'worked_step' | 'demonstration';

export interface IndependenceSessionLog {
  id: string;
  timestamp: string;
  topic: string;
  mode: IndependenceMode;
  startedIndependently: boolean;
  hintsCount: number;
  hintTypesUsed: HintKind[];
  continuedWithoutFurtherHelp: boolean;
  selfDetectedErrors: number;
  selfCorrected: boolean;
  explanationQualityScore: number | null; // 0..100 or null if not assessed
  solvedUnfamiliarTask: boolean;
  transferredAcrossDomain: boolean;
  solvedSuccessfully: boolean;
}

export interface UserIndependenceMetrics {
  userId: string;
  updatedAt: string;
  sessionsTotal: number;
  modeCounts: Record<IndependenceMode, number>;
  startedIndependentlyCount: number;
  totalHintsUsed: number;
  hintTypeCounts: Record<HintKind, number>;
  continuedWithoutFurtherHelpCount: number;
  selfDetectedErrorsTotal: number;
  selfCorrectedCount: number;
  explanationScores: number[];
  unfamiliarSolvedCount: number;
  unfamiliarAttemptsCount: number;
  transferSolvedCount: number;
  transferAttemptsCount: number;
  recentLogs: IndependenceSessionLog[];
}

export interface IndependenceDiagnosticSummary {
  hasSufficientData: boolean;
  sessionsTotal: number;
  recommendedNextMode: IndependenceMode;
  autonomyReadinessLabel: string;
  autonomySharePct: number | null; // share of sessions in independent/socrates without full solution reveal
  selfStartRatePct: number | null;
  continuationRatePct: number | null;
  selfCorrectionRatePct: number | null;
  explanationQualityAvg: number | null;
  unfamiliarSuccessRatePct: number | null;
  transferSuccessRatePct: number | null;
  supportLevelUsedLastSession: 'none' | 'light_socratic' | 'guided_hints' | 'full_demonstration' | 'no_data';
  nonPunitiveGuidance: string;
  limitations: string[];
}

const MODE_DESCRIPTIONS: Record<
  IndependenceMode,
  {
    code: 'MODE A' | 'MODE B' | 'MODE C' | 'MODE D';
    titleRu: string;
    titleEn: string;
    titleMn: string;
    aiAllowedHints: boolean;
    aiAllowedFullSolution: boolean;
    directive: string;
  }
> = {
  independent: {
    code: 'MODE A',
    titleRu: 'Independent — Полная самостоятельность',
    titleEn: 'Independent — Unassisted Problem Solving',
    titleMn: 'Independent — Бие даасан шийдэл',
    aiAllowedHints: false,
    aiAllowedFullSolution: false,
    directive:
      'СТРОГИЙ РЕЖИМ MODE A (Independent): НЕ выдавай подсказки, формулы решения и финальный ответ. Либо дождись попытки ученика, либо (если попытка уже передана) только укажи, на каком шаге найдена формальная ошибка или неоговорённое допущение, предложив исправить самостоятельно.',
  },
  socrates: {
    code: 'MODE B',
    titleRu: 'Socratic — Наводящие вопросы',
    titleEn: 'Socratic — Guiding Questions Only',
    titleMn: 'Socratic — Чиглүүлэх асуултууд',
    aiAllowedHints: true,
    aiAllowedFullSolution: false,
    directive:
      'РЕЖИМ MODE B (Socratic): Направляй рассуждение 1–2 точными вопросами. Запрещено выдавать готовый ответ или полную цепочку вывода за ученика.',
  },
  guided: {
    code: 'MODE C',
    titleRu: 'Guided — Постепенные подсказки',
    titleEn: 'Guided — Graduated Scaffolding',
    titleMn: 'Guided — Алхамчилсан дэмжлэг',
    aiAllowedHints: true,
    aiAllowedFullSolution: false,
    directive:
      'РЕЖИМ MODE C (Guided): Выдай только ОДНУ постепенную подсказку следующего уровня (сначала концептуальную, затем структуру уравнения) и попроси ученика выполнить следующий шаг самостоятельно.',
  },
  demonstration: {
    code: 'MODE D',
    titleRu: 'Demonstration — Полный разбор метода',
    titleEn: 'Demonstration — Worked Method Explanation',
    titleMn: 'Demonstration — Бүрэн аргачлалын тайлбар',
    aiAllowedHints: true,
    aiAllowedFullSolution: true,
    directive:
      'РЕЖИМ MODE D (Demonstration): Покажи полноценное пошаговое решение с явным выделением допущений, проверкой размерностей и вопросом на перенос принципа в конце.',
  },
};

export function getIndependenceModeSpec(mode: IndependenceMode) {
  return MODE_DESCRIPTIONS[mode] || MODE_DESCRIPTIONS.socrates;
}

export function normalizeUserKey(rawUserId?: string): string {
  const cleaned = String(rawUserId || 'default_learner').trim().toLowerCase();
  return cleaned || 'default_learner';
}

function createEmptyMetrics(userId: string): UserIndependenceMetrics {
  return {
    userId,
    updatedAt: new Date().toISOString(),
    sessionsTotal: 0,
    modeCounts: {
      independent: 0,
      socrates: 0,
      guided: 0,
      demonstration: 0,
    },
    startedIndependentlyCount: 0,
    totalHintsUsed: 0,
    hintTypeCounts: {
      conceptual: 0,
      structural: 0,
      worked_step: 0,
      demonstration: 0,
    },
    continuedWithoutFurtherHelpCount: 0,
    selfDetectedErrorsTotal: 0,
    selfCorrectedCount: 0,
    explanationScores: [],
    unfamiliarSolvedCount: 0,
    unfamiliarAttemptsCount: 0,
    transferSolvedCount: 0,
    transferAttemptsCount: 0,
    recentLogs: [],
  };
}

function loadStore(): Record<string, UserIndependenceMetrics> {
  return readJsonStore<Record<string, UserIndependenceMetrics>>(STORE_FILENAME, {}, (raw) =>
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, UserIndependenceMetrics>)
      : null
  );
}

function saveStore(store: Record<string, UserIndependenceMetrics>): void {
  writeJsonStore(STORE_FILENAME, store, { throttleBackupMs: 10_000, compact: true });
}

function loadModesStore(): Record<string, IndependenceMode> {
  return readJsonStore<Record<string, IndependenceMode>>(MODES_STORE_FILENAME, {}, (raw) =>
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, IndependenceMode>)
      : null
  );
}

function saveModesStore(store: Record<string, IndependenceMode>): void {
  writeJsonStore(MODES_STORE_FILENAME, store, { throttleBackupMs: 2_000, compact: true });
}

export function getUserActiveIndependenceMode(rawUserId?: string): IndependenceMode | null {
  if (!rawUserId) return null;
  const key = normalizeUserKey(rawUserId);
  const store = loadModesStore();
  const mode = store[key];
  return mode && mode in MODE_DESCRIPTIONS ? mode : null;
}

export function setUserActiveIndependenceMode(
  rawUserId: string | undefined,
  mode: IndependenceMode | null
): IndependenceMode | null {
  if (!rawUserId) return null;
  const key = normalizeUserKey(rawUserId);
  const store = loadModesStore();
  if (mode === null) {
    if (key in store) {
      delete store[key];
      saveModesStore(store);
    }
    return null;
  }
  store[key] = mode;
  saveModesStore(store);
  return mode;
}

export function getUserIndependenceMetrics(rawUserId?: string): UserIndependenceMetrics {
  const key = normalizeUserKey(rawUserId);
  const store = loadStore();
  return store[key] || createEmptyMetrics(key);
}

export function deleteUserIndependenceMetrics(rawUserId?: string): void {
  const key = normalizeUserKey(rawUserId);
  const store = loadStore();
  if (key in store) {
    delete store[key];
    saveStore(store);
  }
  const modes = loadModesStore();
  if (key in modes) {
    delete modes[key];
    saveModesStore(modes);
  }
}

export function checkHintPolicyForMode(
  mode: IndependenceMode,
  requestedAction: 'ask_hint' | 'show_solution' | 'verify_attempt'
): { allowed: boolean; reason: string } {
  if (mode === 'independent' && requestedAction !== 'verify_attempt') {
    return {
      allowed: false,
      reason:
        'Активен MODE A (Independent): подсказки и готовые решения отключены для сохранения чистоты самостоятельной попытки. Переключитесь в MODE B/C, если нужна поддержка.',
    };
  }
  if ((mode === 'socrates' || mode === 'guided') && requestedAction === 'show_solution') {
    return {
      allowed: false,
      reason: `В режиме ${MODE_DESCRIPTIONS[mode].code} полное решение не открывается автоматически — используйте постепенную подсказку или переключитесь в MODE D (Demonstration).`,
    };
  }
  return { allowed: true, reason: 'OK' };
}

export function resolveTeacherModeForIndependence(
  independenceMode: IndependenceMode,
  requestedTeacherMode?: TeacherMode
): TeacherMode {
  if (independenceMode === 'independent') return 'checker';
  if (independenceMode === 'socrates') return 'socrates';
  if (independenceMode === 'guided') {
    return requestedTeacherMode === 'proof' || requestedTeacherMode === 'trainer'
      ? requestedTeacherMode
      : 'teacher';
  }
  return requestedTeacherMode || 'teacher';
}

export function enforceIndependenceOutputGuard(
  text: string,
  mode?: IndependenceMode,
  hasStudentAttempt: boolean = false
): { text: string; stripped: boolean } {
  if (!mode || mode === 'demonstration' || mode === 'guided') {
    return { text, stripped: false };
  }

  const trimmed = text.trim();
  const explicitAnswerRegex =
    /(?:^|\n|\s)(?:\*\*|#{1,3}\s*)?(?:финальн\p{L}*\s+ответ|итогов\p{L}*\s+ответ|готовый\s+ответ|правильн\p{L}*\s+ответ|ответ\s*[:=]|результат\s+(?:равен|составит|будет)\s*-?\d|в\s+итоге\s+(?:получим|получится|выходит)\s+[^\n]{0,20}\d|получим\s*[:=]?\s*[a-zA-Z]?\s*=?\s*-?\d|равняется\s*-?\d|final\s+answer|correct\s+answer|answer\s*[:=]|(?:therefore|thus|hence)\b[^\n.]{0,40}(?:=|equals\b|\bis\s+-?\d)|the\s+(?:result|value)\s+(?:of\s+[a-zA-Z]\s+)?is\s+-?\d|эцсийн\s+хариу|зөв\s+хариу|хариу\s*[:=]|иймд(?=\s|[,;:.!?]|$)[^\n.]{0,40}(?:=|тэнцүү))/imu;
  const latexConclusionRegex =
    /(?:\\boxed\s*\{[^}]+\}|\\therefore\b[^\n]*|(?:\\Rightarrow|\\implies|=>)\s*\$?\s*[a-zA-Z]\s*=\s*-?\d)/i;
  const workedDerivationRegex =
    /(?:###\s*решение|(?:^|\n)\s*шаг\s*1[\s.:]|(?:^|\n)\s*step\s*1[\s.:]|дискриминант\s*[:\n]|D\s*=\s*b\^?2\s*[-−]\s*4ac|x_?\{?1,?2\}?\s*=|(?:^|\n|\$)\s*[a-zA-Z]\s*=\s*-?\d+(?:[.,]\d+)?(?:\s*(?:\$|;|,|\n|$)))/im;

  const hasExplicitLeak = explicitAnswerRegex.test(trimmed) || latexConclusionRegex.test(trimmed);

  const redactAnswerLines = (input: string, notice: string): string =>
    input
      .replace(/\\boxed\s*\{[^}]+\}/gi, notice)
      .replace(/\\therefore[^\n]*/gi, notice)
      .replace(/(?:\\Rightarrow|\\implies|=>)\s*\$?\s*[a-zA-Z]\s*=\s*-?\d[^\n$]*/gi, notice)
      .replace(
        /(?:^|\n)[^\n]*(?:финальн\p{L}*\s+ответ|итогов\p{L}*\s+ответ|готовый\s+ответ|правильн\p{L}*\s+ответ|ответ\s*[:=]|результат\s+(?:равен|составит|будет)\s*-?\d|в\s+итоге\s+(?:получим|получится|выходит)\s+[^\n]{0,20}\d|получим\s*[:=]?\s*[a-zA-Z]?\s*=?\s*-?\d|равняется\s*-?\d|final\s+answer|correct\s+answer|answer\s*[:=]|(?:therefore|thus|hence)\b[^\n.]{0,40}(?:=|equals\b|\bis\s+-?\d)|the\s+(?:result|value)\s+(?:of\s+[a-zA-Z]\s+)?is\s+-?\d|эцсийн\s+хариу|зөв\s+хариу|хариу\s*[:=]|иймд(?=\s|[,;:.!?]|$)[^\n.]{0,40}(?:=|тэнцүү))[^\n]*/giu,
        `\n${notice}`
      )
      .trim();

  if (mode === 'independent') {
    if (!hasStudentAttempt) {
      if (hasExplicitLeak || workedDerivationRegex.test(trimmed)) {
        return {
          text:
            '🔒 **Активен строгий режим MODE A (Independent):** подсказки, формулы решения и прямые ответы отключены, пока не передана ваша собственная попытка.\n\n' +
            'Напишите ваш ход рассуждения, выбранную модель или первый шаг (в поле **«Моя попытка»** или в следующем сообщении), и я проверю корректность каждого перехода.',
          stripped: true,
        };
      }
    } else if (hasExplicitLeak) {
      return {
        text: redactAnswerLines(
          trimmed,
          '[MODE A: финальный ответ скрыт — завершите расчёт самостоятельно после проверки шага]'
        ),
        stripped: true,
      };
    }
  }

  if (mode === 'socrates' && hasExplicitLeak) {
    return {
      text: redactAnswerLines(
        trimmed,
        '[MODE B (Socrates): готовый ответ скрыт — попробуйте вывести последний шаг самостоятельно]'
      ),
      stripped: true,
    };
  }

  return { text, stripped: false };
}

export function recordIndependenceSession(
  rawUserId: string | undefined,
  input: Omit<IndependenceSessionLog, 'id' | 'timestamp'>
): { metrics: UserIndependenceMetrics; summary: IndependenceDiagnosticSummary } {
  const userId = normalizeUserKey(rawUserId);
  const store = loadStore();
  const metrics = store[userId] || createEmptyMetrics(userId);

  const hintsCount = Math.max(0, Math.round(Number(input.hintsCount) || 0));
  const hintTypes = Array.isArray(input.hintTypesUsed) ? input.hintTypesUsed : [];
  const expScore =
    typeof input.explanationQualityScore === 'number' && Number.isFinite(input.explanationQualityScore)
      ? Math.max(0, Math.min(100, Math.round(input.explanationQualityScore)))
      : null;

  const entry: IndependenceSessionLog = {
    id: `ind_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    topic: String(input.topic || 'Общая задача').slice(0, 140),
    mode: input.mode,
    startedIndependently: Boolean(input.startedIndependently),
    hintsCount,
    hintTypesUsed: hintTypes,
    continuedWithoutFurtherHelp: Boolean(input.continuedWithoutFurtherHelp),
    selfDetectedErrors: Math.max(0, Math.round(Number(input.selfDetectedErrors) || 0)),
    selfCorrected: Boolean(input.selfCorrected),
    explanationQualityScore: expScore,
    solvedUnfamiliarTask: Boolean(input.solvedUnfamiliarTask),
    transferredAcrossDomain: Boolean(input.transferredAcrossDomain),
    solvedSuccessfully: Boolean(input.solvedSuccessfully),
  };

  metrics.sessionsTotal += 1;
  metrics.modeCounts[entry.mode] = (metrics.modeCounts[entry.mode] || 0) + 1;
  if (entry.startedIndependently) metrics.startedIndependentlyCount += 1;
  metrics.totalHintsUsed += entry.hintsCount;
  for (const ht of entry.hintTypesUsed) {
    if (ht in metrics.hintTypeCounts) {
      metrics.hintTypeCounts[ht] += 1;
    }
  }
  if (entry.continuedWithoutFurtherHelp) metrics.continuedWithoutFurtherHelpCount += 1;
  metrics.selfDetectedErrorsTotal += entry.selfDetectedErrors;
  if (entry.selfCorrected) metrics.selfCorrectedCount += 1;
  if (expScore !== null) {
    metrics.explanationScores = [...metrics.explanationScores.slice(-24), expScore];
  }
  if (entry.mode === 'independent' || entry.transferredAcrossDomain || entry.solvedUnfamiliarTask) {
    metrics.unfamiliarAttemptsCount += 1;
    if (entry.solvedUnfamiliarTask || (entry.mode === 'independent' && entry.solvedSuccessfully)) {
      metrics.unfamiliarSolvedCount += 1;
    }
  }
  if (entry.transferredAcrossDomain) {
    metrics.transferAttemptsCount += 1;
    if (entry.solvedSuccessfully) metrics.transferSolvedCount += 1;
  }

  metrics.recentLogs = [entry, ...metrics.recentLogs].slice(0, 30);
  metrics.updatedAt = entry.timestamp;
  store[userId] = metrics;
  saveStore(store);

  return {
    metrics,
    summary: buildIndependenceSummary(metrics),
  };
}

export function buildIndependenceSummary(metrics: UserIndependenceMetrics): IndependenceDiagnosticSummary {
  const n = metrics.sessionsTotal;
  if (n === 0) {
    return {
      hasSufficientData: false,
      sessionsTotal: 0,
      recommendedNextMode: 'socrates',
      autonomyReadinessLabel: 'Недостаточно данных',
      autonomySharePct: null,
      selfStartRatePct: null,
      continuationRatePct: null,
      selfCorrectionRatePct: null,
      explanationQualityAvg: null,
      unfamiliarSuccessRatePct: null,
      transferSuccessRatePct: null,
      supportLevelUsedLastSession: 'no_data',
      nonPunitiveGuidance:
        'Решите хотя бы 1–2 задачи в одном из режимов (MODE A–D), чтобы увидеть честный профиль самостоятельности. Подсказки никогда не наказываются.',
      limitations: [
        'Самостоятельность оценивается только по зафиксированным сессиям решения, а не по времени нахождения на странице.',
      ],
    };
  }

  const unassisted = metrics.modeCounts.independent + metrics.modeCounts.socrates;
  const autonomySharePct = Math.round((unassisted / n) * 100);
  const selfStartRatePct = Math.round((metrics.startedIndependentlyCount / n) * 100);
  const continuationRatePct = Math.round((metrics.continuedWithoutFurtherHelpCount / n) * 100);
  const selfCorrectionRatePct = Math.round((metrics.selfCorrectedCount / n) * 100);
  const explanationQualityAvg =
    metrics.explanationScores.length > 0
      ? Math.round(
          metrics.explanationScores.reduce((a, b) => a + b, 0) / metrics.explanationScores.length
        )
      : null;
  const unfamiliarSuccessRatePct =
    metrics.unfamiliarAttemptsCount > 0
      ? Math.round((metrics.unfamiliarSolvedCount / metrics.unfamiliarAttemptsCount) * 100)
      : null;
  const transferSuccessRatePct =
    metrics.transferAttemptsCount > 0
      ? Math.round((metrics.transferSolvedCount / metrics.transferAttemptsCount) * 100)
      : null;

  const last = metrics.recentLogs[0];
  let supportLevelUsedLastSession: IndependenceDiagnosticSummary['supportLevelUsedLastSession'];
  if (!last) {
    supportLevelUsedLastSession = 'no_data';
  } else if (last.mode === 'demonstration' || last.hintTypesUsed.includes('demonstration')) {
    supportLevelUsedLastSession = 'full_demonstration';
  } else if (last.mode === 'guided' || last.hintsCount > 0) {
    supportLevelUsedLastSession = 'guided_hints';
  } else if (last.mode === 'socrates') {
    supportLevelUsedLastSession = 'light_socratic';
  } else {
    supportLevelUsedLastSession = 'none';
  }

  // Non-punitive scaffolding recommendation
  let recommendedNextMode: IndependenceMode;
  let autonomyReadinessLabel: string;
  let nonPunitiveGuidance: string;

  if (n < 3) {
    autonomyReadinessLabel = 'Начальная база замеров (малая выборка)';
    recommendedNextMode = last?.mode === 'demonstration' ? 'guided' : 'socrates';
    nonPunitiveGuidance =
      'Выбор подсказок или разбора — нормальный этап освоения метода. Для калибровки попробуйте следующую задачу начать с MODE A или MODE B хотя бы на 1–2 первых шагах.';
  } else if (autonomySharePct >= 65 && selfStartRatePct >= 60) {
    autonomyReadinessLabel = 'Устойчивая самостоятельность';
    recommendedNextMode = 'independent';
    nonPunitiveGuidance =
      'Вы уверенно начинаете и продолжаете решения без опоры на готовые шаблоны. Следующий шаг роста — проверка переноса принципа в MODE A на незнакомых условиях.';
  } else if (metrics.modeCounts.demonstration > metrics.modeCounts.independent + metrics.modeCounts.socrates) {
    autonomyReadinessLabel = 'Этап освоения через образцы';
    recommendedNextMode = 'guided';
    nonPunitiveGuidance =
      'Демонстрации помогли изучить структуру метода. Теперь полезно перейти на MODE C (постепенные подсказки): попробуйте написать только первый шаг сами и запросите подсказку лишь при остановке.';
  } else {
    autonomyReadinessLabel = 'Переход от подсказок к автономии';
    recommendedNextMode = 'socrates';
    nonPunitiveGuidance =
      'Постепенно сокращайте глубину подсказок: после получения одной идеи в MODE B/C пробуйте довести оставшиеся переходы самостоятельно и находить ошибки до финальной отправки.';
  }

  return {
    hasSufficientData: n >= 2,
    sessionsTotal: n,
    recommendedNextMode,
    autonomyReadinessLabel,
    autonomySharePct,
    selfStartRatePct,
    continuationRatePct,
    selfCorrectionRatePct,
    explanationQualityAvg,
    unfamiliarSuccessRatePct,
    transferSuccessRatePct,
    supportLevelUsedLastSession,
    nonPunitiveGuidance,
    limitations: [
      n < 5
        ? `Текущая статистика основана на малой выборке (N=${n}); выводы о прогрессе предварительны.`
        : `Выборка: N=${n} зафиксированных сессий. Рекомендуется проверять самостоятельность именно на новых задачах переноса.`,
    ],
  };
}
