import crypto from 'crypto';
import { ThinkingLevel } from '@google/genai';
import { readJsonStore, writeJsonStore } from '../utils/atomicStore.ts';
import {
  generateContentWithTextFallback,
  getSharedAIClient,
  isAiConfigured,
} from './aiClient.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

export type MarathonStatus = 'running' | 'paused' | 'paused_error' | 'completed' | 'stopped';
export type MarathonLang = 'ru' | 'mn' | 'en';

export interface ResearchLens {
  id: string;
  titleRu: string;
  titleMn: string;
  titleEn: string;
  instructionRu: string;
  instructionMn: string;
  instructionEn: string;
}

export const RESEARCH_LENSES: ResearchLens[] = [
  {
    id: 'frame',
    titleRu: 'Рамки, СИ и постановка гипотезы',
    titleMn: 'Хүрээ, СИ нэгж ба таамаглал тодорхойлох',
    titleEn: 'Framing, SI Units & Hypothesis Formulation',
    instructionRu:
      'Зафиксируй строгую область применимости, систему единиц СИ, список всех переменных с точными размерностями и сформулируй проверяемую кандидатную гипотезу/уравнение. Если есть неточности из предыдущих раундов — исправь их явно.',
    instructionMn:
      'Хэрэглэх хүрээ, СИ нэгжийн систем, бүх хувьсагчийн хэмжээсийг яг тодорхойлж, шалгаж болох кандидат таамаглал/тэгшитгэлийг томьёол.',
    instructionEn:
      'Fix the exact scope, SI unit system, every variable with explicit dimensions, and formulate a testable candidate hypothesis/equation. Explicitly correct any flaw from prior rounds.',
  },
  {
    id: 'dimensions',
    titleRu: 'Анализ размерностей и Π-группы',
    titleMn: 'Хэмжээсийн шинжилгээ ба Π-бүлэг',
    titleEn: 'Dimensional Analysis & Π-Groups',
    instructionRu:
      'Выполни стоп-проверку размерностей левой и правой частей каждого уравнения и каждой безразмерной комбинации. Посчитай число независимых переменных и базовых размерностей (теорема Бакингема). Если размерность не сходится — останови вывод и исправь формулу.',
    instructionMn:
      'Тэгшитгэл бүрийн зүүн, баруун тал болон хэмжээсгүй хослол бүрийн хэмжээсийг шалга. Хувьсагчийн тоо ба үндсэн хэмжээсийн тоог тоолж, зөрвөл томьёог зас.',
    instructionEn:
      'Perform a strict dimensional stop-check on the LHS and RHS of every equation and dimensionless group. Count independent variables and base units (Buckingham Π theorem). If anything mismatches, halt and fix the formula.',
  },
  {
    id: 'derivation',
    titleRu: 'Вывод из первых принципов',
    titleMn: 'Анхны зарчмын гаргалгаа',
    titleEn: 'First-Principles Derivation',
    instructionRu:
      'Построй пошаговый вывод формулы из точно названных базовых принципов или моделей (без скачков и скрытых допущений). Для каждого шага укажи, является ли он [Факт / теорема], [Вывод при допущениях] или [Гипотеза / кандидатная модель].',
    instructionMn:
      'Нэрлэсэн үндсэн зарчим/загвараас томьёог алхам алхмаар гарга. Алхам бүр дээр [Баримт / теорем], [Таамаглал дор гаргасан] эсвэл [Гипотез / кандидат загвар] гэж тэмдэглэ.',
    instructionEn:
      'Derive the formula step by step from explicitly named principles or models with zero hidden leaps. Tag each step as [Факт / теорема], [Вывод при допущениях], or [Гипотеза / кандидатная модель].',
  },
  {
    id: 'limits',
    titleRu: 'Предельные переходы и контрпримеры',
    titleMn: 'Хязгаарын шилжилт ба эсрэг жишээ',
    titleEn: 'Limiting Cases & Counterexamples',
    instructionRu:
      'Проверь не менее 3 предельных случаев (например, T→0, c→∞, ℏ→0, ε→0, N→1, обратимый предел) и построй жёсткий контрпример для попытки опровергнуть формулу. Если контрпример ломает формулу — сузь область применимости или исправь её.',
    instructionMn:
      'Ядаж 3 хязгаарын тохиолдлыг (T→0, c→∞, ℏ→0 г.м.) шалгаж, томьёог няцаах хатуу эсрэг жишээ гарга. Хэрэв эвдвэл хүрээг нарийсгах эсвэл зас.',
    instructionEn:
      'Check at least 3 limiting cases (e.g., T→0, c→∞, ℏ→0, reversible limit) and construct an adversarial counterexample to falsify the formula. If it breaks, narrow the domain or repair it.',
  },
  {
    id: 'reviewer_attack',
    titleRu: 'Атака строгого рецензента',
    titleMn: 'Хатуу шүүмжлэгчийн шалгалт',
    titleEn: 'Adversarial Reviewer Audit',
    instructionRu:
      'Представь, что ты злой рецензент топ-журнала. Найди все слабые места, тавтологии, потерянные знаки/множители (например, ln 2, T, ℏ, суммы) и «подгоночные коэффициенты» без операционального измерения — помечай их как «непроверяемый параметр» и устраняй.',
    instructionMn:
      'Өөрийгөө хамгийн хатуу шүүмжлэгч гэж үзээд бүх сул тал, тавтологи, орхисон тэмдэг/үржигдэхүүн, хэмжиж болохгүй параметрийг илрүүлэн зас.',
    instructionEn:
      'Act as an unforgiving peer reviewer. Expose every weak point, tautology, missing sign/factor (ln 2, T, ℏ, summation), and unfalsifiable fitting constant — mark them as "непроверяемый параметр" and fix them.',
  },
  {
    id: 'novelty',
    titleRu: 'Проверка новизны vs известные теоремы',
    titleMn: 'Шинэлэг байдлын шалгалт',
    titleEn: 'Novelty Check vs Known Theorems',
    instructionRu:
      'Честно проверь, не сводится ли текущая формула к переписанному пределу Ландауэра, Карно, Шеннона, Сагавы–Уэды, Марголуса–Левитина, Фурье и т.д. Не выдумывай ссылки: если не уверен в точном источнике, пиши «требует проверки». Сделай нетривиальное уточнение или честно зафиксируй статус.',
    instructionMn:
      'Одоогийн томьёо Ландауэр, Карно, Шеннон, Сагава–Уэда, Марголус–Левитин зэрэг мэдэгдэж буй хуулийн давталт мөн эсэхийг шударгаар шалга. Итгэлгүй эх сурвалжаа «требует проверки» гэж тэмдэглэ.',
    instructionEn:
      'Honestly test whether the current formula merely restates Landauer, Carnot, Shannon, Sagawa–Ueda, Margolus–Levitin, etc. Never fabricate citations — mark uncertain attributions "требует проверки".',
  },
  {
    id: 'experiment',
    titleRu: 'Операциональный эксперимент и фальсификация',
    titleMn: 'Туршилт ба няцаах шалгуур',
    titleEn: 'Operational Experiment & Falsification',
    instructionRu:
      'Предложи конкретный измеримый протокол эксперимента или численного теста: какие величины измеряются, с какой погрешностью, как оцениваются все коэффициенты без подгонки и какой результат однозначно опровергнет гипотезу.',
    instructionMn:
      'Тодорхой хэмжих протокол эсвэл тоон туршилт санал болго: ямар хэмжигдэхүүнийг яаж хэмжих, коэффициентуудыг хэрхэн тооцох, ямар үр дүн таамаглалыг шууд няцаахыг заа.',
    instructionEn:
      'Design a concrete measurable experimental or numerical protocol: exact observables, uncertainty sources, non-fitting parameter extraction, and the unambiguous falsification criterion.',
  },
  {
    id: 'checkpoint_synthesis',
    titleRu: 'Консолидация и отсев тупиковых веток',
    titleMn: 'Нэгтгэл ба мухар салааг цэвэрлэх',
    titleEn: 'Checkpoint Consolidation & Pruning',
    instructionRu:
      'Собери очищенную, улучшенную версию текущей кандидатной модели со всеми исправлениями из прошлых раундов. Явно перечисли: (1) что устояло, (2) что отброшено и почему, (3) 2–3 самых острых нерешённых вопроса для следующего цикла.',
    instructionMn:
      'Өмнөх раундуудын бүх засвартай цэвэршүүлсэн загварыг нэгтгэж: (1) юу тэсэж үлдсэн, (2) юуг хассан, (3) дараагийн мөчлөгийн 2–3 гол асуудлыг бич.',
    instructionEn:
      'Consolidate the cleaned candidate model incorporating every prior fix. Explicitly list: (1) what survived scrutiny, (2) what was discarded and why, (3) the 2–3 sharpest unresolved questions for the next cycle.',
  },
];

export interface DeepResearchRound {
  roundNumber: number;
  lensId: string;
  lensTitle: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  summary: string;
  candidateFormula?: string;
  content: string;
}

export interface DeepResearchSessionRecord {
  id: string;
  ownerId: string;
  title: string;
  prompt: string;
  lang: MarathonLang;
  targetDurationMinutes: number;
  elapsedActiveMs: number;
  status: MarathonStatus;
  currentLensTitle?: string;
  statusMessage?: string;
  roundCount: number;
  maxRounds: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  currentHypothesis?: string;
  currentFormula?: string;
  finalReport?: string;
  rounds: DeepResearchRound[];
}

interface DeepResearchStoreShape {
  version: number;
  sessions: Record<string, DeepResearchSessionRecord>;
}

const STORE_FILENAME = '.server_deep_research_store.json';
const MAX_STORED_SESSIONS = 60;
const MAX_ACTIVE_GLOBAL = 2;
const MAX_ACTIVE_PER_USER = 1;
const DEFAULT_ROUND_COOLDOWN_MS = 25_000;
const MAX_ROUND_TIMEOUT_MS = 300_000;
const MAX_MEMORY_CHARS = 18_000;

export const ALLOWED_DURATIONS_MIN = [15, 30, 60, 120, 240, 360, 720] as const;

let storeCache: DeepResearchStoreShape | null = null;
const activeAbortControllers = new Map<string, AbortController>();
const activeLoopPromises = new Map<string, Promise<void>>();

function loadStore(): DeepResearchStoreShape {
  if (storeCache) return storeCache;
  const loaded = readJsonStore<DeepResearchStoreShape>(STORE_FILENAME, {
    version: 1,
    sessions: {},
  });
  let recoveredRunning = false;
  for (const s of Object.values(loaded.sessions || {})) {
    if (s && s.status === 'running' && !activeLoopPromises.has(s.id)) {
      s.status = 'paused';
      s.statusMessage =
        s.lang === 'en'
          ? 'Paused after server restart — ready to resume from last checkpoint.'
          : s.lang === 'mn'
          ? 'Сервер дахин ачаалсны дараа түр зогссон — үргэлжлүүлж болно.'
          : 'Приостановлено после перезапуска сервера — можно продолжить с последнего раунда.';
      s.updatedAt = new Date().toISOString();
      recoveredRunning = true;
    }
  }
  storeCache = loaded && loaded.sessions ? loaded : { version: 1, sessions: {} };
  if (recoveredRunning) {
    saveStore();
  }
  return storeCache;
}

function saveStore(): void {
  if (!storeCache) return;
  const entries = Object.values(storeCache.sessions);
  if (entries.length > MAX_STORED_SESSIONS) {
    entries
      .filter((s) => s.status !== 'running')
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
      .slice(0, Math.max(0, entries.length - MAX_STORED_SESSIONS))
      .forEach((stale) => {
        delete storeCache!.sessions[stale.id];
      });
  }
  writeJsonStore(STORE_FILENAME, storeCache, { compact: true, throttleBackupMs: 60_000 });
}

function getLensTitle(lens: ResearchLens, lang: MarathonLang): string {
  return lang === 'en' ? lens.titleEn : lang === 'mn' ? lens.titleMn : lens.titleRu;
}

function getLensInstruction(lens: ResearchLens, lang: MarathonLang): string {
  return lang === 'en'
    ? lens.instructionEn
    : lang === 'mn'
    ? lens.instructionMn
    : lens.instructionRu;
}

export function estimateMaxRounds(targetDurationMinutes: number): number {
  const clamped = Math.max(15, Math.min(720, Math.round(targetDurationMinutes)));
  return Math.max(4, Math.min(120, Math.ceil(clamped / 3)));
}

function buildCompactTitle(prompt: string): string {
  const cleaned = prompt.replace(/\s+/g, ' ').trim();
  return cleaned.length > 84 ? `${cleaned.slice(0, 81)}...` : cleaned || 'Deep Research Marathon';
}

function extractFormulaCandidate(text: string): string | undefined {
  const displayMatches = [...text.matchAll(/\$\$([\s\S]{4,400}?)\$\$/g)];
  if (displayMatches.length > 0) {
    return displayMatches[0][1].replace(/\s+/g, ' ').trim().slice(0, 320);
  }
  const bracketMatches = [...text.matchAll(/\\\[([\s\S]{4,400}?)\\\]/g)];
  if (bracketMatches.length > 0) {
    return bracketMatches[0][1].replace(/\s+/g, ' ').trim().slice(0, 320);
  }
  return undefined;
}

function extractSummary(text: string): string {
  const cleaned = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/#+\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 260 ? `${cleaned.slice(0, 257)}...` : cleaned;
}

function buildWorkingMemory(session: DeepResearchSessionRecord): string {
  if (session.rounds.length === 0) {
    return 'Предыдущих раундов пока нет — это первый раунд.';
  }
  const lines: string[] = [];
  if (session.currentFormula) {
    lines.push(`ТЕКУЩАЯ КАНДИДАТНАЯ ФОРМУЛА:\n$$${session.currentFormula}$$`);
  }
  const recent = session.rounds.slice(-4);
  lines.push('КРАТКИЙ ЖУРНАЛ ПОСЛЕДНИХ РАУНДОВ:');
  for (const r of recent) {
    const snippet = r.content.slice(0, 2600);
    lines.push(
      `--- Раунд ${r.roundNumber} (${r.lensTitle}) ---\n${snippet}${r.content.length > 2600 ? '\n[...]' : ''}`
    );
  }
  const older = session.rounds.slice(0, -4);
  if (older.length > 0) {
    const archiveLines = older
      .slice(-20)
      .map((r) => `• Р${r.roundNumber} [${r.lensTitle}]: ${r.summary}`);
    lines.unshift(`АРХИВ РАННИХ РАУНДОВ:\n${archiveLines.join('\n')}`);
  }
  const joined = lines.join('\n\n');
  return joined.length > MAX_MEMORY_CHARS ? joined.slice(-MAX_MEMORY_CHARS) : joined;
}

function getStrictSystemInstruction(lang: MarathonLang): string {
  const langLine =
    lang === 'en'
      ? 'Respond in clear, rigorous English.'
      : lang === 'mn'
      ? 'Хариултаа тодорхой, нарийн монгол хэлээр (MN) бичнэ үү.'
      : 'Отвечай строго, ясно и честно на русском языке.';
  return `Ты — ARCHI в режиме многочасового научного исследования («Учёный» / строгий рецензент).
${langLine}

Обязательные правила:
1. Сначала рамки, система единиц СИ, граничные условия и допущения.
2. Проверка размерностей для каждого нового уравнения и каждой безразмерной Π-комбинации (с явным подсчётом переменных и базовых единиц).
3. Честный статус каждого утверждения: [Факт / теорема], [Вывод при допущениях], или [Гипотеза / кандидатная модель].
4. Не выдумывай источники, авторов, формулы или «доказательства». Если не уверен — пиши «требует проверки».
5. Не используй хайп («революционный закон», «нобелевский прорыв»). Проверяй контрпримеры и предельные случаи.
6. Любой коэффициент без операционального способа измерения помечай как «непроверяемый параметр».
7. Пиши формулы аккуратно в LaTeX ($...$ и $$...$$) и избегай опечаток.
8. Не повторяй дословно прошлые раунды — опирайся на них, находи реальные ошибки и улучшай модель.`;
}

function sanitizePublicSession(s: DeepResearchSessionRecord) {
  const { ownerId: _ownerId, ...rest } = s;
  return rest;
}

export function listDeepResearchSessionsForUser(ownerId: string) {
  const store = loadStore();
  return Object.values(store.sessions)
    .filter((s) => s.ownerId === ownerId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((s) => ({
      id: s.id,
      title: s.title,
      prompt: s.prompt,
      lang: s.lang,
      targetDurationMinutes: s.targetDurationMinutes,
      elapsedActiveMs: s.elapsedActiveMs,
      status: s.status,
      currentLensTitle: s.currentLensTitle,
      statusMessage: s.statusMessage,
      roundCount: s.roundCount,
      maxRounds: s.maxRounds,
      lastError: s.lastError,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      completedAt: s.completedAt,
      currentFormula: s.currentFormula,
      hasFinalReport: Boolean(s.finalReport),
    }));
}

export function getDeepResearchSessionForUser(ownerId: string, sessionId: string) {
  const store = loadStore();
  const s = store.sessions[sessionId];
  if (!s || s.ownerId !== ownerId) return null;
  return sanitizePublicSession(s);
}

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0 || signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      resolve();
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function runSingleRound(
  session: DeepResearchSessionRecord,
  lens: ResearchLens,
  signal: AbortSignal
): Promise<DeepResearchRound> {
  const roundNumber = session.rounds.length + 1;
  const lensTitle = getLensTitle(lens, session.lang);
  const startedAtMs = Date.now();
  const startedAt = new Date(startedAtMs).toISOString();

  const memory = buildWorkingMemory(session);
  const prompt = `ИССЛЕДОВАТЕЛЬСКАЯ ЦЕЛЬ ПОЛЬЗОВАТЕЛЯ:
${session.prompt}

РАУНД ${roundNumber} ИЗ НЕ БОЛЕЕ ${session.maxRounds}.
АКТИВНАЯ ЛИНЗА ПРОВЕРКИ: ${lensTitle}
ЗАДАЧА ЭТОГО РАУНДА:
${getLensInstruction(lens, session.lang)}

НАКОПЛЕННЫЙ КОНТЕКСТ:
${memory}

Выполни глубокий, содержательный, самокритичный разбор именно с позиции этой линзы.`;

  if (signal.aborted) {
    throw new Error('ABORTED');
  }

  const ai = getSharedAIClient();
  const res = await generateContentWithTextFallback({
    ai,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      systemInstruction: getStrictSystemInstruction(session.lang),
      maxOutputTokens: 65_536,
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
    },
    primaryTimeoutMs: MAX_ROUND_TIMEOUT_MS,
    preferFastModel: false,
    operationName: `DeepResearchRound_${roundNumber}_${lens.id}`,
  });

  const text = (res.text || '').trim();
  if (!text) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }

  const completedAtMs = Date.now();
  return {
    roundNumber,
    lensId: lens.id,
    lensTitle,
    startedAt,
    completedAt: new Date(completedAtMs).toISOString(),
    durationMs: completedAtMs - startedAtMs,
    summary: extractSummary(text),
    candidateFormula: extractFormulaCandidate(text),
    content: text,
  };
}

export async function synthesizeDeepResearchReport(
  ownerId: string,
  sessionId: string
): Promise<{ ok: boolean; status?: number; error?: string; session?: ReturnType<typeof sanitizePublicSession> }> {
  const store = loadStore();
  const session = store.sessions[sessionId];
  if (!session || session.ownerId !== ownerId) {
    return { ok: false, status: 404, error: 'Сессия не найдена.' };
  }
  if (session.rounds.length === 0) {
    return { ok: false, status: 400, error: 'Нет завершённых раундов для синтеза отчёта.' };
  }
  if (!isAiConfigured()) {
    return { ok: false, status: 503, error: 'Сервер ИИ не настроен.' };
  }

  const journalDigest = session.rounds
    .map(
      (r) =>
        `### Раунд ${r.roundNumber}: ${r.lensTitle}\n${r.content.slice(0, 3200)}${
          r.content.length > 3200 ? '\n[...]' : ''
        }`
    )
    .join('\n\n')
    .slice(-48_000);

  const synthesisPrompt = `Составь чистовой, строгий итоговый научный отчёт по результатам ${session.rounds.length} раундов исследования.

ИСХОДНАЯ ЗАДАЧА:
${session.prompt}

ЖУРНАЛ РАУНДОВ:
${journalDigest}

Обязательная структура итога:
1. Короткий вердикт (что реально удалось доказать, а что осталось гипотезой).
2. Постановка, система единиц СИ и явные допущения.
3. Итоговая кандидатная формула/модель с проверкой размерностей и шагами вывода (с метками [Факт / теорема], [Вывод при допущениях], [Гипотеза / кандидатная модель]).
4. Предельные случаи, контрпримеры и сравнение с известными законами (неуверенные ссылки — «требует проверки»).
5. План проверяемого эксперимента и критерий фальсификации.
6. Честный список слабых мест и что именно нужно проверить дальше.`;

  const ai = getSharedAIClient();
  const res = await generateContentWithTextFallback({
    ai,
    contents: [{ role: 'user', parts: [{ text: synthesisPrompt }] }],
    config: {
      systemInstruction: getStrictSystemInstruction(session.lang),
      maxOutputTokens: 65_536,
      thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
    },
    primaryTimeoutMs: MAX_ROUND_TIMEOUT_MS,
    preferFastModel: false,
    operationName: `DeepResearchSynthesis_${session.id}`,
  });

  const report = (res.text || '').trim();
  if (!report) {
    return { ok: false, status: 502, error: 'Не удалось сформировать итоговый отчёт.' };
  }

  session.finalReport = report;
  const formula = extractFormulaCandidate(report);
  if (formula) session.currentFormula = formula;
  session.updatedAt = new Date().toISOString();
  saveStore();
  return { ok: true, session: sanitizePublicSession(session) };
}

function launchMarathonLoop(sessionId: string): void {
  if (activeLoopPromises.has(sessionId)) return;
  const controller = new AbortController();
  activeAbortControllers.set(sessionId, controller);

  const task = (async () => {
    const store = loadStore();
    const session = store.sessions[sessionId];
    if (!session) return;

    const targetMs = session.targetDurationMinutes * 60_000;
    let consecutiveErrors = 0;

    try {
      while (!controller.signal.aborted) {
        if (session.status !== 'running') break;
        if (session.elapsedActiveMs >= targetMs || session.rounds.length >= session.maxRounds) {
          session.status = 'completed';
          session.completedAt = new Date().toISOString();
          session.currentLensTitle = undefined;
          session.statusMessage =
            session.lang === 'en'
              ? 'Research horizon completed — synthesizing final report.'
              : session.lang === 'mn'
              ? 'Судалгааны хугацаа дууслаа — эцсийн тайлан нэгтгэж байна.'
              : 'Заданное время исследования завершено — формируется итоговый отчёт.';
          session.updatedAt = new Date().toISOString();
          saveStore();

          if (!session.finalReport && session.rounds.length > 0 && isAiConfigured()) {
            try {
              await synthesizeDeepResearchReport(session.ownerId, session.id);
            } catch (synthErr: any) {
              session.lastError = sanitizeLogMessage(synthErr?.message || String(synthErr));
              saveStore();
            }
          }
          break;
        }

        const lens = RESEARCH_LENSES[session.rounds.length % RESEARCH_LENSES.length];
        session.currentLensTitle = getLensTitle(lens, session.lang);
        session.statusMessage =
          session.lang === 'en'
            ? `Running round ${session.rounds.length + 1}: ${session.currentLensTitle}`
            : session.lang === 'mn'
            ? `Раунд ${session.rounds.length + 1} явагдаж байна: ${session.currentLensTitle}`
            : `Раунд ${session.rounds.length + 1}: ${session.currentLensTitle}`;
        session.updatedAt = new Date().toISOString();
        saveStore();

        const roundStartWall = Date.now();
        try {
          const round = await runSingleRound(session, lens, controller.signal);
          if (controller.signal.aborted || session.status !== 'running') {
            break;
          }
          consecutiveErrors = 0;
          session.rounds.push(round);
          session.roundCount = session.rounds.length;
          session.elapsedActiveMs += Date.now() - roundStartWall;
          if (round.candidateFormula) {
            session.currentFormula = round.candidateFormula;
          }
          session.lastError = undefined;
          session.statusMessage =
            session.lang === 'en'
              ? `Round ${round.roundNumber} complete — cooling down before next check.`
              : session.lang === 'mn'
              ? `Раунд ${round.roundNumber} дууслаа — дараагийн шалгалт эхэлнэ.`
              : `Раунд ${round.roundNumber} завершён — пауза перед следующим циклом.`;
          session.updatedAt = new Date().toISOString();
          saveStore();

          if (session.elapsedActiveMs < targetMs && session.rounds.length < session.maxRounds) {
            const cooldownStart = Date.now();
            await sleepAbortable(DEFAULT_ROUND_COOLDOWN_MS, controller.signal);
            if (!controller.signal.aborted && session.status === 'running') {
              session.elapsedActiveMs += Date.now() - cooldownStart;
              session.updatedAt = new Date().toISOString();
              saveStore();
            }
          }
        } catch (err: any) {
          if (controller.signal.aborted || session.status !== 'running') {
            break;
          }
          consecutiveErrors += 1;
          const msg = sanitizeLogMessage(err?.message || String(err));
          const isRateLimit = /429|rate|quota|resource_exhausted/i.test(msg);
          session.lastError = msg.slice(0, 280);
          session.updatedAt = new Date().toISOString();

          if (consecutiveErrors >= 4) {
            session.status = 'paused_error';
            session.currentLensTitle = undefined;
            session.statusMessage =
              session.lang === 'en'
                ? 'Paused due to repeated API errors — resume anytime.'
                : session.lang === 'mn'
                ? 'Давтагдсан алдааны улмаас түр зогслоо — хүссэн үедээ үргэлжлүүлээрэй.'
                : 'Приостановлено из-за повторяющихся ошибок или лимита API — можно продолжить позже.';
            saveStore();
            break;
          }

          const backoffMs = isRateLimit
            ? Math.min(300_000, 45_000 * consecutiveErrors)
            : Math.min(120_000, 20_000 * consecutiveErrors);
          session.statusMessage =
            session.lang === 'en'
              ? `Temporary pause (${Math.round(backoffMs / 1000)}s) after transient error.`
              : session.lang === 'mn'
              ? `Түр саатал (${Math.round(backoffMs / 1000)} сек) — дахин оролдоно.`
              : `Временная пауза (${Math.round(backoffMs / 1000)} с) перед повтором раунда.`;
          saveStore();
          await sleepAbortable(backoffMs, controller.signal);
        }
      }
    } finally {
      activeAbortControllers.delete(sessionId);
      activeLoopPromises.delete(sessionId);
    }
  })();

  activeLoopPromises.set(sessionId, task);
}

export function startDeepResearchSession(params: {
  ownerId: string;
  prompt: string;
  targetDurationMinutes: number;
  lang: MarathonLang;
}): { ok: boolean; status?: number; error?: string; session?: ReturnType<typeof sanitizePublicSession> } {
  if (!isAiConfigured()) {
    return {
      ok: false,
      status: 503,
      error: 'Сервер ИИ сейчас не настроен — невозможно запустить многочасовое исследование.',
    };
  }
  const store = loadStore();
  const runningAll = Object.values(store.sessions).filter((s) => s.status === 'running');
  if (runningAll.filter((s) => s.ownerId === params.ownerId).length >= MAX_ACTIVE_PER_USER) {
    return {
      ok: false,
      status: 429,
      error: 'У вас уже запущена одна активная исследовательская сессия. Поставьте её на паузу или остановите.',
    };
  }
  if (runningAll.length >= MAX_ACTIVE_GLOBAL) {
    return {
      ok: false,
      status: 429,
      error: 'Сейчас достигнут лимит одновременно работающих марафонов на сервере. Попробуйте чуть позже.',
    };
  }

  const nowIso = new Date().toISOString();
  const id = `dr_${crypto.randomBytes(8).toString('hex')}`;
  const duration = ALLOWED_DURATIONS_MIN.includes(params.targetDurationMinutes as any)
    ? params.targetDurationMinutes
    : Math.max(15, Math.min(720, Math.round(params.targetDurationMinutes)));

  const record: DeepResearchSessionRecord = {
    id,
    ownerId: params.ownerId,
    title: buildCompactTitle(params.prompt),
    prompt: params.prompt.trim().slice(0, 8000),
    lang: params.lang,
    targetDurationMinutes: duration,
    elapsedActiveMs: 0,
    status: 'running',
    currentLensTitle: getLensTitle(RESEARCH_LENSES[0], params.lang),
    statusMessage:
      params.lang === 'en'
        ? 'Starting first research cycle...'
        : params.lang === 'mn'
        ? 'Эхний судалгааны мөчлөг эхэлж байна...'
        : 'Запуск первого исследовательского раунда...',
    roundCount: 0,
    maxRounds: estimateMaxRounds(duration),
    createdAt: nowIso,
    updatedAt: nowIso,
    rounds: [],
  };

  store.sessions[id] = record;
  saveStore();
  launchMarathonLoop(id);
  return { ok: true, session: sanitizePublicSession(record) };
}

export function pauseDeepResearchSession(ownerId: string, sessionId: string) {
  const store = loadStore();
  const s = store.sessions[sessionId];
  if (!s || s.ownerId !== ownerId) return null;
  if (s.status === 'running') {
    s.status = 'paused';
    s.currentLensTitle = undefined;
    s.statusMessage =
      s.lang === 'en'
        ? 'Paused by user.'
        : s.lang === 'mn'
        ? 'Хэрэглэгч түр зогсоолоо.'
        : 'Поставлено на паузу.';
    s.updatedAt = new Date().toISOString();
    activeAbortControllers.get(sessionId)?.abort();
    saveStore();
  }
  return sanitizePublicSession(s);
}

export function resumeDeepResearchSession(ownerId: string, sessionId: string) {
  const store = loadStore();
  const s = store.sessions[sessionId];
  if (!s || s.ownerId !== ownerId) {
    return { ok: false, status: 404, error: 'Сессия не найдена.' };
  }
  if (s.status === 'completed' || s.status === 'stopped') {
    return { ok: false, status: 400, error: 'Эта сессия уже завершена.' };
  }
  if (!isAiConfigured()) {
    return { ok: false, status: 503, error: 'Сервер ИИ сейчас не настроен.' };
  }
  const runningAll = Object.values(store.sessions).filter(
    (item) => item.status === 'running' && item.id !== sessionId
  );
  if (runningAll.filter((item) => item.ownerId === ownerId).length >= MAX_ACTIVE_PER_USER) {
    return { ok: false, status: 429, error: 'Сначала поставьте на паузу другую активную сессию.' };
  }
  if (runningAll.length >= MAX_ACTIVE_GLOBAL) {
    return { ok: false, status: 429, error: 'Достигнут общий лимит активных марафонов на сервере.' };
  }
  s.status = 'running';
  s.lastError = undefined;
  s.statusMessage =
    s.lang === 'en'
      ? 'Resuming from last completed round...'
      : s.lang === 'mn'
      ? 'Сүүлийн дууссан раундаас үргэлжлүүлж байна...'
      : 'Продолжение с последнего завершённого раунда...';
  s.updatedAt = new Date().toISOString();
  saveStore();
  launchMarathonLoop(sessionId);
  return { ok: true, session: sanitizePublicSession(s) };
}

export function stopDeepResearchSession(ownerId: string, sessionId: string) {
  const store = loadStore();
  const s = store.sessions[sessionId];
  if (!s || s.ownerId !== ownerId) return null;
  if (s.status !== 'completed') {
    s.status = 'stopped';
    s.currentLensTitle = undefined;
    s.completedAt = new Date().toISOString();
    s.statusMessage =
      s.lang === 'en'
        ? 'Stopped by user.'
        : s.lang === 'mn'
        ? 'Хэрэглэгч зогсоолоо.'
        : 'Остановлено пользователем.';
    s.updatedAt = new Date().toISOString();
    activeAbortControllers.get(sessionId)?.abort();
    saveStore();
  }
  return sanitizePublicSession(s);
}

export function deleteDeepResearchSession(ownerId: string, sessionId: string): boolean {
  const store = loadStore();
  const s = store.sessions[sessionId];
  if (!s || s.ownerId !== ownerId) return false;
  activeAbortControllers.get(sessionId)?.abort();
  delete store.sessions[sessionId];
  saveStore();
  return true;
}

export function formatMarathonAsMarkdown(s: ReturnType<typeof sanitizePublicSession>): string {
  const parts: string[] = [
    `# ${s.title}`,
    `**Режим:** Многочасовое исследование (${s.targetDurationMinutes} мин) · **Раундов:** ${s.roundCount} · **Статус:** ${s.status}`,
  ];
  if (s.currentFormula) {
    parts.push(`## Текущая кандидатная формула\n$$\n${s.currentFormula}\n$$`);
  }
  if (s.finalReport) {
    parts.push(`## Итоговый сводный отчёт\n\n${s.finalReport}`);
  }
  parts.push(`## Журнал исследовательских раундов`);
  for (const r of s.rounds) {
    parts.push(
      `### Раунд ${r.roundNumber} · ${r.lensTitle} (${Math.round(r.durationMs / 1000)} с)\n\n${r.content}`
    );
  }
  return parts.join('\n\n---\n\n');
}
