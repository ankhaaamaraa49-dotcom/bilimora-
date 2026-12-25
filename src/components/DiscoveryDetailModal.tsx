import React, { useState } from 'react';
import type { Discovery } from '../data/discoveries.ts';
import {
  X,
  Calendar,
  User,
  Award,
  Zap,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  ArrowRight,
  ExternalLink,
  FileDown,
  Printer,
  Loader2,
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import {
  buildDiscoveryPdfDocument,
  downloadStructuredPdf,
  printStructuredDocument,
} from '../utils/pdfExport.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface DiscoveryDetailModalProps {
  discovery: Discovery | null;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onAskAi: (discoveryTitle: string) => void;
}

export const DiscoveryDetailModal: React.FC<DiscoveryDetailModalProps> = ({
  discovery,
  onClose,
  isSaved,
  onToggleSave,
  onAskAi,
}) => {
  const { language, tr } = useLanguage();
  const [exportingPdf, setExportingPdf] = useState(false);

  if (!discovery) return null;

  const wikiHost =
    language === 'en' ? 'en.wikipedia.org' : language === 'mn' ? 'mn.wikipedia.org' : 'ru.wikipedia.org';
  const wikiUrl = `https://${wikiHost}/wiki/${encodeURIComponent(discovery.title.replace(/—.*$/, '').trim())}`;

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await downloadStructuredPdf(buildDiscoveryPdfDocument(discovery, language));
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#262A33]">
          <div>
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-[#848077] mb-2">
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {discovery.category}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {discovery.year}
              </span>
              {discovery.nobelPrize && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <Award className="w-3.5 h-3.5" /> Nobel: {discovery.nobelPrize}
                  </span>
                </>
              )}
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F1EA] leading-tight">
              {discovery.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => printStructuredDocument(buildDiscoveryPdfDocument(discovery, language))}
              className="p-2 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-slate-600 dark:text-[#B8B3A8] border border-slate-200 dark:border-[#262A33] transition-colors cursor-pointer"
              title={tr('Распечатать материал', 'Материалыг хэвлэх', 'Print material')}
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="px-2.5 py-2 rounded-xl bg-slate-900 dark:bg-[#F4F1EA] hover:bg-slate-800 dark:hover:bg-white text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              title={tr('Скачать материал в PDF для офлайн-изучения', 'Офлайн уншихад PDF татах', 'Download PDF for offline study')}
            >
              {exportingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
              <span>PDF</span>
            </button>
            <button
              onClick={() => onToggleSave(discovery.id)}
              className={`p-2 rounded-xl transition-colors cursor-pointer border ${
                isSaved
                  ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300'
                  : 'bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] border-slate-200 dark:border-[#262A33]'
              }`}
              title={
                isSaved
                  ? tr('Удалить из сохранённых', 'Хадгалснаас хасах', 'Remove from bookmarks')
                  : tr('Сохранить открытие', 'Нээлтийг хадгалах', 'Save discovery')
              }
            >
              {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              aria-label={tr('Закрыть', 'Хаах', 'Close')}
              className="p-2 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] transition-colors cursor-pointer border border-slate-200 dark:border-[#262A33]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scientists info */}
        <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-[#D5D0C5] bg-slate-50 dark:bg-[#0B0C0E] p-3 rounded-xl border border-slate-200 dark:border-[#262A33]">
          <User className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
            {tr('Первооткрыватель:', 'Нээлт хийгч:', 'Discoverer:')}
          </span>
          <span>{discovery.scientists.join(', ')}</span>
        </div>

        {/* Short Summary */}
        <div className="text-sm leading-relaxed text-slate-800 dark:text-[#D5D0C5] bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] p-4 rounded-xl">
          <h4 className="text-xs font-bold text-slate-500 dark:text-[#848077] mb-1.5">
            {tr('Суть открытия', 'Нээлтийн мөн чанар', 'Core Discovery')}
          </h4>
          <ScientificMarkdown content={discovery.summary} />
        </div>

        {/* Full Historical Deep Dive */}
        {discovery.fullStory && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500 dark:text-[#848077]">
              {tr('История и значение для науки', 'Шинжлэх ухаанд үзүүлсэн түүх ба ач холбогдол', 'History & Scientific Significance')}
            </h4>
            <div className="text-sm text-slate-700 dark:text-[#D5D0C5] leading-relaxed">
              <ScientificMarkdown content={discovery.fullStory} />
            </div>
          </div>
        )}

        {/* Key formula or principle */}
        {discovery.keyFactOrFormula && (
          <div className="p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-500/30 space-y-1">
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
              {tr('Формула и фундаментальный принцип', 'Томьёо ба үндсэн зарчим', 'Formula & Fundamental Principle')}
            </span>
            <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-[#F4F1EA] tracking-wide">
              <ScientificMarkdown content={discovery.keyFactOrFormula} />
            </div>
          </div>
        )}

        {/* Practical Application */}
        {discovery.practicalApplication && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-[#F4F1EA]">
              <Zap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{tr('Практическое применение сегодня', 'Өнөөдрийн практик хэрэглээ', 'Practical Application Today')}</span>
            </div>
            <div className="text-xs sm:text-sm text-slate-700 dark:text-[#B8B3A8] leading-relaxed">
              <ScientificMarkdown content={discovery.practicalApplication} />
            </div>
          </div>
        )}

        {/* Wikipedia Link */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <a
            href={wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-[#B8B3A8] hover:text-blue-700 dark:hover:text-blue-400 bg-slate-50 dark:bg-[#0B0C0E] hover:bg-blue-50 dark:hover:bg-[#1A1D23] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#262A33] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077]" />
            <span>{tr('Читать в Википедии', 'Википедиа дээр унших', 'Read on Wikipedia')}</span>
          </a>

          {/* Tags as quiet unboxed metadata */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-[#848077] font-mono">
            {discovery.tags.map((tag, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>#{tag}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#262A33] flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={() => {
              onClose();
              onAskAi(discovery.title);
            }}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>{tr('Спросить ИИ-учителя об этом открытии', 'Энэ нээлтийн талаар AI-багшаас асуух', 'Ask AI Teacher About This Discovery')}</span>
            <ArrowRight className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};
