import React, { useCallback, useEffect, useState } from 'react';
import {
  X,
  Play,
  Pause,
  Square,
  FileDown,
  Trash2,
  Loader2,
  Clock,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ArrowDownToLine,
} from 'lucide-react';
import type { DeepResearchSession } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getVolatileSessionToken } from '../services/apiClient.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { buildChatPdfDocument, downloadStructuredPdf } from '../utils/pdfExport.ts';

interface DeepResearchMarathonModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPrompt?: string;
  lang: 'ru' | 'mn' | 'en';
  onImportReportToChat: (title: string, markdown: string, sessionId: string) => void;
}

const DURATION_OPTIONS = [
  { minutes: 15, ru: '15 мин', mn: '15 мин', en: '15 min' },
  { minutes: 30, ru: '30 мин', mn: '30 мин', en: '30 min' },
  { minutes: 60, ru: '1 час', mn: '1 цаг', en: '1 hour' },
  { minutes: 120, ru: '2 часа', mn: '2 цаг', en: '2 hours' },
  { minutes: 240, ru: '4 часа', mn: '4 цаг', en: '4 hours' },
  { minutes: 360, ru: '6 часов', mn: '6 цаг', en: '6 hours' },
  { minutes: 720, ru: '12 часов', mn: '12 цаг', en: '12 hours' },
];

type SessionSummary = {
  id: string;
  title: string;
  targetDurationMinutes: number;
  elapsedActiveMs: number;
  status: DeepResearchSession['status'];
  roundCount: number;
  maxRounds: number;
  currentLensTitle?: string;
  statusMessage?: string;
  updatedAt: string;
  hasFinalReport?: boolean;
};

function buildHeaders(): Record<string, string> {
  const token = getVolatileSessionToken();
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function formatDurationMs(ms: number, lang: 'ru' | 'mn' | 'en'): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return lang === 'en' ? `${h}h ${m}m` : `${h} ч ${m} мин`;
  }
  if (m > 0) {
    return lang === 'en' ? `${m}m ${s}s` : `${m} мин ${s} с`;
  }
  return lang === 'en' ? `${s}s` : `${s} с`;
}

export const DeepResearchMarathonModal: React.FC<DeepResearchMarathonModalProps> = ({
  isOpen,
  onClose,
  defaultPrompt,
  lang,
  onImportReportToChat,
}) => {
  const { tr } = useLanguage();
  const [prompt, setPrompt] = useState(defaultPrompt || '');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [activeSession, setActiveSession] = useState<DeepResearchSession | null>(null);
  const [expandedRound, setExpandedRound] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    if (isOpen && defaultPrompt && !prompt.trim()) {
      setPrompt(defaultPrompt);
    }
  }, [isOpen, defaultPrompt, prompt]);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await fetch('/api/deep-research', {
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    } catch {
      // Ignore transient network errors during poll
    }
  }, []);

  const fetchSessionDetail = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/deep-research/${encodeURIComponent(id)}`, {
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.session) {
        setActiveSession(data.session);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void fetchSessions();
  }, [isOpen, fetchSessions]);

  useEffect(() => {
    if (!isOpen) return;
    const shouldPoll =
      activeSession?.status === 'running' || sessions.some((s) => s.status === 'running');
    if (!shouldPoll) return;
    const timer = window.setInterval(() => {
      void fetchSessions();
      if (activeSession?.id && activeSession.status === 'running') {
        void fetchSessionDetail(activeSession.id);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isOpen, activeSession?.id, activeSession?.status, sessions, fetchSessions, fetchSessionDetail]);

  if (!isOpen) return null;

  const handleStart = async () => {
    const trimmed = prompt.trim();
    if (trimmed.length < 6) {
      setErrorMsg(
        tr(
          'Опишите гипотезу, задачу или область для новой формулы.',
          'Шинэ томьёоны таамаглал эсвэл чиглэлээ тодорхой бичнэ үү.',
          'Describe the hypothesis, problem, or domain for the formula.'
        )
      );
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/deep-research/start', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(),
        body: JSON.stringify({ prompt: trimmed, targetDurationMinutes: durationMinutes, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || tr('Не удалось запустить марафон.', 'Эхлүүлж чадсангүй.', 'Failed to start marathon.'));
        return;
      }
      setActiveSession(data.session);
      await fetchSessions();
    } catch {
      setErrorMsg(tr('Ошибка сети при запуске исследования.', 'Сүлжээний алдаа гарлаа.', 'Network error while starting research.'));
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (id: string, action: 'pause' | 'resume' | 'stop' | 'synthesize') => {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/deep-research/${encodeURIComponent(id)}/${action}`, {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || tr('Действие не выполнено.', 'Үйлдэл амжилтгүй.', 'Action failed.'));
        return;
      }
      if (data.session) setActiveSession(data.session);
      await fetchSessions();
    } catch {
      setErrorMsg(tr('Ошибка сети.', 'Сүлжээний алдаа.', 'Network error.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await fetch(`/api/deep-research/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: buildHeaders(),
      });
      if (activeSession?.id === id) setActiveSession(null);
      await fetchSessions();
    } finally {
      setBusy(false);
    }
  };

  const buildReportMarkdown = (s: DeepResearchSession): string => {
    const sections: string[] = [
      `# ${s.title}`,
      `**${tr('Длительность', 'Хугацаа', 'Horizon')}:** ${s.targetDurationMinutes} min · **${tr('Раундов', 'Раунд', 'Rounds')}:** ${s.roundCount}`,
    ];
    if (s.currentFormula) {
      sections.push(`## ${tr('Текущая кандидатная формула', 'Одоогийн томьёо', 'Candidate Formula')}\n\n$$\n${s.currentFormula}\n$$`);
    }
    if (s.finalReport) {
      sections.push(`## ${tr('Итоговый сводный отчёт', 'Эцсийн тайлан', 'Final Consolidated Report')}\n\n${s.finalReport}`);
    }
    if (s.rounds.length > 0) {
      sections.push(
        `## ${tr('Журнал всех раундов', 'Бүх раундын тэмдэглэл', 'Round Journal')}\n\n` +
          s.rounds
            .map(
              (r) =>
                `### ${tr('Раунд', 'Раунд', 'Round')} ${r.roundNumber}: ${r.lensTitle}\n\n${r.content}`
            )
            .join('\n\n---\n\n')
      );
    }
    return sections.join('\n\n');
  };

  const handleExportPdf = async (s: DeepResearchSession) => {
    setExportingPdf(true);
    try {
      const md = buildReportMarkdown(s);
      const docData = buildChatPdfDocument(
        s.title,
        `ARCHI Deep Research · ${s.roundCount} ${tr('раунд.', 'раунд', 'rounds')}`,
        md,
        lang
      );
      await downloadStructuredPdf(docData);
    } finally {
      setExportingPdf(false);
    }
  };

  const statusLabel = (st: DeepResearchSession['status']) => {
    switch (st) {
      case 'running':
        return tr('Исследует', 'Судалж байна', 'Running');
      case 'paused':
        return tr('Пауза', 'Түр зогссон', 'Paused');
      case 'paused_error':
        return tr('Пауза (ошибка API)', 'Алдаагаар зогссон', 'Paused (API error)');
      case 'completed':
        return tr('Завершено', 'Дууссан', 'Completed');
      case 'stopped':
        return tr('Остановлено', 'Зогсоосон', 'Stopped');
    }
  };

  const progressPct = activeSession
    ? Math.min(
        100,
        Math.round(
          (activeSession.elapsedActiveMs / Math.max(1, activeSession.targetDurationMinutes * 60_000)) * 100
        )
      )
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={onClose}>
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6]" />
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr(
                  'Многочасовой исследовательский марафон',
                  'Олон цагийн судалгааны марафон',
                  'Multi-Hour Deep Research Marathon'
                )}
              </h3>
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                {tr(
                  'Циклы глубокого вывода с проверкой размерностей, контрпримеров и сохранением каждого раунда на сервере.',
                  'Хэмжээсийн шалгалт, эсрэг жишээ болон раунд бүрийг серверт хадгалдаг гүнзгий судалгаа.',
                  'Iterative XHIGH derivation rounds with dimensional audits, counterexamples, and server-side checkpoints.'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* New Session Form */}
          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] p-4 space-y-3">
            <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                'Гипотеза, проблема или формула для долгого исследования',
                'Олон цаг судлах таамаглал эсвэл томьёо',
                'Hypothesis, problem, or formula for extended research'
              )}
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder={tr(
                'Например: вывести новую проверяемую формулу на стыке неравновесной термодинамики и информации, проверить размерности СИ и попытаться опровергнуть контрпримерами...',
                'Жишээ нь: термодинамик ба мэдээллийн онолын зааг дээр шалгаж болох шинэ томьёо гаргах...',
                'Example: derive a testable candidate formula bridging non-equilibrium thermodynamics and information, audit SI dimensions, and hunt for counterexamples...'
              )}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0C0E] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] mr-1">
                  <Clock className="w-3 h-3 inline mr-1" />
                  {tr('Длительность:', 'Хугацаа:', 'Horizon:')}
                </span>
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setDurationMinutes(opt.minutes)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                      durationMinutes === opt.minutes
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white dark:bg-[#121418] border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {tr(opt.ru, opt.mn, opt.en)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleStart}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                <span>{tr('Запустить марафон', 'Марафон эхлүүлэх', 'Start marathon')}</span>
              </button>
            </div>
          </div>

          {/* Sessions List */}
          {sessions.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Ваши исследовательские сессии', 'Таны судалгааны сессүүд', 'Your research sessions')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => void fetchSessionDetail(s.id)}
                    className={`rounded-lg border p-3 cursor-pointer transition-colors ${
                      activeSession?.id === s.id
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#172033]'
                        : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#1A1D23] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] line-clamp-1">
                        {s.title}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#E2E8F0] dark:bg-[#262A33] text-[#334155] dark:text-[#CBD5E1] shrink-0">
                        {statusLabel(s.status)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {s.roundCount} {tr('раунд.', 'раунд', 'rounds')} · {formatDurationMs(s.elapsedActiveMs, lang)} / {s.targetDurationMinutes} {tr('мин', 'мин', 'm')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Session Detail */}
          {activeSession && (
            <div className="rounded-xl border border-[#CBD5E1] dark:border-[#283852] bg-white dark:bg-[#0D1117] p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      {statusLabel(activeSession.status)}
                    </span>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {formatDurationMs(activeSession.elapsedActiveMs, lang)} / {activeSession.targetDurationMinutes} {tr('мин', 'мин', 'm')} · {activeSession.roundCount}/{activeSession.maxRounds} {tr('раунд.', 'раунд', 'rounds')}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    {activeSession.title}
                  </h4>
                  {activeSession.statusMessage && (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] flex items-center gap-1.5">
                      {activeSession.status === 'running' && <Loader2 className="w-3 h-3 animate-spin text-[#1D4ED8]" />}
                      <span>{activeSession.statusMessage}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {activeSession.status === 'running' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(activeSession.id, 'pause')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      {tr('Пауза', 'Түр зогс', 'Pause')}
                    </button>
                  )}
                  {(activeSession.status === 'paused' || activeSession.status === 'paused_error') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(activeSession.id, 'resume')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {tr('Продолжить', 'Үргэлжлүүлэх', 'Resume')}
                    </button>
                  )}
                  {(activeSession.status === 'running' || activeSession.status === 'paused' || activeSession.status === 'paused_error') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void runAction(activeSession.id, 'stop')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                      {tr('Стоп', 'Зогсоох', 'Stop')}
                    </button>
                  )}
                  {activeSession.rounds.length > 0 && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runAction(activeSession.id, 'synthesize')}
                        className="px-2.5 py-1.5 rounded-lg border border-[#1D4ED8] text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {tr('Собрать итог', 'Нэгтгэх', 'Synthesize')}
                      </button>
                      <button
                        type="button"
                        disabled={exportingPdf}
                        onClick={() => void handleExportPdf(activeSession)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onImportReportToChat(
                            activeSession.title,
                            buildReportMarkdown(activeSession),
                            activeSession.id
                          );
                          onClose();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        {tr('В чат', 'Чат руу', 'To chat')}
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDelete(activeSession.id)}
                    className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] hover:text-red-600 cursor-pointer"
                    title={tr('Удалить', 'Устгах', 'Delete')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-[#E2E8F0] dark:bg-[#262A33] overflow-hidden">
                <div
                  className="h-full bg-[#1D4ED8] transition-all duration-300"
                  style={{ width: `${Math.max(activeSession.status === 'running' ? 3 : 0, progressPct)}%` }}
                />
              </div>

              {activeSession.finalReport && (
                <div className="rounded-lg border border-[#059669]/40 bg-[#ECFDF5]/60 dark:bg-[#064E3B]/20 p-3 space-y-2">
                  <div className="text-xs font-semibold text-[#065F46] dark:text-[#6EE7B7]">
                    {tr('Итоговый сводный отчёт', 'Эцсийн тайлан', 'Final Consolidated Report')}
                  </div>
                  <div className="max-h-72 overflow-y-auto text-xs">
                    <ScientificMarkdown content={activeSession.finalReport} />
                  </div>
                </div>
              )}

              {activeSession.rounds.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    {tr('Журнал проверок по раундам', 'Раундын шалгалтын тэмдэглэл', 'Round-by-round journal')}
                  </div>
                  {activeSession.rounds.map((r) => {
                    const isOpenRound = expandedRound === r.roundNumber;
                    return (
                      <div
                        key={r.roundNumber}
                        className="rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]"
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedRound(isOpenRound ? null : r.roundNumber)}
                          className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                              {tr('Раунд', 'Раунд', 'Round')} {r.roundNumber} · {r.lensTitle}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] line-clamp-1">
                              {r.summary}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[10px] font-mono text-[#64748B]">
                            <span>{Math.round(r.durationMs / 1000)}s</span>
                            {isOpenRound ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                        {isOpenRound && (
                          <div className="px-3 pb-3 pt-1 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs max-h-80 overflow-y-auto">
                            <ScientificMarkdown content={r.content} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
