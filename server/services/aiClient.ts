import { GoogleGenAI } from '@google/genai';
import { getGeminiApiKey } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

let sharedAiClient: GoogleGenAI | null = null;
let lastConfiguredKey: string = '';

export interface AiTelemetrySnapshot {
  configured: boolean;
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

export function recordAiCallMetric(latencyMs: number, ok: boolean): void {
  telemetry.totalCalls += 1;
  if (!ok) telemetry.failedCalls += 1;
  telemetry.totalLatencyMs += Math.max(0, latencyMs);
  telemetry.lastCallAt = new Date().toISOString();
}

export function getAiTelemetry(): AiTelemetrySnapshot {
  return {
    configured: isAiConfigured(),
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
