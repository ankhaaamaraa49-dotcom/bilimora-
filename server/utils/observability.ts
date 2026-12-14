import fs from 'fs';
import path from 'path';
import { monitorEventLoopDelay, type IntervalHistogram } from 'node:perf_hooks';
import type { NextFunction, Request, Response } from 'express';
import { getDataDir, isProductionEnv } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

export type LogLevel = 'info' | 'warn' | 'error';

export interface RecordedErrorEvent {
  timestamp: string;
  source: string;
  message: string;
  statusCode?: number;
  path?: string;
}

const MAX_LATENCY_SAMPLES = 500;
const MAX_ERROR_HISTORY = 100;
const startedAtMs = Date.now();

let shuttingDown = false;
let activeRequests = 0;
let totalRequests = 0;
let status2xx = 0;
let status4xx = 0;
let status5xx = 0;
let totalErrorsTracked = 0;

const latencySamples: number[] = [];
const errorHistory: RecordedErrorEvent[] = [];

let elHistogram: IntervalHistogram | null = null;
try {
  elHistogram = monitorEventLoopDelay({ resolution: 20 });
  elHistogram.enable();
} catch {
  elHistogram = null;
}

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function markShuttingDown(value: boolean = true): void {
  shuttingDown = value;
}

export function resetObservabilityStateForTests(): void {
  shuttingDown = false;
  activeRequests = 0;
  totalRequests = 0;
  status2xx = 0;
  status4xx = 0;
  status5xx = 0;
  totalErrorsTracked = 0;
  latencySamples.length = 0;
  errorHistory.length = 0;
  try {
    elHistogram?.reset();
  } catch {
    // Ignore reset errors on older runtimes
  }
}

export function structuredLog(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const safeMeta: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(meta)) {
    safeMeta[key] = typeof val === 'string' ? sanitizeLogMessage(val) : val;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    event: sanitizeLogMessage(event),
    ...safeMeta,
  };

  if (isProductionEnv()) {
    const line = JSON.stringify(entry);
    if (level === 'error') console.error(line);
    else if (level === 'warn') console.warn(line);
    else console.info(line);
    return;
  }

  // Keep local/dev output clean while preserving structured metadata on warnings/errors
  if (level === 'error') {
    console.error(`[${entry.event}]`, JSON.stringify(safeMeta));
  } else if (level === 'warn') {
    console.warn(`[${entry.event}]`, JSON.stringify(safeMeta));
  }
}

export function trackErrorEvent(input: {
  source: string;
  error: unknown;
  statusCode?: number;
  path?: string;
}): void {
  totalErrorsTracked += 1;
  const rawMessage =
    input.error instanceof Error
      ? input.error.message
      : typeof input.error === 'string'
        ? input.error
        : 'Unknown error';
  const cleanMessage = sanitizeLogMessage(rawMessage).slice(0, 300);

  errorHistory.push({
    timestamp: new Date().toISOString(),
    source: input.source,
    message: cleanMessage,
    statusCode: input.statusCode,
    path: input.path,
  });
  if (errorHistory.length > MAX_ERROR_HISTORY) {
    errorHistory.shift();
  }
}

function recordHttpMetric(statusCode: number, durationMs: number): void {
  totalRequests += 1;
  if (statusCode >= 500) status5xx += 1;
  else if (statusCode >= 400) status4xx += 1;
  else status2xx += 1;

  latencySamples.push(Number(durationMs.toFixed(2)));
  if (latencySamples.length > MAX_LATENCY_SAMPLES) {
    latencySamples.shift();
  }
}

export function requestObservabilityMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (shuttingDown && !req.path.endsWith('/health') && !req.path.endsWith('/healthz')) {
    res.setHeader('Connection', 'close');
  }

  activeRequests += 1;
  const start = performance.now();
  let finalized = false;

  const finalize = () => {
    if (finalized) return;
    finalized = true;
    activeRequests = Math.max(0, activeRequests - 1);
    const durationMs = performance.now() - start;
    recordHttpMetric(res.statusCode, durationMs);

    if (res.statusCode >= 500) {
      trackErrorEvent({
        source: 'http',
        error: `HTTP ${res.statusCode} ${req.method} ${req.originalUrl}`,
        statusCode: res.statusCode,
        path: req.path,
      });
      structuredLog('error', 'http.request.5xx', {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      });
    } else if (durationMs > 2500) {
      structuredLog('warn', 'http.request.slow', {
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
      });
    }
  };

  res.on('finish', finalize);
  res.on('close', finalize);
  next();
}

function percentile(sorted: number[], pct: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

export function getEventLoopLagSnapshot(): {
  minMs: number;
  meanMs: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
} {
  if (!elHistogram) {
    return { minMs: 0, meanMs: 0, p50Ms: 0, p95Ms: 0, maxMs: 0 };
  }
  const toMs = (ns: number) => (Number.isFinite(ns) && ns > 0 ? Number((ns / 1e6).toFixed(2)) : 0);
  return {
    minMs: toMs(elHistogram.min),
    meanMs: toMs(elHistogram.mean),
    p50Ms: toMs(elHistogram.percentile(50)),
    p95Ms: toMs(elHistogram.percentile(95)),
    maxMs: toMs(elHistogram.max),
  };
}

export function checkStorageReadiness(): { ok: boolean; dataDir: string; reason?: string } {
  const dataDir = path.resolve(getDataDir());
  try {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
    }
    fs.accessSync(dataDir, fs.constants.R_OK | fs.constants.W_OK);
    return { ok: true, dataDir };
  } catch (err) {
    return {
      ok: false,
      dataDir,
      reason: sanitizeLogMessage(err instanceof Error ? err.message : String(err)),
    };
  }
}

export function getObservabilitySnapshot() {
  const sortedLatencies = [...latencySamples].sort((a, b) => a - b);
  const mem = process.memoryUsage();
  return {
    uptimeSeconds: Math.round((Date.now() - startedAtMs) / 1000),
    shuttingDown,
    requests: {
      active: activeRequests,
      total: totalRequests,
      status2xx,
      status4xx,
      status5xx,
      latencyMs: {
        sampleSize: sortedLatencies.length,
        p50: percentile(sortedLatencies, 50),
        p95: percentile(sortedLatencies, 95),
        max: sortedLatencies.length ? sortedLatencies[sortedLatencies.length - 1] : 0,
      },
    },
    eventLoopLagMs: getEventLoopLagSnapshot(),
    memoryMb: {
      rss: Number((mem.rss / (1024 * 1024)).toFixed(2)),
      heapUsed: Number((mem.heapUsed / (1024 * 1024)).toFixed(2)),
      heapTotal: Number((mem.heapTotal / (1024 * 1024)).toFixed(2)),
      external: Number((mem.external / (1024 * 1024)).toFixed(2)),
    },
    errors: {
      totalTracked: totalErrorsTracked,
      recent: errorHistory.slice(-15),
    },
  };
}
