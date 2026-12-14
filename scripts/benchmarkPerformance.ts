import fs from 'fs';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { createApiApp } from '../server/app.ts';
import { predictiveEngine } from '../server/predictivePreGenEngine.ts';
import { recordLearningEvent } from '../server/cognitiveService.ts';
import { flushAllPendingStores } from '../server/utils/atomicStore.ts';
import { CircuitBreaker, CircuitBreakerOpenError } from '../server/utils/circuitBreaker.ts';
import {
  getEventLoopLagSnapshot,
  resetObservabilityStateForTests,
} from '../server/utils/observability.ts';

interface LatencyStats {
  count: number;
  okCount: number;
  failCount: number;
  rateLimitedCount?: number;
  serverErrorCount?: number;
  totalMs: number;
  throughputRps: number;
  minMs: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
  avgMs: number;
}

function summarizeLatencies(
  samples: number[],
  totalWallMs: number,
  okCount: number,
  failCount: number,
  extra?: { rateLimitedCount?: number; serverErrorCount?: number }
): LatencyStats {
  const sorted = [...samples].sort((a, b) => a - b);
  const pick = (pct: number) => {
    if (sorted.length === 0) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((pct / 100) * sorted.length) - 1));
    return Number(sorted[idx].toFixed(2));
  };
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    okCount,
    failCount,
    ...(extra?.rateLimitedCount !== undefined ? { rateLimitedCount: extra.rateLimitedCount } : {}),
    ...(extra?.serverErrorCount !== undefined ? { serverErrorCount: extra.serverErrorCount } : {}),
    totalMs: Number(totalWallMs.toFixed(2)),
    throughputRps: Number(((okCount / Math.max(totalWallMs, 1)) * 1000).toFixed(1)),
    minMs: sorted.length ? Number(sorted[0].toFixed(2)) : 0,
    p50Ms: pick(50),
    p95Ms: pick(95),
    maxMs: sorted.length ? Number(sorted[sorted.length - 1].toFixed(2)) : 0,
    avgMs: sorted.length ? Number((sum / sorted.length).toFixed(2)) : 0,
  };
}

async function runConcurrentPool<T>(
  tasks: Array<() => Promise<T>>,
  concurrency: number
): Promise<T[]> {
  const results: T[] = new Array(tasks.length);
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= tasks.length) return;
      results[idx] = await tasks[idx]();
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

function mb(bytes: number): number {
  return Number((bytes / (1024 * 1024)).toFixed(2));
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-bench-'));
  const prevDataDir = process.env.BILIMORA_DATA_DIR;
  const prevSecret = process.env.SERVER_SECRET;
  const prevNodeEnv = process.env.NODE_ENV;

  process.env.BILIMORA_DATA_DIR = tempDir;
  process.env.SERVER_SECRET = 'bilimora_benchmark_ephemeral_secret_key_min_32_bytes_ok';
  process.env.NODE_ENV = 'development';
  resetObservabilityStateForTests();

  const app = createApiApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });

  try {
    const port = (server.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;
    const memStart = process.memoryUsage();

    // =========================================================================
    // PART A: Phase 2 Baseline Comparisons (exact same workloads for 1:1 diff)
    // =========================================================================

    // 1. Health endpoint concurrency benchmark (120 requests @ 30 concurrency)
    const healthTasks = Array.from({ length: 120 }, (_, i) => async () => {
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { 'x-forwarded-for': `10.0.1.${(i % 40) + 1}` },
      });
      await res.json();
      return { ok: res.ok, ms: performance.now() - t0 };
    });
    const healthStart = performance.now();
    const healthRes = await runConcurrentPool(healthTasks, 30);
    const healthWall = performance.now() - healthStart;
    const healthStats = summarizeLatencies(
      healthRes.map((r) => r.ms),
      healthWall,
      healthRes.filter((r) => r.ok).length,
      healthRes.filter((r) => !r.ok).length
    );

    // 2. Mental Simulation Engine benchmark (90 requests @ 30 concurrency)
    const simPayloads = [
      { scenarioId: 'pendulum_period', inputs: { length: 4.0, mass: 1.5, gravity: 9.81 } },
      { scenarioId: 'kepler_third_law', inputs: { semiMajorAxis: 4.0, starMass: 1.0 } },
      { scenarioId: 'gauss_summation', inputs: { n: 100 } },
      { scenarioId: 'ideal_gas_law', inputs: { volume: 0.1, temperature: 450, moles: 10 } },
      { scenarioId: 'binary_search_steps', inputs: { arraySize: 65536 } },
      { scenarioId: 'feedback_loop_stability', inputs: { feedbackGain: 1.5, delayTime: 0.8 } },
    ];
    const simTasks = Array.from({ length: 90 }, (_, i) => async () => {
      const payload = simPayloads[i % simPayloads.length];
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/simulation/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': `10.0.2.${(i % 40) + 1}`,
        },
        body: JSON.stringify(payload),
      });
      await res.json();
      return { ok: res.ok, ms: performance.now() - t0 };
    });
    const simStart = performance.now();
    const simRes = await runConcurrentPool(simTasks, 30);
    const simWall = performance.now() - simStart;
    const simStats = summarizeLatencies(
      simRes.map((r) => r.ms),
      simWall,
      simRes.filter((r) => r.ok).length,
      simRes.filter((r) => !r.ok).length
    );

    // 3. Predictive Pre-Gen Engine L1 & L2 HTTP resolution (24 requests @ 8 concurrency)
    predictiveEngine.getStats();
    const predictiveQueries = [
      'В чем суть второго закона Ньютона и какая формула?',
      'Как решить квадратное уравнение через дискриминант?',
      'что такое второй закон ньютона',
      'формула корней квадратного уравнения',
    ];
    const predTasks = Array.from({ length: 24 }, (_, i) => async () => {
      const query = predictiveQueries[i % predictiveQueries.length];
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/predictive/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': `10.0.3.${(i % 24) + 1}`,
        },
        body: JSON.stringify({ query }),
      });
      const body = (await res.json()) as { source?: string };
      return {
        ok: res.ok && (body.source === 'L1_EXACT_CACHE' || body.source === 'L2_SEMANTIC_PREGEN'),
        ms: performance.now() - t0,
      };
    });
    const predStart = performance.now();
    const predRes = await runConcurrentPool(predTasks, 8);
    const predWall = performance.now() - predStart;
    const predStats = summarizeLatencies(
      predRes.map((r) => r.ms),
      predWall,
      predRes.filter((r) => r.ok).length,
      predRes.filter((r) => !r.ok).length
    );

    // 4. Scrypt Auth Registration (20 distinct users @ 5 concurrency)
    const authTasks = Array.from({ length: 20 }, (_, i) => async () => {
      const email = `bench_${i}@bilimora.local`;
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': `10.0.4.${i + 1}`,
        },
        body: JSON.stringify({
          email,
          password: `StrongBenchPass!${i}`,
          name: `Bench User ${i}`,
          mode: 'register',
        }),
      });
      const body = (await res.json()) as { token?: string };
      return {
        ok: res.ok && Boolean(body.token),
        token: body.token || '',
        index: i,
        ms: performance.now() - t0,
      };
    });
    const authStart = performance.now();
    const authRes = await runConcurrentPool(authTasks, 5);
    const authWall = performance.now() - authStart;
    const authStats = summarizeLatencies(
      authRes.map((r) => r.ms),
      authWall,
      authRes.filter((r) => r.ok).length,
      authRes.filter((r) => !r.ok).length
    );

    // 5. Universal Thinking Engine + AtomicStore persistence over HTTP (20 distinct users @ 10 concurrency)
    const thinkingTasks = authRes.map((u) => async () => {
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/thinking/loop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${u.token}`,
          'x-forwarded-for': `10.0.5.${u.index + 1}`,
        },
        body: JSON.stringify({
          taskTitle: `Bench invariant check #${u.index}`,
          modality: 'systems',
          studentReasoning:
            'Если увеличить обратную связь в системе на 20% при сохранении пропускной способности узла, очередь начнёт расти нелинейно из-за закона Литтла и задержек синхронизации.',
          hintsUsed: 0,
          isSelfSolved: true,
          reflection: {
            reasoningTrace: 'Анализ обратной связи через закон Литтла и граничные условия пропускной способности.',
            chosenStrategy: 'Системный анализ контура и инвариантов',
            confidenceScore: 85,
            reflectionNotes: 'Проверен инвариант пропускной способности и граничные условия нагрузки.',
          },
        }),
      });
      await res.json();
      return { ok: res.ok, ms: performance.now() - t0 };
    });
    const thinkStart = performance.now();
    const thinkRes = await runConcurrentPool(thinkingTasks, 10);
    const thinkWall = performance.now() - thinkStart;
    const thinkStats = summarizeLatencies(
      thinkRes.map((r) => r.ms),
      thinkWall,
      thinkRes.filter((r) => r.ok).length,
      thinkRes.filter((r) => !r.ok).length
    );

    // 6. Direct Multi-User AtomicStore write benchmark (40 cognitive event writes across 20 users)
    const storeSamples: number[] = [];
    const storeWallStart = performance.now();
    for (let i = 0; i < 40; i++) {
      const t0 = performance.now();
      recordLearningEvent({
        userId: `store_bench_${i % 20}@bilimora.local`,
        subject: 'Physics',
        topic: `Dynamics Topic ${i % 5}`,
        eventType: 'self_attempt',
        hasStudentAttempt: true,
      });
      storeSamples.push(performance.now() - t0);
    }
    const storeWall = performance.now() - storeWallStart;
    const storeStats = summarizeLatencies(storeSamples, storeWall, 40, 0);

    // =========================================================================
    // PART B: Phase 3 Load, Stress, Overload, and Soak / Memory Leak Tests
    // =========================================================================

    // 7. Load Test: 300 mixed realistic HTTP operations @ 100 concurrent virtual users
    const loadTasks = Array.from({ length: 300 }, (_, i) => async () => {
      const t0 = performance.now();
      const clientIp = `10.10.${Math.floor(i / 250)}.${(i % 250) + 1}`;
      const op = i % 4;
      let res: globalThis.Response;
      if (op === 0) {
        res = await fetch(`${baseUrl}/api/ready`, { headers: { 'x-forwarded-for': clientIp } });
      } else if (op === 1) {
        res = await fetch(`${baseUrl}/api/simulation/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': clientIp },
          body: JSON.stringify(simPayloads[i % simPayloads.length]),
        });
      } else if (op === 2) {
        res = await fetch(`${baseUrl}/api/predictive/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': clientIp },
          body: JSON.stringify({ query: predictiveQueries[i % predictiveQueries.length] }),
        });
      } else {
        const user = authRes[i % authRes.length];
        res = await fetch(`${baseUrl}/api/thinking/loop`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user.token}`,
            'x-forwarded-for': clientIp,
          },
          body: JSON.stringify({
            taskTitle: `Load invariant #${i}`,
            modality: 'logical',
            studentReasoning:
              'Индуктивный переход выполняется от базового случая n=1 к n=k+1 при сохранении инварианта разности.',
            hintsUsed: 0,
            isSelfSolved: true,
          }),
        });
      }
      await res.arrayBuffer();
      return { ok: res.ok, status: res.status, ms: performance.now() - t0 };
    });
    const loadStart = performance.now();
    const loadRes = await runConcurrentPool(loadTasks, 100);
    const loadWall = performance.now() - loadStart;
    const loadStats = summarizeLatencies(
      loadRes.map((r) => r.ms),
      loadWall,
      loadRes.filter((r) => r.ok).length,
      loadRes.filter((r) => !r.ok).length,
      {
        rateLimitedCount: loadRes.filter((r) => r.status === 429).length,
        serverErrorCount: loadRes.filter((r) => r.status >= 500).length,
      }
    );

    // 8. Stress Spike Test: 500 requests @ 250 concurrency across simulation + readiness
    const stressTasks = Array.from({ length: 500 }, (_, i) => async () => {
      const t0 = performance.now();
      const clientIp = `10.20.${Math.floor(i / 250)}.${(i % 250) + 1}`;
      const res = await fetch(`${baseUrl}/api/simulation/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': clientIp },
        body: JSON.stringify(simPayloads[i % simPayloads.length]),
      });
      await res.arrayBuffer();
      return { ok: res.ok, status: res.status, ms: performance.now() - t0 };
    });
    const stressStart = performance.now();
    const stressRes = await runConcurrentPool(stressTasks, 250);
    const stressWall = performance.now() - stressStart;
    const stressStats = summarizeLatencies(
      stressRes.map((r) => r.ms),
      stressWall,
      stressRes.filter((r) => r.ok).length,
      stressRes.filter((r) => !r.ok).length,
      {
        rateLimitedCount: stressRes.filter((r) => r.status === 429).length,
        serverErrorCount: stressRes.filter((r) => r.status >= 500).length,
      }
    );

    // 9. Overload Throttling & Circuit Breaker Verification
    // 9a. Single abusive IP bursts > 320 requests -> expects clean HTTP 429 throttle, zero 5xx
    const abusiveIp = '198.51.100.77';
    const floodTasks = Array.from({ length: 330 }, () => async () => {
      const t0 = performance.now();
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { 'x-forwarded-for': abusiveIp },
      });
      await res.arrayBuffer();
      return { status: res.status, ms: performance.now() - t0 };
    });
    const floodRes = await runConcurrentPool(floodTasks, 50);
    const floodAllowed = floodRes.filter((r) => r.status === 200).length;
    const floodRateLimited = floodRes.filter((r) => r.status === 429).length;
    const flood5xx = floodRes.filter((r) => r.status >= 500).length;

    // 9b. CircuitBreaker fail-fast under overload
    const benchBreaker = new CircuitBreaker({ name: 'bench-overload', failureThreshold: 3, resetTimeoutMs: 5000 });
    for (let i = 0; i < 3; i++) {
      await benchBreaker.execute(async () => {
        throw new Error('Simulated AI timeout');
      }).catch(() => {});
    }
    let fastFailOpenCount = 0;
    const cbStart = performance.now();
    for (let i = 0; i < 50; i++) {
      await benchBreaker
        .execute(async () => 'never')
        .catch((err) => {
          if (err instanceof CircuitBreakerOpenError) fastFailOpenCount += 1;
        });
    }
    const cb50RejectsMs = Number((performance.now() - cbStart).toFixed(2));

    // 10. Soak & Memory Leak Check: 5 sustained waves x 100 requests (including unauthenticated session probes)
    const soakWaves: Array<{ wave: number; rssMb: number; heapUsedMb: number; okCount: number; p95Ms: number }> = [];
    for (let wave = 1; wave <= 5; wave++) {
      const waveTasks = Array.from({ length: 100 }, (_, i) => async () => {
        const t0 = performance.now();
        const clientIp = `10.30.${wave}.${(i % 100) + 1}`;
        const url = i % 2 === 0 ? `${baseUrl}/api/auth/session` : `${baseUrl}/api/user/sync`;
        const res = await fetch(url, { headers: { 'x-forwarded-for': clientIp } });
        await res.arrayBuffer();
        return { ok: res.ok, ms: performance.now() - t0 };
      });
      const wStart = performance.now();
      const wRes = await runConcurrentPool(waveTasks, 50);
      const wStats = summarizeLatencies(
        wRes.map((r) => r.ms),
        performance.now() - wStart,
        wRes.filter((r) => r.ok).length,
        wRes.filter((r) => !r.ok).length
      );
      const mem = process.memoryUsage();
      soakWaves.push({
        wave,
        rssMb: mb(mem.rss),
        heapUsedMb: mb(mem.heapUsed),
        okCount: wStats.okCount,
        p95Ms: wStats.p95Ms,
      });
    }

    const memEnd = process.memoryUsage();
    const eventLoopLagMs = getEventLoopLagSnapshot();

    const report = {
      timestamp: new Date().toISOString(),
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        cpuCount: os.cpus().length,
      },
      baselineComparisonBenchmarks: {
        httpHealthConcurrency30: healthStats,
        mentalSimulationConcurrency30: simStats,
        predictiveCacheL1L2Concurrency8: predStats,
        scryptAuthConcurrency5: authStats,
        thinkingLoopWithAtomicStoreConcurrency10: thinkStats,
        atomicStoreSequentialSyncFsync40Writes: storeStats,
      },
      loadAndStressTests: {
        mixedLoad100Concurrent300Requests: loadStats,
        stressSpike250Concurrent500Requests: stressStats,
        overloadProtection: {
          singleIpBurst330Requests: {
            allowed200: floodAllowed,
            throttled429: floodRateLimited,
            errors5xx: flood5xx,
          },
          circuitBreaker50OpenRejects: {
            fastFailOpenCount,
            totalMs: cb50RejectsMs,
          },
        },
        soakTest5WavesX100Requests: {
          waves: soakWaves,
          heapDeltaWave1ToWave5Mb: Number((soakWaves[4].heapUsedMb - soakWaves[0].heapUsedMb).toFixed(2)),
          rssDeltaWave1ToWave5Mb: Number((soakWaves[4].rssMb - soakWaves[0].rssMb).toFixed(2)),
        },
      },
      eventLoopLagMs,
      memoryMb: {
        before: { rss: mb(memStart.rss), heapUsed: mb(memStart.heapUsed) },
        after: { rss: mb(memEnd.rss), heapUsed: mb(memEnd.heapUsed) },
        deltaHeapUsed: Number((mb(memEnd.heapUsed) - mb(memStart.heapUsed)).toFixed(2)),
      },
    };

    console.log(JSON.stringify(report, null, 2));
  } finally {
    flushAllPendingStores();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    process.env.BILIMORA_DATA_DIR = prevDataDir;
    process.env.SERVER_SECRET = prevSecret;
    process.env.NODE_ENV = prevNodeEnv;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Benchmark failed:', err);
  process.exit(1);
});
