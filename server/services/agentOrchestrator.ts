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
}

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
    verificationCertificates?: VerificationCertificate[];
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
  certificates: VerificationCertificate[];
} {
  const sourceText = studentAttempt ? `${message}\n${studentAttempt}` : message;
  const certificates = extractAndVerifyEquationsFromText(sourceText);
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
  context?: { mode?: TeacherMode; studentAttempt?: string; subject?: string }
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
  const directAnswerRegex = /^(?:ответ\s*[:=]|answer\s*[:=]|\s*\d+(?:\.\d+)?\s*(?:м\/с|кг|дж|н|v|m\/s|kg)?\s*$)/im;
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

  // 5. Hallucination Risk Assessment (transparent probabilistic classification)
  let hallucinationRisk: 'low' | 'moderate' | 'unverified' = 'unverified';
  const hasGroundedCitations = /(База знаний|источник|открытие|формула|закон|принцип|размерност|система си|discovery|grounded)/i.test(text);
  if (hasGroundedCitations && katexSyntaxValid) {
    hallucinationRisk = 'low';
  } else if (text.length > 300) {
    hallucinationRisk = 'moderate';
  }

  // 6. Pedagogical Quality Score (0-100)
  let score = 70;
  if (hasGuidingQuestion) score += 15;
  if (katexSyntaxValid) score += 5;
  if (hasDimensionalOrUnitAnalysis) score += 10;
  if (directAnswerRisk) score -= 25;
  if (!katexSyntaxValid) score -= 15;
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
  const mode: TeacherMode = params.mode || 'teacher';
  const { contract } = getAgentContract(params.agentId, params.message, mode);

  // Step 2: Context & Tool Gathering (strictly bounded & controlled)
  stepsExecuted += 1;
  let enrichedSubject = params.subject;

  if (contract.allowedTools.includes('cognitive_profile_context') && params.userKey) {
    const cogNote = buildCognitiveContextSnippet(params.userKey);
    if (cogNote) {
      toolsInvoked.push('cognitive_profile_context');
      stats.activeToolsUsed.cognitive_profile_context += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cogNote}` : cogNote;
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

  let verificationCertificates: VerificationCertificate[] = [];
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

  // Step 4: Output Validation & Symbolic Integrity Check
  stepsExecuted += 1;
  toolsInvoked.push('symbolic_formula_check');
  stats.activeToolsUsed.symbolic_formula_check += 1;
  const validation = validateAgentOutput(result.text);
  const extractedFiles = extractProjectFilesFromMarkdown(validation.text);
  const codeAudit = extractedFiles.length >= 2 ? auditProjectFiles(extractedFiles) : undefined;
  const evaluation = evaluateEducationalResponse(validation.text, {
    mode,
    studentAttempt: params.studentAttempt,
    subject: enrichedSubject,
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
      validationPassed: validation.valid,
      warnings: validation.warnings,
      latencyMs,
      ...(verificationCertificates.length > 0 ? { verificationCertificates } : {}),
    },
    evaluation,
    ...(codeAudit ? { codeAudit } : {}),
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
  const mode: TeacherMode = params.mode || 'teacher';
  const { contract } = getAgentContract(params.agentId, params.message, mode);

  stepsExecuted += 1;
  let enrichedSubject = params.subject;

  if (contract.allowedTools.includes('cognitive_profile_context') && params.userKey) {
    const cogNote = buildCognitiveContextSnippet(params.userKey);
    if (cogNote) {
      toolsInvoked.push('cognitive_profile_context');
      stats.activeToolsUsed.cognitive_profile_context += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cogNote}` : cogNote;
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

  let verificationCertificates: VerificationCertificate[] = [];
  if (contract.allowedTools.includes('cas_si_verifier')) {
    const cas = buildCasVerificationContext(params.message, params.studentAttempt);
    if (cas.certificates.length > 0) {
      verificationCertificates = cas.certificates;
      toolsInvoked.push('cas_si_verifier');
      stats.activeToolsUsed.cas_si_verifier += 1;
      enrichedSubject = enrichedSubject ? `${enrichedSubject} | ${cas.snippet}` : cas.snippet;
    }
  }

  stepsExecuted += 1;
  let streamedRaw = '';
  let result: {
    text: string;
    activeAgent: ActiveAgentMeta;
    source: 'ai' | 'local_knowledge_fallback';
    finishReason?: string;
    truncated?: boolean;
  };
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
        streamedRaw += delta;
        onToken(delta);
      },
    });
    recordAiCallMetric(Date.now() - startMs, true);
  } catch (err) {
    recordAiCallMetric(Date.now() - startMs, false);
    throw err;
  }

  stepsExecuted += 1;
  toolsInvoked.push('symbolic_formula_check');
  stats.activeToolsUsed.symbolic_formula_check += 1;

  const baseText = result.text || streamedRaw;
  const validation = validateAgentOutput(baseText);
  if (validation.text.length > streamedRaw.length && validation.text.startsWith(streamedRaw)) {
    const fixupSuffix = validation.text.slice(streamedRaw.length);
    if (fixupSuffix) onToken(fixupSuffix);
  }

  const extractedFiles = validation.text.includes('```') ? extractProjectFilesFromMarkdown(validation.text) : [];
  const codeAudit = extractedFiles.length >= 2 ? auditProjectFiles(extractedFiles) : undefined;
  const evaluation = evaluateEducationalResponse(validation.text, {
    mode,
    studentAttempt: params.studentAttempt,
    subject: enrichedSubject,
  });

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
      validationPassed: validation.valid,
      warnings: validation.warnings,
      latencyMs,
      ...(verificationCertificates.length > 0 ? { verificationCertificates } : {}),
    },
    evaluation,
    ...(codeAudit ? { codeAudit } : {}),
  };
}

export function getAgentCatalogSummary() {
  return {
    totalAgents: BILIMORA_AGENTS.length,
    totalDivisions: AGENT_DIVISIONS.length,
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
