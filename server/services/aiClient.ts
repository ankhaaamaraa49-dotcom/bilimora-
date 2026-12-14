import { GoogleGenAI } from '@google/genai';
import { getGeminiApiKey } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

let sharedAiClient: GoogleGenAI | null = null;
let lastConfiguredKey: string = '';
let sharedTtsClient: GoogleGenAI | null = null;
let lastTtsConfiguredKey: string = '';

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
export const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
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
  return Object.keys(rest).length > 0 ? rest : undefined;
}

export async function generateContentWithTextFallback(params: {
  ai?: GoogleGenAI;
  contents: any;
  config?: Record<string, any>;
  primaryTimeoutMs?: number;
  operationName?: string;
}) {
  const ai = params.ai || getSharedAIClient();
  const preferred = getPreferredTextModel();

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
