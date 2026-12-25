import React, { useState, useEffect } from 'react';
import {
  BrainCircuit, Cpu, ShieldCheck, Play, RotateCcw, CheckCircle2,
  Clock, Coins, BarChart2, Search
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { notifyAuthRequired } from '../services/apiClient.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface BenchmarkMetric {
  strategy: 'A_REALTIME_LLM' | 'B_EXACT_CACHE' | 'C_HYBRID_PREGEN';
  totalQueries: number;
  hitsCount: number;
  hitRatePercent: number;
  medianLatencyMs: number;
  p95LatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  avgLatencyMs: number;
  totalTokensConsumed: number;
  totalTokensSaved: number;
  estimatedCostUsd: number;
  semanticRelevanceScorePercent: number;
}

export const PredictivePreGenLab: React.FC = () => {
  const { lang, tr } = useLanguage();
  const [stats, setStats] = useState<{
    totalUnits: number;
    exactCacheKeys: number;
    totalHits: number;
    estimatedTokensSaved: number;
  } | null>(null);

  const defaultSampleQuery = tr(
    'объясни 2 закон ньютона',
    'Ньютоны 2-р хуулийг тайлбарла',
    "explain Newton's 2nd law"
  );
  const [testQuery, setTestQuery] = useState(defaultSampleQuery);
  const [queryResult, setQueryResult] = useState<any | null>(null);
  const [queryLoading, setQueryLoading] = useState(false);

  const [nightlyLoading, setNightlyLoading] = useState(false);
  const [nightlyResult, setNightlyResult] = useState<any | null>(null);

  const [benchmarkLoading, setBenchmarkLoading] = useState(false);
  const [benchmarkMetrics, setBenchmarkMetrics] = useState<BenchmarkMetric[] | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/predictive/stats', { credentials: 'include' });
      if (res.ok) setStats(await res.json());
    } catch {}
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleRunQueryTest = async (queryText?: string) => {
    const q = (queryText || testQuery).trim();
    if (!q) return;
    setQueryLoading(true);
    setQueryResult(null);
    try {
      const res = await fetch('/api/predictive/query', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (res.status === 401) {
        notifyAuthRequired(data?.error);
      }
      setQueryResult(data);
      fetchStats();
    } catch (err: any) {
      setQueryResult({ error: err.message || tr('Ошибка выполнения запроса', 'Хүсэлт гүйцэтгэхэд алдаа гарлаа', 'Query execution failed') });
    } finally {
      setQueryLoading(false);
    }
  };

  const handleRunNightlyWorker = async () => {
    setNightlyLoading(true);
    setNightlyResult(null);
    try {
      const res = await fetch('/api/predictive/run-nightly', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      setNightlyResult(data);
      fetchStats();
    } catch (err: any) {
      setNightlyResult({ error: err.message });
    } finally {
      setNightlyLoading(false);
    }
  };

  const handleRunBenchmark = async () => {
    setBenchmarkLoading(true);
    try {
      const res = await fetch('/api/predictive/benchmark', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (res.status === 401) {
        notifyAuthRequired(data?.error);
      }
      if (data.metrics) setBenchmarkMetrics(data.metrics);
    } catch (err) {
      console.error('Benchmark failed', err);
    } finally {
      setBenchmarkLoading(false);
    }
  };

  const sampleQueries = [
    {
      label: tr('Второй закон Ньютона', 'Ньютоны 2-р хууль', "Newton's Second Law"),
      text: tr(
        'В чем суть второго закона Ньютона и какая формула?',
        'Ньютоны хоёрдугаар хуулийн мөн чанар ба томьёо юу вэ?',
        "What is the essence and formula of Newton's second law?"
      ),
    },
    {
      label: tr('Семантическая вариация', 'Утгын хувилбар', 'Semantic Variation'),
      text: tr(
        'объясни 2 закон ньютона',
        'Ньютоны 2-р хуулийг тайлбарла',
        "explain Newton's 2nd law"
      ),
    },
    {
      label: tr('Квадратное уравнение', 'Квадрат тэгшитгэл', 'Quadratic Equation'),
      text: tr(
        'как находить корни через d = b2 - 4ac',
        'd = b2 - 4ac ашиглан язгуурыг хэрхэн олох вэ',
        'how to find roots using d = b2 - 4ac'
      ),
    },
    {
      label: tr('Закон Ома', 'Омын хууль', "Ohm's Law"),
      text: tr(
        'Сформулируй закон Ома для участка цепи с формулой',
        'Хэлхээний хэсгийн Омын хуулийг томьёотой нь томьёол',
        "State Ohm's law for a circuit segment with formula"
      ),
    },
    {
      label: tr('Новый вопрос (L3)', 'Шинэ асуулт (L3)', 'New Question (L3)'),
      text: tr(
        'Что такое фотоэффект и опыты Столетова?',
        'Фотоэффект ба Столетовын туршилтууд гэж юу вэ?',
        'What is the photoelectric effect and Stoletov’s experiments?'
      ),
    },
  ];

  const msUnit = lang === 'en' ? 'ms' : 'мс';

  return (
    <div className="space-y-8">
      {/* Header Summary Strip */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] mb-1">
            {tr(
              'Предиктивная предгенерация токенов и семантическое кэширование',
              'Токенийн урьдчилсан генераци ба семантик кэшлэлт',
              'Predictive Token Pre-Generation & Semantic Caching'
            )}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            {tr(
              'Предварительная генерация токенов и кэширование',
              'Токеныг урьдчилан үүсгэх ба кэшлэх',
              'Predictive Token Pre-Generation & Caching'
            )}
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] mt-1.5 leading-relaxed">
            {tr(
              'Ускорение отклика с ~2500 мс до < 5 мс через трёхуровневую маршрутизацию: L1 Exact Cache, L2 Cosine Vector Search и L3 Real-Time Архи.',
              'Гурван шатлалт чиглүүлэлтээр хариуг ~2500 мс-аас < 5 мс болгож хурдасгана: L1 Яг кэш, L2 Косинус вектор хайлт, L3 Бодит цагийн Архи.',
              'Accelerating latency from ~2500 ms to < 5 ms via 3-tier routing: L1 Exact Cache, L2 Cosine Vector Search, and L3 Real-Time Archi.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] dark:border-[#262A33] pt-4 lg:pt-0 lg:pl-6">
          <div>
            <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {stats?.totalUnits || 0}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('Единиц', 'Нэгж', 'Units')}
            </div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {stats?.exactCacheKeys || 0}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('L1 ключей', 'L1 түлхүүр', 'L1 Keys')}
            </div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
              {stats?.totalHits || 0}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('Попаданий', 'Оноолт', 'Cache Hits')}
            </div>
          </div>
          <div>
            <div className="font-mono text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              ~{stats?.estimatedTokensSaved || 0}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('Токенов', 'Токен', 'Tokens')}
            </div>
          </div>
        </div>
      </div>

      {/* 3-Tier Architecture Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l border-[#E2E8F0] dark:border-[#262A33] rounded-xl overflow-hidden">
        <div className="p-5 bg-white dark:bg-[#121418] border-r border-b border-[#E2E8F0] dark:border-[#262A33]">
          <div className="flex items-center justify-between font-mono text-xs mb-2">
            <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">L1 Exact Cache</span>
            <span className="text-[#1D4ED8] dark:text-[#3B82F6]">&lt; 1 {msUnit}</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
            {tr(
              'Хэш-таблица точных совпадений и нормализованных формулировок без расхода токенов.',
              'Токен зарцуулахгүйгээр яг таарсан ба стандартчилсан томьёоллын хэш хүснэгт.',
              'Zero-token hash table lookup for exact matches and normalized formulations.'
            )}
          </p>
        </div>

        <div className="p-5 bg-white dark:bg-[#121418] border-r border-b border-[#E2E8F0] dark:border-[#262A33]">
          <div className="flex items-center justify-between font-mono text-xs mb-2">
            <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">L2 Semantic Vector</span>
            <span className="text-[#1D4ED8] dark:text-[#3B82F6]">2–5 {msUnit}</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
            {tr(
              'Косинусное сходство векторов (Cosine Similarity ≥ 0.78) с фильтрацией предметной области.',
              'Салбарын шүүлтүүртэй векторын косинус төстэй байдал (Cosine Similarity ≥ 0.78).',
              'Cosine vector similarity (Cosine Similarity ≥ 0.78) with domain filtering.'
            )}
          </p>
        </div>

        <div className="p-5 bg-white dark:bg-[#121418] border-r border-b border-[#E2E8F0] dark:border-[#262A33]">
          <div className="flex items-center justify-between font-mono text-xs mb-2">
            <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('L3 Real-Time Архи', 'L3 Бодит цагийн Архи', 'L3 Real-Time Archi')}
            </span>
            <span className="text-[#64748B] dark:text-[#848077]">&gt; 1200 {msUnit}</span>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
            {tr(
              'Прямая генерация и автоматическая запись результата в кэш для последующих запросов.',
              'Шууд боловсруулалт хийж дараагийн хүсэлтэд зориулан үр дүнг автоматаар кэшлэнэ.',
              'Live generation with automatic caching of the synthesized unit for future hits.'
            )}
          </p>
        </div>
      </div>

      {/* Interactive Query Tester */}
      <div className="p-6 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-4">
        <div className="flex items-center gap-2 font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
          <Search className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
          <span>{tr('Тестер маршрутизации L1 → L2 → L3', 'Чиглүүлэлтийн шалгагч L1 → L2 → L3', 'L1 → L2 → L3 Routing Tester')}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {sampleQueries.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                setTestQuery(item.text);
                handleRunQueryTest(item.text);
              }}
              className="text-xs px-3 py-1.5 rounded-md bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRunQueryTest()}
            placeholder={tr('Введите вопрос...', 'Асуултаа оруулна уу...', 'Enter a query...')}
            className="flex-1 px-4 py-2.5 bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg text-[#0F172A] dark:text-[#F4F1EA] text-sm focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
          />
          <button
            onClick={() => handleRunQueryTest()}
            disabled={queryLoading}
            className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold text-sm flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
          >
            {queryLoading ? <RotateCcw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>{tr('Проверить', 'Шалгах', 'Test')}</span>
          </button>
        </div>

        {queryResult && (
          <div className="mt-4 p-4 rounded-lg bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#262A33] text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="text-[#64748B] dark:text-[#848077]">{tr('Источник:', 'Эх сурвалж:', 'Source:')}</span>
                <strong className="text-[#1D4ED8] dark:text-[#3B82F6]">{queryResult.source}</strong>
              </div>
              <div className="flex items-center gap-4 text-[#475569] dark:text-[#B8B3A8] tabular-nums">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {queryResult.latencyMs} {msUnit}
                </span>
                <span className="flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5" /> {tr('Токены:', 'Токен:', 'Tokens:')} {queryResult.tokensConsumed}
                  {queryResult.tokensSaved > 0 && ` (−${queryResult.tokensSaved})`}
                </span>
                {queryResult.similarityScore && (
                  <span>Cosine: {(queryResult.similarityScore * 100).toFixed(0)}%</span>
                )}
              </div>
            </div>

            <div className="text-sm leading-relaxed text-[#0F172A] dark:text-[#F4F1EA]">
              <ScientificMarkdown content={queryResult.answerText || queryResult.error} />
            </div>

            {queryResult.intermediateComputations && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs space-y-1">
                <div className="font-mono font-semibold text-[#64748B] dark:text-[#848077] flex items-center gap-1.5">
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span>{tr('Предвычисленный граф рассуждений', 'Урьдчилан тооцоолсон сэтгэлгээний граф', 'Pre-computed Reasoning Graph')}</span>
                </div>
                {queryResult.intermediateComputations.steps?.map((st: any, idx: number) => (
                  <div key={idx} className="text-[#475569] dark:text-[#B8B3A8] font-mono">
                    [{st.stepNumber}] {st.description} {st.mathExpr ? `· ${st.mathExpr}` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nightly Worker + Benchmark */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              <Cpu className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>{tr('Ночной цикл предвычислений', 'Шөнийн урьдчилсан тооцооллын цикл', 'Nightly Pre-Computation Cycle')}</span>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1.5 leading-relaxed">
              {tr(
                'Симуляция фонового синтеза новых учебных единиц во время простоя сервера.',
                'Сервер сул ажиллах үед шинэ сургалтын нэгжүүдийг ард нь синтезлэх симуляци.',
                'Simulates background synthesis of new learning units during server idle windows.'
              )}
            </p>
          </div>

          {nightlyResult && (
            <div className="p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] text-xs font-mono space-y-1">
              <div className="flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tr('Цикл завершён', 'Цикл дууслаа', 'Cycle Complete')}</span>
              </div>
              <div className="text-[#475569] dark:text-[#B8B3A8]">
                {tr('Новых:', 'Шинэ:', 'New:')} {nightlyResult.generatedCount} · {tr('Всего:', 'Нийт:', 'Total:')} {nightlyResult.totalUnitsInStore} · {nightlyResult.durationMs} {msUnit}
              </div>
            </div>
          )}

          <button
            onClick={handleRunNightlyWorker}
            disabled={nightlyLoading}
            className="w-full py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {nightlyLoading ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{tr('Запустить ночной цикл', 'Шөнийн циклийг эхлүүлэх', 'Run Nightly Cycle')}</span>
          </button>
        </div>

        {/* Benchmark Panel */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                <BarChart2 className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>{tr('Сравнительный бенчмарк (A vs B vs C)', 'Харьцуулсан бенчмарк (A vs B vs C)', 'Comparative Benchmark (A vs B vs C)')}</span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                {tr(
                  'Замер задержки p50/p95 и расхода токенов на стандартизированной выборке запросов.',
                  'Стандартчилсан хүсэлтүүд дээрх p50/p95 саатал ба токен зарцуулалтын хэмжилт.',
                  'Measures p50/p95 latency and token usage across a standardized query benchmark.'
                )}
              </p>
            </div>
            <button
              onClick={handleRunBenchmark}
              disabled={benchmarkLoading}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {benchmarkLoading ? <RotateCcw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{tr('Запустить бенчмарк', 'Бенчмарк эхлүүлэх', 'Run Benchmark')}</span>
            </button>
          </div>

          {benchmarkMetrics ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#E2E8F0] dark:border-[#262A33] font-mono text-[11px] uppercase text-[#64748B] dark:text-[#848077]">
                  <tr>
                    <th className="py-2.5 pr-3">{tr('Стратегия', 'Стратеги', 'Strategy')}</th>
                    <th className="py-2.5 px-2 text-center">Hit Rate</th>
                    <th className="py-2.5 px-2 text-center">p50</th>
                    <th className="py-2.5 px-2 text-center">p95</th>
                    <th className="py-2.5 px-2 text-center">{tr('Расход', 'Зарцуулалт', 'Used')}</th>
                    <th className="py-2.5 px-2 text-center">{tr('Экономия', 'Хэмнэлт', 'Saved')}</th>
                    <th className="py-2.5 pl-2 text-center">{tr('Релевантность', 'Хамаарал', 'Relevance')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] font-mono tabular-nums">
                  {benchmarkMetrics.map((m, idx) => (
                    <tr key={idx}>
                      <td className="py-3 pr-3 font-sans font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {m.strategy === 'A_REALTIME_LLM' && tr('A. Чистая LLM', 'A. Цэвэр LLM', 'A. Pure LLM')}
                        {m.strategy === 'B_EXACT_CACHE' && tr('B. Точный кэш L1', 'B. Яг кэш L1', 'B. L1 Exact Cache')}
                        {m.strategy === 'C_HYBRID_PREGEN' && tr('C. Гибрид Bilimora', 'C. Bilimora гибрид', 'C. Bilimora Hybrid')}
                      </td>
                      <td className="py-3 px-2 text-center">{m.hitRatePercent}%</td>
                      <td className="py-3 px-2 text-center text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">{m.medianLatencyMs} {msUnit}</td>
                      <td className="py-3 px-2 text-center">{m.p95LatencyMs} {msUnit}</td>
                      <td className="py-3 px-2 text-center">{m.totalTokensConsumed}</td>
                      <td className="py-3 px-2 text-center text-[#1D4ED8] dark:text-[#3B82F6]">+{m.totalTokensSaved}</td>
                      <td className="py-3 pl-2 text-center">{m.semanticRelevanceScorePercent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#64748B] dark:text-[#848077] border border-dashed border-[#E2E8F0] dark:border-[#262A33] rounded-lg">
              {tr(
                'Нажмите «Запустить бенчмарк» для измерения метрик на сервере.',
                'Сервер дээрх үзүүлэлтүүдийг хэмжихийн тулд «Бенчмарк эхлүүлэх» товчийг дарна уу.',
                'Click "Run Benchmark" to measure latency and savings on the server.'
              )}
            </div>
          )}

          <div className="pt-2 flex items-center gap-2 text-[11px] text-[#64748B] dark:text-[#848077]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
            <span>
              {tr(
                'Двухэтапная фильтрация L1 + L2 гарантирует точность при снижении задержки до единиц миллисекунд.',
                'Хоёр шатлалт L1 + L2 шүүлтүүр нь саатлыг хэдхэн миллисекунд болгон бууруулж нарийвчлалыг баталгаажуулна.',
                'Two-stage L1 + L2 filtering guarantees accuracy while reducing latency to single-digit milliseconds.'
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
