import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface HealthSnapshot {
  status: string;
  agentsCount?: number;
  aiConfigured?: boolean;
  safetyStopActive?: boolean;
  rttMs: number;
}

interface ReadySnapshot {
  status: string;
  draining?: boolean;
  storageOk: boolean;
  openBreakers: number;
  totalBreakers: number;
  checkedAt: string;
}

export const SystemObservatoryCard: React.FC = () => {
  const { tr } = useLanguage();
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [ready, setReady] = useState<ReadySnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webGpuAvailable, setWebGpuAvailable] = useState<boolean | null>(null);

  const probe = useCallback(async () => {
    setLoading(true);
    setError(null);
    const t0 = performance.now();
    try {
      const [hRes, rRes] = await Promise.all([
        fetch('/api/health', { cache: 'no-store' }),
        fetch('/api/ready', { cache: 'no-store' }),
      ]);
      const rttMs = Math.max(1, Math.round(performance.now() - t0));

      const hData = await hRes.json();
      setHealth({
        status: String(hData.status ?? (hRes.ok ? 'ok' : 'error')),
        agentsCount: typeof hData.agentsCount === 'number' ? hData.agentsCount : undefined,
        aiConfigured: typeof hData.aiConfigured === 'boolean' ? hData.aiConfigured : undefined,
        safetyStopActive:
          typeof hData.safetyStopActive === 'boolean' ? hData.safetyStopActive : undefined,
        rttMs,
      });

      const rData = await rRes.json();
      const breakersObj =
        rData.circuitBreakers && typeof rData.circuitBreakers === 'object'
          ? (rData.circuitBreakers as Record<string, { state?: string }>)
          : {};
      const breakerVals = Object.values(breakersObj);
      const openBreakers = breakerVals.filter((b) => b && b.state && b.state !== 'closed').length;

      setReady({
        status: String(rData.status ?? (rRes.ok ? 'ready' : 'not_ready')),
        draining: Boolean(rData.draining),
        storageOk: Boolean(rData.storage?.ok),
        openBreakers,
        totalBreakers: breakerVals.length,
        checkedAt: new Date().toLocaleTimeString(),
      });
    } catch {
      setError(
        tr(
          'Не удалось опросить /api/health и /api/ready.',
          '/api/health ба /api/ready шалгаж чадсангүй.',
          'Unable to reach /api/health and /api/ready.'
        )
      );
    } finally {
      setLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    setWebGpuAvailable(typeof navigator !== 'undefined' && 'gpu' in navigator);
    void probe();
  }, [probe]);

  return (
    <section
      id="system-observatory"
      className="p-5 rounded-2xl border border-[#CBD5E1] dark:border-[#2C3340] bg-white dark:bg-[#121418] space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F4F1EA]">
            <Activity className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm sm:text-base font-semibold tracking-tight">
              {tr(
                'Bilimora System Observatory · Живой статус узлов',
                'Bilimora System Observatory · Системийн бодит төлөв',
                'Bilimora System Observatory · Live Node Telemetry'
              )}
            </h3>
          </div>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Прямые ответы /api/health и /api/ready без синтетических данных.',
              'Синтетик тоогүйгээр /api/health ба /api/ready-ийн бодит хариу.',
              'Live probes against /api/health and /api/ready with zero synthetic metrics.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void probe()}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[11px] font-mono text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{tr('Обновить', 'Шинэчлэх', 'Probe')}</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>API / Safety</span>
          </div>
          <div className="text-base font-semibold mt-1 text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
            {health ? `${health.status.toUpperCase()} · ${health.rttMs} ms` : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {health
              ? `Safety stop: ${health.safetyStopActive ? 'ACTIVE' : 'off'} · AI: ${health.aiConfigured ? 'configured' : 'offline'}`
              : tr('Ожидание...', 'Хүлээж байна...', 'Waiting...')}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#64748B]">
            <Database className="w-3.5 h-3.5" />
            <span>Storage / Ready</span>
          </div>
          <div className="text-base font-semibold mt-1 text-[#0F172A] dark:text-[#F4F1EA]">
            {ready ? ready.status.toUpperCase() : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {ready
              ? `Storage: ${ready.storageOk ? 'OK' : 'FAIL'} · Breakers: ${ready.openBreakers}/${ready.totalBreakers} open`
              : tr('Ожидание...', 'Хүлээж байна...', 'Waiting...')}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#64748B]">
            <Activity className="w-3.5 h-3.5" />
            <span>{tr('Каталог агентов', 'Агент каталог', 'Agent Catalog')}</span>
          </div>
          <div className="text-base font-semibold mt-1 text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
            {health?.agentsCount !== undefined ? health.agentsCount : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {tr('Оркестратор + CAS/СИ инструмент', 'Оркестратор + CAS/СИ', 'Orchestrator + CAS/SI tool')}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-[#64748B]">
            <Cpu className="w-3.5 h-3.5" />
            <span>{tr('Графический движок', 'График хөдөлгүүр', 'Render Runtime')}</span>
          </div>
          <div className="text-base font-semibold mt-1 text-[#0F172A] dark:text-[#F4F1EA]">
            {webGpuAvailable === null ? '—' : webGpuAvailable ? 'WebGPU + WebGL2' : 'WebGL2'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {ready ? `${tr('Опрос:', 'Шалгасан:', 'Checked:')} ${ready.checkedAt}` : tr('RenderKernel готов', 'RenderKernel бэлэн', 'RenderKernel active')}
          </div>
        </div>
      </div>
    </section>
  );
};
