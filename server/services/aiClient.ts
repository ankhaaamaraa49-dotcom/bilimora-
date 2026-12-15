import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getGeminiApiKey } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

let sharedAiClient: GoogleGenAI | null = null;
let lastConfiguredKey: string = '';
let sharedTtsClient: GoogleGenAI | null = null;
let lastTtsConfiguredKey: string = '';

export type AiModelTier = 'deep_reasoning' | 'balanced' | 'fast';

export interface AiRoutingConfig {
  tier: AiModelTier;
  thinkingLevel: ThinkingLevel;
  preferFastModel: boolean;
  primaryTimeoutMs: number;
  resilienceTimeoutMs: number;
  maxOutputTokens: number;
  label: string;
}

export interface AiProviderPort {
  isConfigured(): boolean;
  generateText(params: {
    contents: any;
    config?: Record<string, any>;
    primaryTimeoutMs?: number;
    preferFastModel?: boolean;
    operationName?: string;
  }): Promise<{ text?: string }>;
  getTelemetry(): AiTelemetrySnapshot;
}

export interface AiTelemetrySnapshot {
  configured: boolean;
  preferredModel: string;
  totalCalls: number;
  failedCalls: number;
  lastCallAt: string | null;
  avgLatencyMs: number;
}

const telemetry = {
  totalCalls: 0,
  failedCalls: 0,
  totalLatencyMs: 0,
  lastCallAt: null as string | null,
};

export function resolveAiVersionRouting(
  aiVersion: string = 'ultra-3.8',
  deepReasoning: boolean = false,
  codingContext?: { isCoding?: boolean; isLargeProject?: boolean; isScienceLab?: boolean; isTheory?: boolean }
): AiRoutingConfig {
  const normalized = String(aiVersion || 'ultra-3.8').trim().toLowerCase();
  const isCoding = Boolean(codingContext?.isCoding);
  const isLargeProject = Boolean(codingContext?.isLargeProject);
  const isScienceLab = Boolean(codingContext?.isScienceLab);
  const isTheory = Boolean(codingContext?.isTheory);

  if (normalized.includes('fast') || normalized.includes('lite') || normalized.includes('mini')) {
    return {
      tier: 'fast',
      thinkingLevel: ThinkingLevel.LOW,
      preferFastModel: true,
      primaryTimeoutMs: isLargeProject || isScienceLab ? 35_000 : 12_000,
      resilienceTimeoutMs: isLargeProject || isScienceLab ? 65_000 : 30_000,
      maxOutputTokens: 8192,
      label: 'ARCHI Fast',
    };
  }

  if (isLargeProject || isScienceLab) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.XHIGH,
      preferFastModel: false,
      primaryTimeoutMs: 95_000,
      resilienceTimeoutMs: 165_000,
      maxOutputTokens: 65_536,
      label: isScienceLab ? 'ARCHI Science Lab Architect' : 'ARCHI Systems Architect',
    };
  }

  if (isCoding || isTheory) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: deepReasoning || isTheory ? ThinkingLevel.XHIGH : ThinkingLevel.HIGH,
      preferFastModel: false,
      primaryTimeoutMs: 70_000,
      resilienceTimeoutMs: 135_000,
      maxOutputTokens: 32_768,
      label: isTheory ? 'ARCHI Theory Architect' : 'ARCHI Code Engineer',
    };
  }

  if (deepReasoning || normalized.includes('ultra') || normalized.includes('deep') || normalized.includes('hydrogen')) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: deepReasoning ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
      preferFastModel: false,
      primaryTimeoutMs: deepReasoning ? 28_000 : 18_000,
      resilienceTimeoutMs: deepReasoning ? 60_000 : 45_000,
      maxOutputTokens: deepReasoning ? 16_384 : 8_192,
      label: 'ARCHI Core',
    };
  }

  return {
    tier: 'balanced',
    thinkingLevel: ThinkingLevel.LOW,
    preferFastModel: false,
    primaryTimeoutMs: 16_000,
    resilienceTimeoutMs: 42_000,
    maxOutputTokens: 8_192,
    label: 'ARCHI Balanced',
  };
}

export function isAiConfigured(): boolean {
  return getGeminiApiKey().length > 0;
}

export function getSharedAIClient(): GoogleGenAI {
  const key = getGeminiApiKey();
  if (!sharedAiClient || lastConfiguredKey !== key) {
    lastConfiguredKey = key;
    sharedAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedAiClient;
}

export const PRIMARY_TEXT_MODEL = 'gemini-4-hydrogen';
export const FALLBACK_TEXT_MODEL = 'gemini-3.5-flash-lite';
let primaryCooldownUntil = 0;

export function getPreferredTextModel(): string {
  return Date.now() < primaryCooldownUntil ? FALLBACK_TEXT_MODEL : PRIMARY_TEXT_MODEL;
}

export function markPrimaryTextModelCooldown(durationMs: number = 120_000): void {
  primaryCooldownUntil = Date.now() + Math.max(10_000, durationMs);
}

export function resetPrimaryTextModelCooldownForTests(): void {
  primaryCooldownUntil = 0;
}

function stripThinkingConfig(config?: Record<string, any>): Record<string, any> | undefined {
  if (!config) return undefined;
  const { thinkingConfig: _omit, ...rest } = config;
  if (typeof rest.maxOutputTokens === 'number' && rest.maxOutputTokens > 8192) {
    rest.maxOutputTokens = 8192;
  }
  return Object.keys(rest).length > 0 ? rest : undefined;
}

export async function generateContentWithTextFallback(params: {
  ai?: GoogleGenAI;
  contents: any;
  config?: Record<string, any>;
  primaryTimeoutMs?: number;
  preferFastModel?: boolean;
  operationName?: string;
}) {
  const ai = params.ai || getSharedAIClient();
  const preferred = params.preferFastModel ? FALLBACK_TEXT_MODEL : getPreferredTextModel();

  if (preferred === FALLBACK_TEXT_MODEL) {
    return await ai.models.generateContent({
      model: FALLBACK_TEXT_MODEL,
      contents: params.contents,
      config: stripThinkingConfig(params.config),
    });
  }

  const primaryTimeoutMs = params.primaryTimeoutMs ?? 15_000;
  const abortController = new AbortController();
  const primaryConfig: Record<string, any> = {
    ...(params.config || {}),
    abortSignal: abortController.signal,
  };
  let timeoutId: NodeJS.Timeout | null = null;
  try {
    return await Promise.race([
      ai.models.generateContent({
        model: PRIMARY_TEXT_MODEL,
        contents: params.contents,
        config: primaryConfig,
      }),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          abortController.abort();
          reject(new Error(`${PRIMARY_TEXT_MODEL}_TIMEOUT_${primaryTimeoutMs}`));
        }, primaryTimeoutMs);
      }),
    ]);
  } catch (primaryErr: any) {
    if (timeoutId) clearTimeout(timeoutId);
    markPrimaryTextModelCooldown(120_000);
    const label = params.operationName ? `${params.operationName}: ` : '';
    console.info(
      `${label}Primary model (${PRIMARY_TEXT_MODEL}) unavailable (${primaryErr?.status || primaryErr?.message}); switching to ${FALLBACK_TEXT_MODEL}.`
    );
    return await ai.models.generateContent({
      model: FALLBACK_TEXT_MODEL,
      contents: params.contents,
      config: stripThinkingConfig(params.config),
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export const defaultAiProvider: AiProviderPort = {
  isConfigured: isAiConfigured,
  generateText: (params) => generateContentWithTextFallback(params),
  getTelemetry: () => getAiTelemetry(),
};

export function getSharedTtsAIClient(): GoogleGenAI {
  const key = getGeminiApiKey();
  if (!sharedTtsClient || lastTtsConfiguredKey !== key) {
    lastTtsConfiguredKey = key;
    sharedTtsClient = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedTtsClient;
}

export function recordAiCallMetric(latencyMs: number, ok: boolean): void {
  telemetry.totalCalls += 1;
  if (!ok) telemetry.failedCalls += 1;
  telemetry.totalLatencyMs += Math.max(0, latencyMs);
  telemetry.lastCallAt = new Date().toISOString();
}

export function getAiTelemetry(): AiTelemetrySnapshot {
  return {
    configured: isAiConfigured(),
    preferredModel: getPreferredTextModel() === PRIMARY_TEXT_MODEL ? 'ARCHI Core' : 'ARCHI Fast',
    totalCalls: telemetry.totalCalls,
    failedCalls: telemetry.failedCalls,
    lastCallAt: telemetry.lastCallAt,
    avgLatencyMs:
      telemetry.totalCalls > 0 ? Math.round(telemetry.totalLatencyMs / telemetry.totalCalls) : 0,
  };
}

export function safeJsonParse<T = any>(text: string, fallback: T = null as T): T {
  if (!text) return fallback;
  const stripFences = (input: string) => {
    let cleaned = input.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.replace(/^```json\s*/, '');
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```\s*/, '');
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.replace(/\s*```$/, '');
    }
    return cleaned.trim();
  };

  try {
    return JSON.parse(text) as T;
  } catch {
    try {
      return JSON.parse(stripFences(text)) as T;
    } catch {
      try {
        // eslint-disable-next-line no-control-regex
        const sanitized = text.replace(/[\u0000-\u001F\u007F-\u009F]/g, (ch) => {
          if (ch === '\n') return '\\n';
          if (ch === '\r') return '\\r';
          if (ch === '\t') return '\\t';
          return '';
        });
        return JSON.parse(stripFences(sanitized)) as T;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn('[AI Client] JSON parse fallback used:', sanitizeLogMessage(msg));
        return fallback;
      }
    }
  }
}
