import {
  AGENT_DIVISIONS,
  BILIMORA_AGENTS,
  DIVISION_BY_ID,
  resolveAgentConfiguration,
} from '../../src/data/agentsCatalog.ts';
import type { ActiveAgentMeta, BilimoraAgent, TeacherMode } from '../../src/types.ts';
import { getOrCreateProfile, type CognitiveSkillId } from '../cognitiveService.ts';
import {
  handleTeacherChatWithRouting,
  type AnswerDepth,
} from '../geminiService.ts';
import { searchGroundedSources } from '../pedagogyService.ts';
import { getAiTelemetry, recordAiCallMetric } from './aiClient.ts';

export type AgentToolId =
  | 'grounded_discovery_lookup'
  | 'cognitive_profile_context'
  | 'symbolic_formula_check';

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
  delegationDepth?: number;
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
  };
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
  } as Record<AgentToolId, number>,
};

function buildAllowedTools(agent: BilimoraAgent): AgentToolId[] {
  const base: AgentToolId[] = ['symbolic_formula_check'];
  if (agent.divisionId === 'science' || agent.divisionId === 'research' || agent.divisionId === 'verification') {
    base.push('grounded_discovery_lookup');
  }
  if (agent.divisionId === 'cognitive' || agent.divisionId === 'education' || agent.divisionId === 'featured') {
    base.push('cognitive_profile_context');
  }
  return base;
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

  // Balance unclosed $$ block delimiters to keep KaTeX renderer healthy
  const blockDollarCount = (sanitized.match(/\$\$/g) || []).length;
  if (blockDollarCount % 2 !== 0) {
    sanitized += '\n$$';
    warnings.push('Closed unbalanced KaTeX block delimiter');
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
      contract.id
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
    },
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
