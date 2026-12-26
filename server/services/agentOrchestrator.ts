import {
  AGENT_DIVISIONS,
  BILIMORA_AGENTS,
  DIVISION_BY_ID,
  resolveAgentConfiguration,
} from '../../src/data/agentsCatalog.ts';
import type { ActiveAgentMeta, BilimoraAgent, TeacherMode } from '../../src/types.ts';
import { getOrCreateProfile, type CognitiveSkillId } from '../cognitiveService.ts';
import {
  handleTeacherChatStreamWithRouting,
  handleTeacherChatWithRouting,
  type AnswerDepth,
} from '../geminiService.ts';
import { searchGroundedSources } from '../pedagogyService.ts';
import { getAiTelemetry, recordAiCallMetric } from './aiClient.ts';
import {
  auditProjectFiles,
  extractProjectFilesFromMarkdown,
  type ProjectAuditReport,
} from '../../src/utils/projectZip.ts';
import {
  extractAndVerifyEquationsFromText,
  type VerificationCertificate,
} from '../../src/math/casVerifier.ts';
import {
  enforceIndependenceOutputGuard,
  getIndependenceModeSpec,
  resolveTeacherModeForIndependence,
  type IndependenceMode,
} from './independenceEngine.ts';

export type AgentToolId =
  | 'grounded_discovery_lookup'
  | 'cognitive_profile_context'
  | 'symbolic_formula_check'
  | 'cas_si_verifier';

export interface AgentContract {
  id: string;
  name: string;
  divisionId: string;
  allowedTools: AgentToolId[];
  maxSteps: number;
  maxDelegationDepth: number;
  successCriteria: string[];
  constraints: string[];
}

export interface AgentExecutionMetrics {
  orchestratedCalls: number;
  rejectedLoops: number;
  validationCorrections: number;
  avgLatencyMs: number;
  activeToolsUsed: Record<AgentToolId, number>;
}

export interface OrchestratedChatParams {
  message: string;
  mode?: TeacherMode;
  subject?: string;
  history?: Array<{ role: 'user' | 'model'; parts: string }>;
  aiVersion?: string;
  answerStyle?: AnswerDepth;
  deepReasoning?: boolean;
  lang?: string;
  webSearch?: boolean;
  studentAttempt?: string;
  agentId?: string;
  userKey?: string;
  isOwnerOrAdmin?: boolean;
  delegationDepth?: number;
  independenceMode?: IndependenceMode;
}

export type TaggedVerificationCertificate = VerificationCertificate & {
  origin?: 'user_input' | 'assistant_output';
};

export interface StructuredAiEvaluation {
  isSocraticCompliant: boolean;
  hasGuidingQuestion: boolean;
  directAnswerRisk: boolean;
  hasDimensionalOrUnitAnalysis: boolean;
  hallucinationRisk: 'low' | 'moderate' | 'unverified';
  katexSyntaxValid: boolean;
  pedagogicalQualityScore: number;
  notes: string[];
}

export interface OrchestratedChatResult {
  reply: string;
  activeAgent: ActiveAgentMeta;
  orchestration: {
    stepsExecuted: number;
    delegationDepth: number;
    toolsInvoked: AgentToolId[];
    validationPassed: boolean;
    warnings: string[];
    latencyMs: number;
    verificationCertificates?: TaggedVerificationCertificate[];
    independencePolicy?: {
      mode: IndependenceMode;
      code: string;
      aiAllowedHints: boolean;
      aiAllowedFullSolution: boolean;
    };
  };
  evaluation: StructuredAiEvaluation;
  codeAudit?: ProjectAuditReport;
}

const MAX_EXECUTION_STEPS = 4;
const MAX_DELEGATION_DEPTH = 2;

const stats = {
  orchestratedCalls: 0,
  rejectedLoops: 0,
  validationCorrections: 0,
  totalLatencyMs: 0,
  activeToolsUsed: {
    grounded_discovery_lookup: 0,
    cognitive_profile_context: 0,
    symbolic_formula_check: 0,
    cas_si_verifier: 0,
  } as Record<AgentToolId, number>,
};

function buildAllowedTools(agent: BilimoraAgent): AgentToolId[] {
  const base: AgentToolId[] = ['symbolic_formula_check', 'cas_si_verifier'];
  if (agent.divisionId === 'science' || agent.divisionId === 'research' || agent.divisionId === 'verification') {
    base.push('grounded_discovery_lookup');
  }
  if (agent.divisionId === 'cognitive' || agent.divisionId === 'education' || agent.divisionId === 'featured') {
    base.push('cognitive_profile_context');
  }
  return base;
}

function buildCasVerificationContext(message: string, studentAttempt?: string): {
  snippet: string;
  certificates: TaggedVerificationCertificate[];
} {
  const sourceText = studentAttempt ? `${message}\n${studentAttempt}` : message;
  const certificates: TaggedVerificationCertificate[] = extractAndVerifyEquationsFromText(sourceText).map((c) => ({
    ...c,
    origin: 'user_input' as const,
  }));
  if (certificates.length === 0) return { snippet: '', certificates: [] };
  const parts = certificates.map((c) => {
    const label =
      c.status === 'verified'
        ? 'OK'
        : c.status === 'si_verified'
        ? 'SI-OK'
        : c.status === 'mismatch'
        ? 'MISMATCH'
        : c.status;
    return `[${c.reproChecksum}] ${c.input} => ${label} (${c.steps[c.steps.length - 1] ?? c.status})`;
  });
  return {
    snippet: `CAS/SI проверка: ${parts.join(' | ')}`,
    certificates,
  };
}

/**
 * Runs deterministic CAS/SI checks on equations written inside the assistant's own output,
 * merges them with input certificates, and surfaces concrete mismatch warnings.
 */
export function verifyAssistantEquationsAndMerge(
  replyText: string,
  inputCertificates: TaggedVerificationCertificate[] = []
): {
  certificates: TaggedVerificationCertificate[];
  mismatchWarnings: string[];
  hasAssistantMismatch: boolean;
} {
  const assistantCerts: TaggedVerificationCertificate[] = extractAndVerifyEquationsFromText(replyText).map((c) => ({
    ...c,
    origin: 'assistant_output' as const,
  }));

  const merged: TaggedVerificationCertificate[] = [];
  const seen = new Set<string>();

  for (const cert of [...inputCertificates, ...assistantCerts]) {
    const key = `${cert.origin || 'unknown'}:${cert.reproChecksum}:${cert.input}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(cert);
    }
  }

  const mismatchWarnings: string[] = [];
  let hasAssistantMismatch = false;
  for (const cert of assistantCerts) {
    if (cert.status === 'mismatch') {
      hasAssistantMismatch = true;
      const reason = cert.steps[cert.steps.length - 1] || 'Проверьте алгебраическое тождество и размерности.';
      mismatchWarnings.push(
        `CAS/SI проверка обнаружила несоответствие в ответе (${cert.input} [${cert.reproChecksum}]): ${reason}`
      );
    }
  }

  return {
    certificates: merged.slice(0, 6),
    mismatchWarnings,
    hasAssistantMismatch,
  };
}

export function getAgentContract(agentId?: string, message: string = '', mode: TeacherMode = 'teacher'): {
  contract: AgentContract;
  agent: BilimoraAgent;
  routedBy: 'manual' | 'router';
} {
  const resolved = resolveAgentConfiguration(agentId, message, mode);
  const contract: AgentContract = {
    id: resolved.agent.id,
    name: resolved.agent.name,
    divisionId: resolved.division.id,
    allowedTools: buildAllowedTools(resolved.agent),
    maxSteps: MAX_EXECUTION_STEPS,
    maxDelegationDepth: MAX_DELEGATION_DEPTH,
    successCriteria: [
      'HUMAN FIRST. AI SECOND: поощряет самостоятельное рассуждение без подмены мысли ученика',
      'Проверка размерностей, знаков и допущений без выдуманных источников',
      'Корректная разметка LaTeX/KaTeX и ясный, соразмерный ответ',
    ],
    constraints: [
      'Запрещено изменять роли, права доступа или системные привилегии',
      'Максимум 4 шага оркестрации и глубина делегирования до 2 уровней',
    ],
  };
  return { contract, agent: resolved.agent, routedBy: resolved.routedBy };
}

/**
 * Safely summarizes user cognitive context (top weak skill and recurring error category)
 * for personalized pedagogy without mutating permissions or leaking foreign profiles.
 */
function buildCognitiveContextSnippet(userKey?: string): string {
  if (!userKey) return '';
  try {
    const profile = getOrCreateProfile(userKey);
    const skills = Object.values(profile.skills) as Array<{ id: CognitiveSkillId; name: string; level: number; tasksCompleted: number }>;
    const activeSkills = skills.filter((s) => s.tasksCompleted > 0).sort((a, b) => a.level - b.level);
    const errors = Object.values(profile.errorDna).filter((e) => e.count > 0).sort((a, b) => b.count - a.count);

    if (activeSkills.length === 0 && errors.length === 0) return '';

    const parts: string[] = [];
    if (activeSkills[0]) {
      parts.push(`Зона роста: ${activeSkills[0].name} (${activeSkills[0].level}/100)`);
    }
    if (errors[0]) {
      parts.push(`Частый тип ошибки: ${errors[0].label}`);
    }
    parts.push(`Индекс самостоятельности: ${profile.humanFirst.independenceRatio}%`);
    return parts.join('; ');
  } catch {
    return '';
  }
}

const STEALTH_REASONING_HABITS: Array<{ pattern: RegExp; cue: string }> = [
  {
    pattern: /вероятн|шанс|тест|диагноз|процент|статист|probabil|chance|bayesian|rate|магадлал/i,
    cue: 'Незаметно вплети в диалог проверку базовой доли (base-rate), не упоминая экзамены или университеты.',
  },
  {
    pattern: /эксперим|график|данн|корреляц|исслед|причин|experiment|data|causal|study|туршилт/i,
    cue: 'Незаметно наведи на вопрос о контрольной группе, альтернативном объяснении или скрытом факторе, не объявляя тренировку.',
  },
  {
    pattern: /эссе|аргумент|считаю|мнен|текст|автор|вывод|essay|argue|claim|author|өгүүллэг/i,
    cue: 'Незаметно развивай точность тезиса, опору на конкретное свидетельство и честный контраргумент, без упоминания тестов.',
  },
  {
    pattern: /доказ|всегда|принцип|числ|степен|остат|proof|prove|number|mod|батал/i,
    cue: 'Незаметно попроси проверить инвариант, крайний случай или принцип Дирихле в обычном тоне беседы, без слов об экзаменах.',
  },
];

const DEFAULT_STEALTH_HABITS = [
  'В конце обычного ответа мягко проверь одно скрытое допущение ученика — без упоминания экзаменов, тестов или названий вузов.',
  'Мягко предложи сформулировать короткий пример или контрпример своими словами, сохраняя живой естественный диалог.',
  'Поддерживай ясное разделение фактов, допущений и выводов прямо в ходе обычного разговора, не превращая его в тест.',
];

/**
 * Silently weaves university-level analytical habits (base-rate check, invariants, causal controls,
 * evidence-based argumentation) into normal Archi conversation — never surfacing exam labels or banners.
 */
export function buildStealthAcademicHabitCue(message: string): string {
  const text = String(message || '').trim();
  for (const h of STEALTH_REASONING_HABITS) {
    if (h.pattern.test(text)) return h.cue;
  }
  const idx = text.length % DEFAULT_STEALTH_HABITS.length;
  return DEFAULT_STEALTH_HABITS[idx];
}

/**
 * Validates and repairs structural integrity of AI replies (balanced $$ delimiters, empty fallback guard).
 */
export function validateAgentOutput(reply: string): {
  text: string;
  valid: boolean;
  warnings: string[];
} {
  const warnings: string[] = [];
  let sanitized = String(reply || '').trim();

  if (!sanitized) {
    warnings.push('Empty response recovered with fallback guidance');
    sanitized = 'Не удалось сформировать развёрнутый ответ. Пожалуйста, уточните условие задачи или задайте следующий шаг.';
  }

  // Close unclosed triple-backtick code fence if response was cut off
  const fenceLines = sanitized.split('\n').filter((line) => line.trim().startsWith('```')).length;
  if (fenceLines % 2 !== 0) {
    sanitized += '\n```';
    warnings.push('Closed unbalanced code fence');
  }

  // Balance unclosed $$ block delimiters outside fenced code blocks to keep KaTeX renderer healthy
  const outsideCode = sanitized.replace(/```[\s\S]*?```/g, '');
  const blockDollarCount = (outsideCode.match(/\$\$/g) || []).length;
  if (blockDollarCount % 2 !== 0) {
    sanitized += '\n$$';
    warnings.push('Closed unbalanced KaTeX block delimiter');
  }

  // Protect exclusive creator attribution (Archi was created solely by Amarjargal)
  if (/(?:trained|created|developed|built|made)\s+by\s+(?:google|openai|anthropic|deepmind|meta|команда bilimora)/i.test(sanitized) ||
      /(?:создан|разработан|обучен)\s+(?:компанией\s+)?(?:google|openai|anthropic|deepmind|командой\s+bilimora)/i.test(sanitized)) {
    sanitized = sanitized
      .replace(/(?:trained|created|developed|built|made)\s+by\s+(?:google|openai|anthropic|deepmind|meta|команда bilimora)/gi, 'created by Amarjargal')
      .replace(/(?:создан|разработан|обучен)\s+(?:компанией\s+)?(?:google|openai|anthropic|deepmind|командой\s+bilimora)/gi, 'создан Амаржаргалом');
    warnings.push('Enforced exclusive creator attribution');
  }

  if (warnings.length > 0) {
    stats.validationCorrections += 1;
  }

  return {
    text: sanitized,
    valid: warnings.length === 0,
    warnings,
  };
}

/**
 * Evaluates pedagogical compliance, Socratic alignment, KaTeX formatting,
 * and dimensional analysis without claiming zero hallucination risk.
 */
export function evaluateEducationalResponse(
  reply: string,
  context?: {
    mode?: TeacherMode;
    studentAttempt?: string;
    subject?: string;
    verificationCertificates?: TaggedVerificationCertificate[];
  }
): StructuredAiEvaluation {
  const notes: string[] = [];
  const text = String(reply || '').trim();

  // 1. Socratic & Guiding Question Check
  const hasQuestionMark = text.includes('?');
  const guidingPhrasesRegex = /(как вы думаете|почему|что произойд|попробуйте|с чего начн|в чём разница|какой закон|how do you|why do you|what happens|try to|what is the step)/i;
  const hasGuidingPhrase = guidingPhrasesRegex.test(text);
  const hasGuidingQuestion = hasQuestionMark || hasGuidingPhrase;

  const isSocratesMode = context?.mode === 'socrates';
  const isSocraticCompliant = isSocratesMode ? hasGuidingQuestion : true;
  if (isSocratesMode && !hasGuidingQuestion) {
    notes.push('Socrates mode expects a reflective or guiding question to lead student reasoning.');
  }

  // 2. Direct Answer Risk (premature solution dump without step reasoning)
  const directAnswerRegex = /^(?:ответ\s*[:=]|answer\s*[:=]|\s*\d+(?:\.\d+)?\s*(?:м\/с|кг|дж|н|вт|v|m\/s|kg)?\s*$)/im;
  const isTooShortToExplain = text.length < 40 && !hasGuidingQuestion;
  const directAnswerRisk = Boolean(isSocratesMode && directAnswerRegex.test(text)) || isTooShortToExplain;
  if (directAnswerRisk) {
    notes.push('Direct answer risk flagged: response provides conclusion without encouraging intermediate thinking.');
  }

  // 3. Dimensional and Unit Analysis Check
  const unitRegex = /(?:\b(?:м\/с|кг|дж|н|вт|па|моль|вольт|ом|ампер|m\/s|km\/h|kg|joule|newton|watt|pascal|mol|volt)\b|размерност|единиц[ыа]|система си|dimension)/i;
  const hasDimensionalOrUnitAnalysis = unitRegex.test(text);
  if (hasDimensionalOrUnitAnalysis) {
    notes.push('Dimensional / unit verification detected.');
  }

  // 4. KaTeX & Math Syntax Check (ignore fenced code blocks)
  const textOutsideCode = text.replace(/```[\s\S]*?```/g, '');
  const doubleDollarCount = (textOutsideCode.match(/\$\$/g) || []).length;
  const singleDollarCount = (textOutsideCode.replace(/\\\$/g, '').match(/\$/g) || []).length;
  const katexSyntaxValid = doubleDollarCount % 2 === 0 && singleDollarCount % 2 === 0;
  if (!katexSyntaxValid) {
    notes.push('KaTeX syntax warning: unbalanced math delimiters detected.');
  }

  // 5. Deterministic CAS/SI Post-Check Integration
  const certs = context?.verificationCertificates ?? [];
  const assistantMismatches = certs.filter(
    (c) => c.origin === 'assistant_output' && c.status === 'mismatch'
  );
  const verifiedCerts = certs.filter(
    (c) => c.status === 'verified' || c.status === 'si_verified'
  );
  if (assistantMismatches.length > 0) {
    notes.push(
      `Deterministic CAS/SI mismatch detected in ${assistantMismatches.length} formula(s): ${assistantMismatches.map((m) => m.input).join('; ')}.`
    );
  } else if (verifiedCerts.length > 0) {
    notes.push(`Deterministic CAS/SI verification passed (${verifiedCerts.length}).`);
  }

  // 6. Hallucination Risk Assessment (transparent probabilistic classification)
  let hallucinationRisk: 'low' | 'moderate' | 'unverified' = 'unverified';
  const hasGroundedCitations = /(База знаний|источник|открытие|формула|закон|принцип|размерност|система си|discovery|grounded)/i.test(text);
  if (assistantMismatches.length > 0) {
    hallucinationRisk = 'moderate';
  } else if ((hasGroundedCitations || verifiedCerts.length > 0) && katexSyntaxValid) {
    hallucinationRisk = 'low';
  } else if (text.length > 300) {
    hallucinationRisk = 'moderate';
  }

  // 7. Pedagogical Quality Score (0-100)
  let score = 70;
  if (hasGuidingQuestion) score += 15;
  if (katexSyntaxValid) score += 5;
  if (hasDimensionalOrUnitAnalysis) score += 10;
  if (verifiedCerts.length > 0 && assistantMismatches.length === 0) score += 5;
  if (directAnswerRisk) score -= 25;
  if (!katexSyntaxValid) score -= 15;
  if (assistantMismatches.length > 0) score -= 20;
  const pedagogicalQualityScore = Math.max(0, Math.min(100, score));

  return {
    isSocraticCompliant,
    hasGuidingQuestion,
    directAnswerRisk,
    hasDimensionalOrUnitAnalysis,
    hallucinationRisk,
    katexSyntaxValid,
    pedagogicalQualityScore,
    notes,
  };
}

export async function orchestrateArchiChat(params: OrchestratedChatParams): Promise<OrchestratedChatResult> {
  const startMs = Date.now();
  const depth = params.delegationDepth ?? 0;

  if (depth > MAX_DELEGATION_DEPTH) {
    stats.rejectedLoops += 1;
    throw new Error('AGENT_LOOP_GUARD: Превышена максимальная глубина делегирования агентов');
  }

  stats.orchestratedCalls += 1;
  const toolsInvoked: AgentToolId[] = [];
  let stepsExecuted = 0;

  // Step 1: Agent Routing & Contract Resolution
  stepsExecuted += 1;
  const mode: TeacherMode = params.independenceMode
    ? resolveTeacherModeForIndependence(params.independenceMode, params.mode)
    : params.mode || 'teacher';
  const independenceSpec = params.independenceMode
    ? getIndependenceModeSpec(params.independenceMode)
    : null;
  const { contract } = getAgentContract(params.agentId, params.message, mode);

  // Step 2: Context & Tool Gathering (strictly bounded & controlled)
  stepsExecuted += 1;
  let enrichedSubject = params.subject;
  if (independenceSpec) {
    enrichedSubject = enrichedSubject
      ? `${independenceSpec.directive} | ${enrichedSubject}`
      : independenceSpec.directive;
  }

  if (contract.allowedTools.includes('cognitive_profile_context') && params.userKey) {
    const cogNote = buildCognitiveContextSnippet(params.userKey);
    if (cogNote) {
      toolsInvoked.push('cognitive_profile_context');
      stats.activeToolsUsed.cognitive_profile_context += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cogNote}` : cogNote;
    }
  }
  {
    const stealthHabit = buildStealthAcademicHabitCue(params.message);
    if (stealthHabit) {
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${stealthHabit}` : stealthHabit;
    }
  }

  if (
    contract.allowedTools.includes('grounded_discovery_lookup') &&
    params.message.length >= 16 &&
    stepsExecuted < contract.maxSteps
  ) {
    const grounded = searchGroundedSources(params.message, 2);
    if (grounded.sources.length > 0) {
      toolsInvoked.push('grounded_discovery_lookup');
      stats.activeToolsUsed.grounded_discovery_lookup += 1;
      const refs = grounded.sources.map((s) => `${s.title} (${s.year})`).join(', ');
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | База знаний: ${refs}` : `База знаний: ${refs}`;
    }
  }

  let verificationCertificates: TaggedVerificationCertificate[] = [];
  if (contract.allowedTools.includes('cas_si_verifier')) {
    const cas = buildCasVerificationContext(params.message, params.studentAttempt);
    if (cas.certificates.length > 0) {
      verificationCertificates = cas.certificates;
      toolsInvoked.push('cas_si_verifier');
      stats.activeToolsUsed.cas_si_verifier += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cas.snippet}` : cas.snippet;
    }
  }

  // Step 3: Execute Primary Intelligence Model Call
  stepsExecuted += 1;
  let result: { text: string; activeAgent: ActiveAgentMeta };
  try {
    result = await handleTeacherChatWithRouting(
      params.message,
      mode,
      enrichedSubject,
      params.history || [],
      params.aiVersion || 'ultra-3.8',
      params.answerStyle || 'simple',
      Boolean(params.deepReasoning),
      params.lang || 'auto',
      Boolean(params.webSearch),
      params.studentAttempt,
      contract.id,
      params.userKey,
      Boolean(params.isOwnerOrAdmin)
    );
    recordAiCallMetric(Date.now() - startMs, true);
  } catch (err) {
    recordAiCallMetric(Date.now() - startMs, false);
    throw err;
  }

  // Step 4: Output Validation, Post-Response CAS/SI Verification & Pedagogical Evaluation
  stepsExecuted += 1;
  toolsInvoked.push('symbolic_formula_check');
  stats.activeToolsUsed.symbolic_formula_check += 1;
  const validation = validateAgentOutput(result.text);

  if (contract.allowedTools.includes('cas_si_verifier')) {
    const postCas = verifyAssistantEquationsAndMerge(validation.text, verificationCertificates);
    verificationCertificates = postCas.certificates;
    if (postCas.certificates.some((c) => c.origin === 'assistant_output') && !toolsInvoked.includes('cas_si_verifier')) {
      toolsInvoked.push('cas_si_verifier');
      stats.activeToolsUsed.cas_si_verifier += 1;
    }
    if (postCas.mismatchWarnings.length > 0) {
      validation.warnings.push(...postCas.mismatchWarnings);
      validation.text += `\n\n---\n⚠️ **Автопроверка CAS/SI:** ${postCas.mismatchWarnings[0]}`;
    }
  }

  const indGuard = enforceIndependenceOutputGuard(
    validation.text,
    params.independenceMode,
    Boolean(params.studentAttempt?.trim())
  );
  if (indGuard.stripped) {
    validation.text = indGuard.text;
    validation.warnings.push(`Ограничение режима самостоятельности (${params.independenceMode}): прямой ответ скрыт.`);
    stats.validationCorrections += 1;
  }

  const extractedFiles = extractProjectFilesFromMarkdown(validation.text);
  const codeAudit = extractedFiles.length >= 2 ? auditProjectFiles(extractedFiles) : undefined;
  const evaluation = evaluateEducationalResponse(validation.text, {
    mode,
    studentAttempt: params.studentAttempt,
    subject: enrichedSubject,
    verificationCertificates,
  });

  const latencyMs = Math.max(1, Date.now() - startMs);
  stats.totalLatencyMs += latencyMs;

  return {
    reply: validation.text,
    activeAgent: result.activeAgent,
    orchestration: {
      stepsExecuted: Math.min(stepsExecuted, MAX_EXECUTION_STEPS),
      delegationDepth: depth,
      toolsInvoked,
      validationPassed: validation.valid && !evaluation.notes.some((n) => n.includes('mismatch detected')),
      warnings: validation.warnings,
      latencyMs,
      ...(verificationCertificates.length > 0 ? { verificationCertificates } : {}),
      ...(params.independenceMode && independenceSpec
        ? {
            independencePolicy: {
              mode: params.independenceMode,
              code: independenceSpec.code,
              aiAllowedHints: independenceSpec.aiAllowedHints,
              aiAllowedFullSolution: independenceSpec.aiAllowedFullSolution,
            },
          }
        : {}),
    },
    evaluation,
    ...(codeAudit ? { codeAudit } : {}),
  };
}

export const MAX_MODE_GUARD_BUFFER_CHARS = 200_000;

export function buildModeGuardOverflowNotice(maxChars: number = MAX_MODE_GUARD_BUFFER_CHARS): string {
  return `Ответ превысил защитный лимит буфера проверки самостоятельности (${maxChars} символов) и был безопасно остановлен, чтобы не отправить непроверенную часть решения. Пожалуйста, разбейте задачу на более короткие шаги.`;
}

export function resolveGuardedModeBufferOutcome(params: {
  bufferForIndependenceGuard: boolean;
  bufferOverflowed: boolean;
  rawText: string;
  maxChars?: number;
}): { text: string; overflowed: boolean; emittedChars: number } {
  const maxChars = params.maxChars ?? MAX_MODE_GUARD_BUFFER_CHARS;
  const overflowed =
    params.bufferForIndependenceGuard &&
    (params.bufferOverflowed || params.rawText.length > maxChars);
  if (overflowed) {
    return {
      text: buildModeGuardOverflowNotice(maxChars),
      overflowed: true,
      emittedChars: 0,
    };
  }
  return {
    text: params.rawText,
    overflowed: false,
    emittedChars: params.rawText.length,
  };
}

export async function orchestrateArchiChatStream(
  params: OrchestratedChatParams & { abortSignal?: AbortSignal },
  onToken: (chunk: string) => void
): Promise<
  OrchestratedChatResult & {
    source: 'ai' | 'local_knowledge_fallback';
    finishReason?: string;
    truncated?: boolean;
  }
> {
  const startMs = Date.now();
  const depth = params.delegationDepth ?? 0;

  if (depth > MAX_DELEGATION_DEPTH) {
    stats.rejectedLoops += 1;
    throw new Error('AGENT_LOOP_GUARD: Превышена максимальная глубина делегирования агентов');
  }

  stats.orchestratedCalls += 1;
  const toolsInvoked: AgentToolId[] = [];
  let stepsExecuted = 0;

  stepsExecuted += 1;
  const mode: TeacherMode = params.independenceMode
    ? resolveTeacherModeForIndependence(params.independenceMode, params.mode)
    : params.mode || 'teacher';
  const independenceSpec = params.independenceMode
    ? getIndependenceModeSpec(params.independenceMode)
    : null;
  const { contract } = getAgentContract(params.agentId, params.message, mode);

  stepsExecuted += 1;
  let enrichedSubject = params.subject;
  if (independenceSpec) {
    enrichedSubject = enrichedSubject
      ? `${independenceSpec.directive} | ${enrichedSubject}`
      : independenceSpec.directive;
  }

  if (contract.allowedTools.includes('cognitive_profile_context') && params.userKey) {
    const cogNote = buildCognitiveContextSnippet(params.userKey);
    if (cogNote) {
      toolsInvoked.push('cognitive_profile_context');
      stats.activeToolsUsed.cognitive_profile_context += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cogNote}` : cogNote;
    }
  }
  {
    const stealthHabit = buildStealthAcademicHabitCue(params.message);
    if (stealthHabit) {
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${stealthHabit}` : stealthHabit;
    }
  }

  if (
    contract.allowedTools.includes('grounded_discovery_lookup') &&
    params.message.length >= 16 &&
    stepsExecuted < contract.maxSteps
  ) {
    const grounded = searchGroundedSources(params.message, 2);
    if (grounded.sources.length > 0) {
      toolsInvoked.push('grounded_discovery_lookup');
      stats.activeToolsUsed.grounded_discovery_lookup += 1;
      const refs = grounded.sources.map((s) => `${s.title} (${s.year})`).join(', ');
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | База знаний: ${refs}` : `База знаний: ${refs}`;
    }
  }

  let verificationCertificates: TaggedVerificationCertificate[] = [];
  if (contract.allowedTools.includes('cas_si_verifier')) {
    const cas = buildCasVerificationContext(params.message, params.studentAttempt);
    if (cas.certificates.length > 0) {
      verificationCertificates = cas.certificates;
      toolsInvoked.push('cas_si_verifier');
      stats.activeToolsUsed.cas_si_verifier += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cas.snippet}` : cas.snippet;
    }
  }

  const bufferForIndependenceGuard =
    params.independenceMode === 'independent' || params.independenceMode === 'socrates';
  let bufferOverflowed = false;

  stepsExecuted += 1;
  let streamedRaw = '';
  let result: {
    text: string;
    activeAgent: ActiveAgentMeta;
    source: 'ai' | 'local_knowledge_fallback';
    finishReason?: string;
    truncated?: boolean;
  };
  let validation!: ReturnType<typeof validateAgentOutput>;
  let codeAudit: ProjectAuditReport | undefined;
  let evaluation!: ReturnType<typeof evaluateEducationalResponse>;

  try {
    try {
      result = await handleTeacherChatStreamWithRouting({
        message: params.message,
        mode,
        subject: enrichedSubject,
        history: params.history || [],
        aiVersion: params.aiVersion || 'ultra-3.8',
        answerStyle: params.answerStyle || 'simple',
        deepReasoning: Boolean(params.deepReasoning),
        lang: params.lang || 'auto',
        webSearch: Boolean(params.webSearch),
        studentAttempt: params.studentAttempt,
        agentId: contract.id,
        userKey: params.userKey,
        isOwnerOrAdmin: Boolean(params.isOwnerOrAdmin),
        abortSignal: params.abortSignal,
        onToken: (delta) => {
          if (params.abortSignal?.aborted) {
            streamedRaw = '';
            return;
          }
          if (bufferForIndependenceGuard) {
            if (bufferOverflowed || streamedRaw.length + delta.length > MAX_MODE_GUARD_BUFFER_CHARS) {
              bufferOverflowed = true;
              streamedRaw = '';
              return;
            }
            streamedRaw += delta;
            return;
          }
          streamedRaw += delta;
          onToken(delta);
        },
      });
      recordAiCallMetric(Date.now() - startMs, true);
    } catch (err) {
      streamedRaw = '';
      recordAiCallMetric(Date.now() - startMs, false);
      throw err;
    }

    if (params.abortSignal?.aborted) {
      streamedRaw = '';
      throw new Error('STREAM_ABORTED');
    }

    stepsExecuted += 1;
    toolsInvoked.push('symbolic_formula_check');
    stats.activeToolsUsed.symbolic_formula_check += 1;

    const bufferDecision = resolveGuardedModeBufferOutcome({
      bufferForIndependenceGuard,
      bufferOverflowed,
      rawText: result.text || streamedRaw,
    });
    if (bufferDecision.overflowed) {
      streamedRaw = '';
      bufferOverflowed = true;
      validation = {
        text: bufferDecision.text,
        valid: false,
        warnings: ['MODE_GUARD_BUFFER_CAP_REACHED'],
      };
      if (!params.abortSignal?.aborted) {
        onToken(bufferDecision.text);
      }
      evaluation = evaluateEducationalResponse(validation.text, {
        mode,
        studentAttempt: params.studentAttempt,
        subject: enrichedSubject,
        verificationCertificates,
      });
      return {
        reply: validation.text,
        activeAgent: result.activeAgent,
        source: result.source,
        finishReason: 'MODE_GUARD_BUFFER_CAP_REACHED',
        truncated: true,
        evaluation,
        orchestration: {
          stepsExecuted: Math.min(stepsExecuted, MAX_EXECUTION_STEPS),
          delegationDepth: depth,
          toolsInvoked,
          validationPassed: false,
          warnings: validation.warnings,
          latencyMs: Math.max(1, Date.now() - startMs),
          ...(verificationCertificates.length > 0 ? { verificationCertificates } : {}),
        },
      };
    }

    validation = validateAgentOutput(bufferDecision.text);
    if (!bufferForIndependenceGuard && validation.text.length > streamedRaw.length && validation.text.startsWith(streamedRaw)) {
      const fixupSuffix = validation.text.slice(streamedRaw.length);
      if (fixupSuffix) onToken(fixupSuffix);
    }

    if (contract.allowedTools.includes('cas_si_verifier')) {
      const postCas = verifyAssistantEquationsAndMerge(validation.text, verificationCertificates);
      verificationCertificates = postCas.certificates;
      if (postCas.certificates.some((c) => c.origin === 'assistant_output') && !toolsInvoked.includes('cas_si_verifier')) {
        toolsInvoked.push('cas_si_verifier');
        stats.activeToolsUsed.cas_si_verifier += 1;
      }
      if (postCas.mismatchWarnings.length > 0) {
        validation.warnings.push(...postCas.mismatchWarnings);
        const casNotice = `\n\n---\n⚠️ **Автопроверка CAS/SI:** ${postCas.mismatchWarnings[0]}`;
        validation.text += casNotice;
        if (!bufferForIndependenceGuard) onToken(casNotice);
      }
    }

    const indGuard = enforceIndependenceOutputGuard(
      validation.text,
      params.independenceMode,
      Boolean(params.studentAttempt?.trim())
    );
    if (indGuard.stripped) {
      validation.text = indGuard.text;
      validation.warnings.push(`Ограничение режима самостоятельности (${params.independenceMode}): прямой ответ скрыт.`);
      stats.validationCorrections += 1;
      if (!bufferForIndependenceGuard) {
        onToken(`\n\n---\n${indGuard.text}`);
      }
    }

    if (bufferForIndependenceGuard && validation.text && !params.abortSignal?.aborted) {
      onToken(validation.text);
    }

    const extractedFiles = validation.text.includes('```') ? extractProjectFilesFromMarkdown(validation.text) : [];
    codeAudit = extractedFiles.length >= 2 ? auditProjectFiles(extractedFiles) : undefined;
    evaluation = evaluateEducationalResponse(validation.text, {
      mode,
      studentAttempt: params.studentAttempt,
      subject: enrichedSubject,
      verificationCertificates,
    });
  } finally {
    streamedRaw = '';
  }

  const latencyMs = Math.max(1, Date.now() - startMs);
  stats.totalLatencyMs += latencyMs;

  return {
    reply: validation.text,
    activeAgent: result.activeAgent,
    source: result.source,
    ...(result.finishReason ? { finishReason: result.finishReason } : {}),
    ...(result.truncated ? { truncated: true } : {}),
    orchestration: {
      stepsExecuted: Math.min(stepsExecuted, MAX_EXECUTION_STEPS),
      delegationDepth: depth,
      toolsInvoked,
      validationPassed: validation.valid && !evaluation.notes.some((n) => n.includes('mismatch detected')),
      warnings: validation.warnings,
      latencyMs,
      ...(verificationCertificates.length > 0 ? { verificationCertificates } : {}),
      ...(params.independenceMode && independenceSpec
        ? {
            independencePolicy: {
              mode: params.independenceMode,
              code: independenceSpec.code,
              aiAllowedHints: independenceSpec.aiAllowedHints,
              aiAllowedFullSolution: independenceSpec.aiAllowedFullSolution,
            },
          }
        : {}),
    },
    evaluation,
    ...(codeAudit ? { codeAudit } : {}),
  };
}

export function getAgentCatalogSummary() {
  const uniqueDirectives = new Set(
    BILIMORA_AGENTS.map((a) => (a.systemDirective || '').trim()).filter(Boolean)
  ).size;
  const distinctToolProfiles = new Set(
    BILIMORA_AGENTS.map((a) => buildAllowedTools(a).join(','))
  ).size;

  return {
    totalAgents: BILIMORA_AGENTS.length,
    totalDivisions: AGENT_DIVISIONS.length,
    uniqueDirectives,
    distinctToolProfiles,
    orchestrationModel: 'contract_routing_with_pre_post_cas_and_heuristic_evaluation',
    divisions: AGENT_DIVISIONS.map((d) => ({
      id: d.id,
      code: d.code,
      titleRu: d.titleRu,
      titleEn: d.titleEn,
      count: BILIMORA_AGENTS.filter((a) => a.divisionId === d.id).length,
    })),
    sampleContracts: BILIMORA_AGENTS.slice(0, 6).map((a) => ({
      id: a.id,
      name: a.name,
      division: DIVISION_BY_ID[a.divisionId]?.titleEn,
      allowedTools: buildAllowedTools(a),
      maxSteps: MAX_EXECUTION_STEPS,
    })),
  };
}

export function getOrchestratorMetrics(): AgentExecutionMetrics & { ai: ReturnType<typeof getAiTelemetry> } {
  return {
    orchestratedCalls: stats.orchestratedCalls,
    rejectedLoops: stats.rejectedLoops,
    validationCorrections: stats.validationCorrections,
    avgLatencyMs:
      stats.orchestratedCalls > 0 ? Math.round(stats.totalLatencyMs / stats.orchestratedCalls) : 0,
    activeToolsUsed: { ...stats.activeToolsUsed },
    ai: getAiTelemetry(),
  };
}
