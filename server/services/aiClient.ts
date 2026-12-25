import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { getGeminiApiKey } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';
import { scrubPiiFromText } from '../utils/minorSafety.ts';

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

export type AiRoutingComplexity = 'trivial' | 'standard' | 'analytical' | 'deep';

export function resolveAiVersionRouting(
  aiVersion: string = 'ultra-3.8',
  deepReasoning: boolean = false,
  codingContext?: {
    isCoding?: boolean;
    isLargeProject?: boolean;
    isScienceLab?: boolean;
    isTheory?: boolean;
    isProof?: boolean;
    isNovelFormula?: boolean;
    complexity?: AiRoutingComplexity;
  }
): AiRoutingConfig {
  const normalized = String(aiVersion || 'ultra-3.8').trim().toLowerCase();
  const isCoding = Boolean(codingContext?.isCoding);
  const isLargeProject = Boolean(codingContext?.isLargeProject);
  const isScienceLab = Boolean(codingContext?.isScienceLab);
  const isTheory = Boolean(codingContext?.isTheory);
  const isProof = Boolean(codingContext?.isProof);
  const isNovelFormula = Boolean(codingContext?.isNovelFormula);
  const complexity = codingContext?.complexity;

  if (normalized.includes('fast') || normalized.includes('lite') || normalized.includes('mini')) {
    return {
      tier: 'fast',
      thinkingLevel: ThinkingLevel.LOW,
      preferFastModel: true,
      primaryTimeoutMs: isLargeProject || isScienceLab || isCoding ? 45_000 : 12_000,
      resilienceTimeoutMs: isLargeProject || isScienceLab || isCoding ? 90_000 : 30_000,
      maxOutputTokens: isLargeProject || isScienceLab || isCoding ? 32_768 : 8192,
      label: 'ARCHI Fast',
    };
  }

  if (isNovelFormula) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.XHIGH,
      preferFastModel: false,
      primaryTimeoutMs: 300_000,
      resilienceTimeoutMs: 420_000,
      maxOutputTokens: 65_536,
      label: 'ARCHI Deep Discovery',
    };
  }

  if (isLargeProject || isScienceLab) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.XHIGH,
      preferFastModel: false,
      primaryTimeoutMs: 180_000,
      resilienceTimeoutMs: 300_000,
      maxOutputTokens: 65_536,
      label: isScienceLab ? 'ARCHI Science Lab Architect' : 'ARCHI Systems Architect',
    };
  }

  if (isCoding || isTheory || isProof) {
    const isMathDerivation = isProof || isTheory;
    return {
      tier: 'deep_reasoning',
      thinkingLevel: deepReasoning || isCoding || isTheory || isProof || complexity === 'deep' ? ThinkingLevel.XHIGH : ThinkingLevel.HIGH,
      preferFastModel: false,
      primaryTimeoutMs: isMathDerivation ? 240_000 : 120_000,
      resilienceTimeoutMs: isMathDerivation ? 360_000 : 240_000,
      maxOutputTokens: 65_536,
      label: isProof ? 'ARCHI Proof Engine' : isTheory ? 'ARCHI Theory Architect' : 'ARCHI Code Engineer',
    };
  }

  if (deepReasoning || complexity === 'deep') {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.XHIGH,
      preferFastModel: false,
      primaryTimeoutMs: 180_000,
      resilienceTimeoutMs: 300_000,
      maxOutputTokens: 32_768,
      label: 'ARCHI Deep System-2',
    };
  }

  if (complexity === 'analytical') {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.HIGH,
      preferFastModel: false,
      primaryTimeoutMs: 55_000,
      resilienceTimeoutMs: 110_000,
      maxOutputTokens: 24_576,
      label: 'ARCHI Analytical',
    };
  }

  if (complexity === 'trivial') {
    return {
      tier: 'balanced',
      thinkingLevel: ThinkingLevel.LOW,
      preferFastModel: false,
      primaryTimeoutMs: 12_000,
      resilienceTimeoutMs: 30_000,
      maxOutputTokens: 8_192,
      label: 'ARCHI Core',
    };
  }

  if (normalized.includes('ultra') || normalized.includes('deep') || normalized.includes('hydrogen')) {
    return {
      tier: 'deep_reasoning',
      thinkingLevel: ThinkingLevel.MEDIUM,
      preferFastModel: false,
      primaryTimeoutMs: 30_000,
      resilienceTimeoutMs: 70_000,
      maxOutputTokens: 16_384,
      label: 'ARCHI Core',
    };
  }

  return {
    tier: 'balanced',
    thinkingLevel: ThinkingLevel.MEDIUM,
    preferFastModel: false,
    primaryTimeoutMs: 25_000,
    resilienceTimeoutMs: 55_000,
    maxOutputTokens: 12_288,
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

export function markPrimaryTextModelCooldown(durationMs: number = 300_000): void {
  primaryCooldownUntil = Date.now() + Math.max(10_000, durationMs);
}

export function resetPrimaryTextModelCooldownForTests(): void {
  primaryCooldownUntil = 0;
}

export function sanitizeOutboundAiContents(contents: unknown): any {
  if (typeof contents === 'string') {
    return scrubPiiFromText(contents).sanitized;
  }
  if (Array.isArray(contents)) {
    return contents.map((item) => sanitizeOutboundAiContents(item));
  }
  if (contents && typeof contents === 'object') {
    const obj = contents as Record<string, any>;
    const copy: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (k === 'text' && typeof v === 'string') {
        copy[k] = scrubPiiFromText(v).sanitized;
      } else if (k === 'parts' || k === 'contents') {
        copy[k] = sanitizeOutboundAiContents(v);
      } else {
        copy[k] = v;
      }
    }
    return copy;
  }
  return contents;
}

function sanitizeOutboundAiConfig(config?: Record<string, any>): Record<string, any> | undefined {
  if (!config) return undefined;
  if (config.systemInstruction === undefined) return config;
  return {
    ...config,
    systemInstruction: sanitizeOutboundAiContents(config.systemInstruction),
  };
}

function stripThinkingConfig(
  config?: Record<string, any>,
  options?: { stripTools?: boolean }
): Record<string, any> | undefined {
  if (!config) return undefined;
  const { thinkingConfig: _omit, abortSignal: _abort, ...rest } = config;
  if (options?.stripTools) {
    delete rest.tools;
  }
  if (typeof rest.maxOutputTokens === 'number' && rest.maxOutputTokens > 65_536) {
    rest.maxOutputTokens = 65_536;
  }
  return Object.keys(rest).length > 0 ? rest : undefined;
}

function isTransientUpstreamFailure(err: any): boolean {
  const status = Number(err?.status || err?.statusCode || err?.error?.code || 0);
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    msg.includes('unavailable') ||
    msg.includes('econnreset') ||
    msg.includes('socket hang up') ||
    msg.includes('etimedout')
  );
}

async function generateOnFallbackModel(params: {
  ai: GoogleGenAI;
  contents: any;
  config?: Record<string, any>;
  timeoutMs: number;
}) {
  const runOnce = async (stripTools: boolean) => {
    const cleanConfig = stripThinkingConfig(params.config, { stripTools });
    const abortController = new AbortController();
    const effectiveConfig: Record<string, any> = {
      ...(cleanConfig || {}),
      abortSignal: abortController.signal,
    };
    let timeoutId: NodeJS.Timeout | null = null;
    try {
      return await Promise.race([
        params.ai.models.generateContent({
          model: FALLBACK_TEXT_MODEL,
          contents: params.contents,
          config: effectiveConfig,
        }),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => {
            abortController.abort();
            reject(new Error(`${FALLBACK_TEXT_MODEL}_TIMEOUT_${params.timeoutMs}`));
          }, params.timeoutMs);
        }),
      ]);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  };

  try {
    return await runOnce(false);
  } catch (err: any) {
    const hasTools = Boolean(params.config?.tools);
    const status = Number(err?.status || err?.statusCode || err?.error?.code || 0);
    // If Google Search grounding tools fail due to free-tier quota (429) or unsupported tool config (400), retry without tools
    if (hasTools && (status === 429 || status === 400 || status === 503)) {
      return await runOnce(true);
    }
    // Single quiet internal recovery retry on transient 502/503/504/network hiccups
    if (isTransientUpstreamFailure(err)) {
      await new Promise((r) => setTimeout(r, 350 + Math.floor(Math.random() * 250)));
      return await runOnce(false);
    }
    throw err;
  }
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
  const safeContents = sanitizeOutboundAiContents(params.contents);
  const safeConfig = sanitizeOutboundAiConfig(params.config);
  const preferred = params.preferFastModel ? FALLBACK_TEXT_MODEL : getPreferredTextModel();
  const fallbackTimeoutMs = Math.min(120_000, Math.max(25_000, params.primaryTimeoutMs ?? 25_000));

  if (preferred === FALLBACK_TEXT_MODEL) {
    return await generateOnFallbackModel({
      ai,
      contents: safeContents,
      config: safeConfig,
      timeoutMs: fallbackTimeoutMs,
    });
  }

  const primaryTimeoutMs = params.primaryTimeoutMs ?? 25_000;
  const abortController = new AbortController();
  const primaryConfig: Record<string, any> = {
    ...(safeConfig || {}),
    abortSignal: abortController.signal,
  };
  let timeoutId: NodeJS.Timeout | null = null;
  try {
    return await Promise.race([
      ai.models.generateContent({
        model: PRIMARY_TEXT_MODEL,
        contents: safeContents,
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
    const status = Number(primaryErr?.status || primaryErr?.statusCode || 0);
    if (status === 429 || status === 404 || status === 403) {
      markPrimaryTextModelCooldown(status === 429 || status === 404 ? 120_000 : 60_000);
    }
    const label = params.operationName ? `${params.operationName}: ` : '';
    const reason = status ? `status ${status}` : 'timeout';
    console.info(
      `${label}Primary model (${PRIMARY_TEXT_MODEL}) unavailable (${reason}); switching to ${FALLBACK_TEXT_MODEL}.`
    );
    return await generateOnFallbackModel({
      ai,
      contents: safeContents,
      config: safeConfig,
      timeoutMs: fallbackTimeoutMs,
    });
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export interface StreamTextResult {
  text: string;
  finishReason?: string;
  modelUsed: string;
  partial?: boolean;
}

export async function generateContentStreamWithTextFallback(params: {
  ai?: GoogleGenAI;
  contents: any;
  config?: Record<string, any>;
  primaryTimeoutMs?: number;
  preferFastModel?: boolean;
  operationName?: string;
  abortSignal?: AbortSignal;
  onToken: (chunkText: string) => void;
}): Promise<StreamTextResult> {
  const ai = params.ai || getSharedAIClient();
  const safeContents = sanitizeOutboundAiContents(params.contents);
  const safeConfig = sanitizeOutboundAiConfig(params.config);
  const preferred = params.preferFastModel ? FALLBACK_TEXT_MODEL : getPreferredTextModel();

  const streamSingleModel = async (
    model: string,
    configObj: Record<string, any> | undefined,
    firstChunkTimeoutMs: number
  ): Promise<StreamTextResult> => {
    const localAbort = new AbortController();
    const onParentAbort = () => localAbort.abort();
    if (params.abortSignal) {
      if (params.abortSignal.aborted) {
        throw new Error('CLIENT_ABORTED');
      }
      params.abortSignal.addEventListener('abort', onParentAbort, { once: true });
    }

    let firstChunkTimer: NodeJS.Timeout | null = null;
    let receivedAnyChunk = false;
    let accumulated = '';
    let finishReason: string | undefined;

    try {
      const effectiveConfig: Record<string, any> = {
        ...(configObj || {}),
        abortSignal: localAbort.signal,
      };

      const streamPromise = ai.models.generateContentStream({
        model,
        contents: safeContents,
        config: effectiveConfig,
      });

      const stream = await Promise.race([
        streamPromise,
        new Promise<never>((_, reject) => {
          firstChunkTimer = setTimeout(() => {
            if (!receivedAnyChunk) {
              localAbort.abort();
              reject(new Error(`${model}_STREAM_TIMEOUT_${firstChunkTimeoutMs}`));
            }
          }, firstChunkTimeoutMs);
        }),
      ]);

      for await (const chunk of stream) {
        if (!receivedAnyChunk) {
          receivedAnyChunk = true;
          if (firstChunkTimer) {
            clearTimeout(firstChunkTimer);
            firstChunkTimer = null;
          }
        }
        const delta = chunk?.text;
        if (typeof delta === 'string' && delta.length > 0) {
          accumulated += delta;
          params.onToken(delta);
        }
        const candidateFinish = (chunk as any)?.candidates?.[0]?.finishReason;
        if (candidateFinish) {
          finishReason = candidateFinish;
        }
      }

      return { text: accumulated, finishReason, modelUsed: model, partial: false };
    } catch (err: any) {
      if (accumulated.trim().length > 0) {
        return { text: accumulated, finishReason: 'STREAM_INTERRUPTED', modelUsed: model, partial: true };
      }
      throw err;
    } finally {
      if (firstChunkTimer) clearTimeout(firstChunkTimer);
      if (params.abortSignal) {
        params.abortSignal.removeEventListener('abort', onParentAbort);
      }
    }
  };

  const fallbackTimeoutMs = Math.min(120_000, Math.max(25_000, params.primaryTimeoutMs ?? 25_000));

  const runFallbackStream = async (): Promise<StreamTextResult> => {
    try {
      return await streamSingleModel(
        FALLBACK_TEXT_MODEL,
        stripThinkingConfig(safeConfig),
        fallbackTimeoutMs
      );
    } catch (err: any) {
      const hasTools = Boolean(safeConfig?.tools);
      const status = Number(err?.status || err?.statusCode || err?.error?.code || 0);
      if (hasTools && (status === 429 || status === 400 || status === 503)) {
        return await streamSingleModel(
          FALLBACK_TEXT_MODEL,
          stripThinkingConfig(safeConfig, { stripTools: true }),
          fallbackTimeoutMs
        );
      }
      if (isTransientUpstreamFailure(err)) {
        await new Promise((r) => setTimeout(r, 350 + Math.floor(Math.random() * 250)));
        return await streamSingleModel(
          FALLBACK_TEXT_MODEL,
          stripThinkingConfig(safeConfig),
          fallbackTimeoutMs
        );
      }
      throw err;
    }
  };

  if (preferred === FALLBACK_TEXT_MODEL) {
    return await runFallbackStream();
  }

  const primaryTimeoutMs = params.primaryTimeoutMs ?? 25_000;
  try {
    return await streamSingleModel(PRIMARY_TEXT_MODEL, safeConfig, primaryTimeoutMs);
  } catch (primaryErr: any) {
    if (params.abortSignal?.aborted) {
      throw primaryErr;
    }
    const status = Number(primaryErr?.status || primaryErr?.statusCode || 0);
    if (status === 429 || status === 404 || status === 403) {
      markPrimaryTextModelCooldown(status === 429 || status === 404 ? 120_000 : 60_000);
    }
    const label = params.operationName ? `${params.operationName}: ` : '';
    const reason = status ? `status ${status}` : 'timeout';
    console.info(
      `${label}Primary model (${PRIMARY_TEXT_MODEL}) stream unavailable (${reason}); switching to ${FALLBACK_TEXT_MODEL}.`
    );
    return await runFallbackStream();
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
