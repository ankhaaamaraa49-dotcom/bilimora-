import React, { useEffect, useId, useMemo, useState } from 'react';
import katex from 'katex';
import {
  Code2,
  Eye,
  Download,
  Copy,
  Check,
  Maximize2,
  X,
  FolderTree,
  FileCode2,
  Archive,
  Pencil,
  Search,
  Smartphone,
  Monitor,
  AlertTriangle,
  Sparkles,
  RotateCcw,
  FlaskConical,
  Terminal,
  RefreshCw,
} from 'lucide-react';
import {
  auditProjectFiles,
  buildLivePreviewFromProjectFiles,
  buildStandaloneHtmlBundle,
  createProjectZipBlob,
  extractProjectFilesFromMarkdown,
  injectPreviewErrorBridge,
  parseCodeFenceInfo,
  type ProjectFile,
} from '../utils/projectZip.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface ScientificMarkdownProps {
  content: string;
  className?: string;
  inlineOnly?: boolean;
  onAskArchiFix?: (prompt: string) => void;
}

export const ScientificMarkdown: React.FC<ScientificMarkdownProps> = ({
  content,
  className = '',
  inlineOnly = false,
  onAskArchiFix,
}) => {
  const renderedContent = useMemo(() => {
    if (!content) return null;
    return renderMarkdownWithMath(content, inlineOnly, onAskArchiFix);
  }, [content, inlineOnly, onAskArchiFix]);

  if (inlineOnly) {
    return <span className={`scientific-markdown ${className}`}>{renderedContent}</span>;
  }

  return <div className={`scientific-markdown ${className}`}>{renderedContent}</div>;
};

function isRenderableWebsiteCode(lang: string, code: string): boolean {
  const normalizedLang = lang.toLowerCase();
  const trimmed = code.trim().toLowerCase();
  if (normalizedLang === 'html' || normalizedLang === 'htm') {
    return (
      trimmed.includes('<!doctype html') ||
      trimmed.includes('<html') ||
      (trimmed.includes('<body') && trimmed.includes('<style')) ||
      (trimmed.includes('<div') && trimmed.includes('<style'))
    );
  }
  return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html');
}

type RuntimeLogEntry = {
  kind: 'error' | 'warn' | 'log';
  message: string;
  count: number;
};

const CODE_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'async', 'await', 'return', 'if', 'else', 'for', 'while', 'switch', 'case',
  'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class', 'extends', 'implements', 'interface',
  'type', 'import', 'from', 'export', 'default', 'true', 'false', 'null', 'undefined', 'void', 'typeof', 'in', 'of',
  'def', 'elif', 'except', 'lambda', 'yield', 'with', 'as', 'pass', 'raise', 'None', 'True', 'False', 'and', 'or', 'not',
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'JOIN', 'ON', 'GROUP', 'ORDER', 'BY',
  'CREATE', 'TABLE', 'PRIMARY', 'KEY', 'REFERENCES', 'public', 'private', 'readonly', 'enum', 'struct', 'fn', 'mut', 'pub',
]);

function renderSyntaxHighlightedLine(line: string, lang: string): React.ReactNode {
  if (!line) return '\u00A0';
  const normalizedLang = (lang || '').toLowerCase();
  if (normalizedLang === 'text' || normalizedLang === 'txt' || normalizedLang === 'md' || normalizedLang === 'markdown') {
    return line;
  }

  const tokenRegex = /(\/\/.*$|#.*$|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|`(?:\\.|[^`])*`|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|<\/?[a-zA-Z][a-zA-Z0-9-]*|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const tok = match[0];
    let cls = '';
    if (tok.startsWith('//') || tok.startsWith('/*') || tok.startsWith('<!--') || (tok.startsWith('#') && !normalizedLang.includes('css'))) {
      cls = 'text-[#64748B] dark:text-[#64748B] italic';
    } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
      cls = 'text-[#059669] dark:text-[#34D399]';
    } else if (/^\d/.test(tok)) {
      cls = 'text-[#B45309] dark:text-[#FBBF24]';
    } else if (tok.startsWith('<')) {
      cls = 'text-[#BE123C] dark:text-[#FB7185] font-medium';
    } else if (CODE_KEYWORDS.has(tok)) {
      cls = 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold';
    }

    if (cls) {
      parts.push(
        <span key={idx++} className={cls}>
          {tok}
        </span>
      );
    } else {
      parts.push(tok);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

function normalizeRuntimeLogKind(rawKind: unknown): 'error' | 'warn' | 'log' {
  const s = String(rawKind || '').toLowerCase();
  if (s.includes('error')) return 'error';
  if (s.includes('warn')) return 'warn';
  return 'log';
}

const CodeSnippetCard: React.FC<{
  lang: string;
  filePath?: string | null;
  code: string;
  onAskArchiFix?: (prompt: string) => void;
}> = ({
  lang,
  filePath,
  code,
  onAskArchiFix,
}) => {
  const { tr } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [svgTab, setSvgTab] = useState<'preview' | 'code'>('preview');
  const codeLines = useMemo(() => (code ? code.split('\n') : []), [code]);
  const lineCount = codeLines.length;
  const isSvgSnippet = useMemo(() => {
    const l = (lang || '').toLowerCase();
    const t = code.trim().toLowerCase();
    return (l === 'svg' || l === 'xml' || t.startsWith('<svg')) && t.includes('<svg') && t.includes('</svg>');
  }, [lang, code]);

  const svgPreviewDoc = useMemo(() => {
    if (!isSvgSnippet) return '';
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:grid;place-items:center;background:#ffffff;}svg{max-width:94%;max-height:94%;}</style></head><body>${code}</body></html>`;
  }, [isSvgSnippet, code]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadSnippet = () => {
    const fallbackExt = (lang || 'txt').toLowerCase().replace(/[^a-z0-9]/g, '') || 'txt';
    const fileName = filePath ? filePath.split('/').pop() || `snippet.${fallbackExt}` : `snippet.${fallbackExt}`;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const linesUnit = tr('строк', 'мөр', 'lines');

  return (
    <div className="my-3 rounded-lg bg-[#EAEFF5] dark:bg-[#101827] border border-[#D8E0EB] dark:border-[#283852] overflow-hidden">
      <div className="px-3.5 py-1.5 border-b border-[#D8E0EB] dark:border-[#283852] bg-[#E2E8F0]/60 dark:bg-[#162033] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-mono text-[#475569] dark:text-[#94A3B8] truncate tabular-nums">
            {filePath ? `${filePath} · ${lineCount} ${linesUnit}` : `${(lang || 'code').toUpperCase()} · ${lineCount} ${linesUnit}`}
          </span>
          {isSvgSnippet && (
            <div className="flex items-center rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-0.5">
              <button
                type="button"
                onClick={() => setSvgTab('preview')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                  svgTab === 'preview' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                SVG
              </button>
              <button
                type="button"
                onClick={() => setSvgTab('code')}
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium cursor-pointer ${
                  svgTab === 'code' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {tr('Код', 'Код', 'Code')}
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          {onAskArchiFix && !isSvgSnippet && (
            <>
              <button
                type="button"
                onClick={() =>
                  onAskArchiFix(
                    tr(
                      `[CODE_TASK:refactor,lang=${lang || 'auto'}] Проведи аудит и улучши этот фрагмент кода (граничные случаи, обработка ошибок, читаемость, асимптотика):\n\`\`\`${lang}\n${code}\n\`\`\``,
                      `[CODE_TASK:refactor,lang=${lang || 'auto'}] Энэ кодын хэсгийг шалгаж сайжруулна уу (захын тохиолдол, алдаа боловсруулалт, уншигдац, асимптотик):\n\`\`\`${lang}\n${code}\n\`\`\``,
                      `[CODE_TASK:refactor,lang=${lang || 'auto'}] Audit and improve this code snippet (edge cases, error handling, readability, complexity):\n\`\`\`${lang}\n${code}\n\`\`\``
                    )
                  )
                }
                className="px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#1D4ED8] dark:text-[#93C5FD] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title={tr('Отрефакторить и проверить крайние случаи с Архи', 'Архитай хамт кодыг сайжруулж захын тохиолдлыг шалгах', 'Refactor and check edge cases with Archi')}
              >
                <Sparkles className="w-3 h-3" />
                <span className="hidden sm:inline">{tr('Улучшить', 'Сайжруулах', 'Improve')}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskArchiFix(
                    tr(
                      `[CODE_TASK:tests,lang=${lang || 'auto'}] Напиши unit-тесты (нормальные, граничные и ошибочные входы) для этого кода:\n\`\`\`${lang}\n${code}\n\`\`\``,
                      `[CODE_TASK:tests,lang=${lang || 'auto'}] Энэ кодод зориулсан unit-тестүүд (энгийн, захын болон алдааны оролт) бичнэ үү:\n\`\`\`${lang}\n${code}\n\`\`\``,
                      `[CODE_TASK:tests,lang=${lang || 'auto'}] Write unit tests (normal, boundary, and error inputs) for this code:\n\`\`\`${lang}\n${code}\n\`\`\``
                    )
                  )
                }
                className="px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] cursor-pointer whitespace-nowrap"
                title={tr('Сгенерировать unit-тесты', 'Unit-тест үүсгэх', 'Generate unit tests')}
              >
                {tr('Тесты', 'Тест', 'Tests')}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleDownloadSnippet}
            className="px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title={tr('Скачать фрагмент как файл', 'Хэсгийг файл хэлбэрээр татах', 'Download snippet as file')}
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">{tr('Файл', 'Файл', 'File')}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-3 h-3 text-[#1D4ED8]" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? tr('Скопировано', 'Хуулсан', 'Copied') : tr('Копировать', 'Хуулах', 'Copy')}</span>
          </button>
        </div>
      </div>
      {isSvgSnippet && svgTab === 'preview' ? (
        <div className="bg-white border-0">
          <iframe
            title={tr('SVG-предпросмотр Архи', 'Архи SVG урьдчилан харах', 'Archi SVG Preview')}
            srcDoc={svgPreviewDoc}
            sandbox=""
            className="w-full h-64 border-0 block"
          />
        </div>
      ) : (
        <div className="overflow-x-auto flex font-mono text-xs leading-relaxed bg-[#F8FAFC] dark:bg-[#0D1426]">
          <div
            aria-hidden="true"
            className="select-none py-3.5 px-2.5 text-right text-[11px] text-[#94A3B8] dark:text-[#475569] bg-[#EEF2F6] dark:bg-[#0A101D] border-r border-[#D8E0EB] dark:border-[#1E293B] tabular-nums"
          >
            {codeLines.map((_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>
          <pre className="p-3.5 flex-1 text-[#0F172A] dark:text-[#CBD5E1]">
            {codeLines.map((line, idx) => (
              <div key={idx}>{renderSyntaxHighlightedLine(line, lang)}</div>
            ))}
          </pre>
        </div>
      )}
    </div>
  );
};

const ProjectWorkspaceCard: React.FC<{
  files: ProjectFile[];
  onAskArchiFix?: (prompt: string) => void;
}> = ({ files, onAskArchiFix }) => {
  const { language, tr } = useLanguage();
  const previewId = useId();
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || '');
  const [editsByPath, setEditsByPath] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [fileQuery, setFileQuery] = useState('');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [runtimeLogs, setRuntimeLogs] = useState<RuntimeLogEntry[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);

  const effectiveFiles = useMemo(
    () =>
      files.map((f) => ({
        ...f,
        content: editsByPath[f.path] !== undefined ? editsByPath[f.path] : f.content,
      })),
    [files, editsByPath]
  );

  const livePreviewHtml = useMemo(
    () => buildLivePreviewFromProjectFiles(effectiveFiles, { previewId, lang: language }),
    [effectiveFiles, previewId, language]
  );
  const standaloneHtml = useMemo(
    () => buildStandaloneHtmlBundle(effectiveFiles),
    [effectiveFiles]
  );
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>(livePreviewHtml ? 'preview' : 'code');
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const filteredFiles = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    if (!q) return effectiveFiles;
    return effectiveFiles.filter(
      (f) => f.path.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)
    );
  }, [effectiveFiles, fileQuery]);

  const activeFile =
    effectiveFiles.find((f) => f.path === selectedPath) || filteredFiles[0] || effectiveFiles[0];

  const auditReport = useMemo(() => auditProjectFiles(effectiveFiles, language), [effectiveFiles, language]);
  const hasUnsavedEdits = Object.keys(editsByPath).length > 0;
  const isScienceLabWorkspace = useMemo(
    () =>
      effectiveFiles.some(
        (f) => /engine\.js|sim\.js|physics|chem|math|lab/i.test(f.path) || /<canvas/i.test(f.content)
      ) &&
      effectiveFiles.some((f) =>
        /canvas|ctx\.|requestAnimationFrame|rk4|euler|stoichiometr|titration|lorentz|fourier/i.test(f.content)
      ),
    [effectiveFiles]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (
        !event.source ||
        !payload ||
        typeof payload !== 'object' ||
        payload.type !== 'archi-preview-runtime' ||
        payload.previewId !== previewId ||
        typeof payload.message !== 'string'
      ) {
        return;
      }
      const msg = payload.message.slice(0, 600).trim();
      if (!msg) return;
      const kind = normalizeRuntimeLogKind(payload.kind);
      if (kind === 'error') {
        setRuntimeErrors((prev) => (prev.includes(msg) ? prev : [...prev.slice(-4), msg]));
      }
      setRuntimeLogs((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.kind === kind && last.message === msg) {
          return [...prev.slice(0, -1), { ...last, count: last.count + 1 }];
        }
        return [...prev.slice(-39), { kind, message: msg, count: 1 }];
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [previewId]);

  const handleCopyActiveFile = () => {
    if (!activeFile) return;
    navigator.clipboard?.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownloadZip = () => {
    const zipBlob = createProjectZipBlob(effectiveFiles);
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-project-${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadStandaloneHtml = () => {
    if (!standaloneHtml) return;
    const blob = new Blob([standaloneHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-app-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeLines = useMemo(
    () => (activeFile?.content ? activeFile.content.split('\n') : []),
    [activeFile]
  );

  const combinedDiagnostics = useMemo(
    () => [...runtimeErrors, ...auditReport.warnings],
    [runtimeErrors, auditReport.warnings]
  );

  const handleAutoFix = () => {
    if (!onAskArchiFix) return;
    const summary = combinedDiagnostics.slice(0, 4).join('; ');
    onAskArchiFix(
      tr(
        `Исправь следующие проблемы в сгенерированном проекте и выдай полные исправленные файлы (file="..."): ${summary}`,
        `Үүсгэсэн төслийн дараах асуудлуудыг засч, бүрэн зассан файлуудыг (file="...") гаргаж өгнө үү: ${summary}`,
        `Fix the following issues in the generated project and output the complete fixed files (file="..."): ${summary}`
      )
    );
  };

  return (
    <>
      <div className="my-3 rounded-xl border border-[#CBD5E1] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0F172A] overflow-hidden shadow-sm">
        <div className="px-3.5 py-2 border-b border-[#E2E8F0] dark:border-[#283852] bg-[#EAEFF5] dark:bg-[#182438] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#93C5FD] flex items-center gap-1.5">
              {isScienceLabWorkspace ? (
                <FlaskConical className="w-3.5 h-3.5" />
              ) : (
                <FolderTree className="w-3.5 h-3.5" />
              )}
              <span>
                {isScienceLabWorkspace ? tr('Лаборатория', 'Лаборатори', 'Lab') : tr('Проект', 'Төсөл', 'Project')} · {auditReport.fileCount} {tr('файлов', 'файл', 'files')} · {auditReport.totalLines} {tr('строк', 'мөр', 'lines')}
              </span>
            </span>

            <span
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                combinedDiagnostics.length === 0
                  ? 'border-emerald-300 dark:border-emerald-700/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
              }`}
            >
              {combinedDiagnostics.length === 0
                ? tr('Без заглушек ✓', 'Бүрэн код ✓', 'Clean ✓')
                : `${combinedDiagnostics.length} ${tr('замеч.', 'анхааруулга', 'warnings')}`}
            </span>

            <div className="flex items-center rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-0.5">
              {livePreviewHtml && (
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                    activeTab === 'preview'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>{tr('Предпросмотр', 'Урьдчилан харах', 'Preview')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  activeTab === 'code' || !livePreviewHtml
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>{tr('Файлы и код', 'Файл ба код', 'Files & code')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeTab === 'preview' && livePreviewHtml && (
              <>
                <div className="flex items-center rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewportMode('desktop')}
                    title={tr('Десктоп', 'Ширээний дэлгэц', 'Desktop')}
                    className={`p-1 rounded cursor-pointer ${
                      viewportMode === 'desktop' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewportMode('mobile')}
                    title={tr('Мобильный экран (390px)', 'Гар утасны дэлгэц (390px)', 'Mobile viewport (390px)')}
                    className={`p-1 rounded cursor-pointer ${
                      viewportMode === 'mobile' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRuntimeErrors([]);
                    setRuntimeLogs([]);
                    setPreviewNonce((n) => n + 1);
                  }}
                  title={tr('Перезагрузить предпросмотр', 'Урьдчилан харалтыг дахин ачаалах', 'Reload preview')}
                  className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowConsole((prev) => !prev)}
                  title={tr('Консоль выполнения', 'Ажиллуулах консол', 'Runtime console')}
                  className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap tabular-nums ${
                    showConsole || runtimeErrors.length > 0
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  <span>{tr('Консоль', 'Консол', 'Console')}{runtimeLogs.length > 0 ? ` (${runtimeLogs.length})` : ''}</span>
                </button>
              </>
            )}

            {activeTab === 'code' && activeFile && (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing((prev) => !prev)}
                  className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 cursor-pointer ${
                    isEditing
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8]'
                  }`}
                >
                  <Pencil className="w-3 h-3" />
                  <span>{isEditing ? tr('Готово', 'Болсон', 'Done') : tr('Править', 'Засах', 'Edit')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyActiveFile}
                  className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3 h-3 text-[#1D4ED8]" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? tr('Скопировано', 'Хуулсан', 'Copied') : tr('Копировать', 'Хуулах', 'Copy')}</span>
                </button>
              </>
            )}

            {hasUnsavedEdits && (
              <button
                type="button"
                onClick={() => {
                  setEditsByPath({});
                  setRuntimeErrors([]);
                }}
                title={tr('Сбросить ручные правки', 'Гараар хийсэн өөрчлөлтийг буцаах', 'Reset manual edits')}
                className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#475569] dark:text-[#94A3B8] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}

            {isScienceLabWorkspace && onAskArchiFix && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onAskArchiFix(
                      tr(
                        'Проанализируй теоретическую модель и уравнения в этой лаборатории: выпиши уравнения в LaTeX, проверь размерности, граничные случаи и сформулируй проверяемую экспериментальную гипотезу.',
                        'Энэ лабораторийн онолын загвар ба тэгшитгэлүүдийг шинжилж, LaTeX хэлбэрээр бичээд хэмжигдэхүүн, захын тохиолдлыг шалган туршилтын таамаглал дэвшүүлнэ үү.',
                        'Analyze the theoretical model and equations in this lab: write the equations in LaTeX, check dimensions and boundary cases, and formulate a testable experimental hypothesis.'
                      )
                    )
                  }
                  className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] font-medium text-[#1D4ED8] dark:text-[#93C5FD] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <FlaskConical className="w-3 h-3" />
                  <span>{tr('Анализ теории', 'Онолын шинжилгээ', 'Theory analysis')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskArchiFix(
                      tr(
                        'Добавь в эту лабораторию синхронный график ключевых величин в реальном времени и кнопку экспорта таблицы измерений в CSV (UTF-8), сохранив все существующие файлы и полную работоспособность.',
                        'Энэ лабораторид гол хэмжигдэхүүний бодит цагийн график болон хэмжилтийн хүснэгтийг CSV (UTF-8) болгон татах товч нэмж, одоогийн бүх файл, ажиллагааг хэвээр хадгална уу.',
                        'Add a synchronized real-time chart of key quantities and a CSV (UTF-8) export button for the measurements table to this lab, preserving all existing files and functionality.'
                      )
                    )
                  }
                  className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] font-medium text-[#059669] dark:text-[#34D399] hover:border-[#059669] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3 h-3" />
                  <span>{tr('Графики + CSV', 'График + CSV', 'Charts + CSV')}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleDownloadZip}
              className="px-2.5 py-1 rounded bg-[#1D4ED8] hover:bg-[#1E40AF] text-[11px] font-medium text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Archive className="w-3 h-3" />
              <span>{tr('Скачать .zip', '.zip татах', 'Download .zip')}</span>
            </button>
            {standaloneHtml && (
              <button
                type="button"
                onClick={handleDownloadStandaloneHtml}
                title={tr('Скачать единым автономным HTML-файлом', 'Нэг бие даасан HTML файл хэлбэрээр татах', 'Download standalone HTML file')}
                className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3 h-3" />
                <span>.html</span>
              </button>
            )}
            {livePreviewHtml && (
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
                title={tr('Открыть на весь экран', 'Бүтэн дэлгэцээр нээх', 'Open fullscreen')}
              >
                <Maximize2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {combinedDiagnostics.length > 0 && (
          <div className="px-3.5 py-2 border-b border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-mono">{combinedDiagnostics[0]}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onAskArchiFix && (
                <button
                  type="button"
                  onClick={handleAutoFix}
                  className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{tr('Исправить с Архи', 'Архигаар засуулах', 'Fix with Archi')}</span>
                </button>
              )}
              {runtimeErrors.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRuntimeErrors([])}
                  className="text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                >
                  {tr('Скрыть', 'Нуух', 'Hide')}
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'preview' && livePreviewHtml ? (
          <div className="w-full bg-[#E2E8F0] dark:bg-[#0B1120] flex flex-col items-center">
            <iframe
              key={`${previewId}-${previewNonce}`}
              title={isScienceLabWorkspace ? tr('Интерактивная лаборатория Архи', 'Архи интерактив лаборатори', 'Archi Interactive Lab') : tr('Предпросмотр проекта Архи', 'Архи төслийн урьдчилан харалт', 'Archi Project Preview')}
              srcDoc={livePreviewHtml}
              sandbox="allow-scripts"
              className={`${
                isScienceLabWorkspace ? 'h-[440px] sm:h-[520px]' : 'h-[460px]'
              } bg-white border-0 block transition-all ${
                viewportMode === 'mobile' ? 'w-[390px] max-w-full shadow-lg' : 'w-full'
              }`}
            />
            {showConsole && (
              <div className="w-full border-t border-[#CBD5E1] dark:border-[#283852] bg-[#0B1120] text-[#CBD5E1] font-mono text-[11px]">
                <div className="px-3 py-1.5 border-b border-[#1E293B] flex items-center justify-between">
                  <span className="text-[#94A3B8]">{tr('Консоль предпросмотра', 'Урьдчилан харалтын консол', 'Preview console')} ({runtimeLogs.length})</span>
                  <button
                    type="button"
                    onClick={() => setRuntimeLogs([])}
                    className="text-[10px] text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    {tr('Очистить', 'Цэвэрлэх', 'Clear')}
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto p-2.5 space-y-1">
                  {runtimeLogs.length === 0 ? (
                    <div className="text-[#64748B]">{tr('Сообщений console / ошибок пока нет.', 'Одоогоор console мессеж / алдаа алга.', 'No console messages or errors yet.')}</div>
                  ) : (
                    runtimeLogs.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start justify-between gap-2 ${
                          entry.kind === 'error'
                            ? 'text-rose-400'
                            : entry.kind === 'warn'
                            ? 'text-amber-300'
                            : 'text-[#CBD5E1]'
                        }`}
                      >
                        <span className="break-all">
                          [{entry.kind}] {entry.message}
                        </span>
                        {entry.count > 1 && <span className="text-[10px] text-[#64748B] shrink-0">×{entry.count}</span>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row min-h-[340px] max-h-[500px]">
            <div className="w-full sm:w-60 shrink-0 border-b sm:border-b-0 sm:border-r border-[#E2E8F0] dark:border-[#283852] bg-[#F1F5F9]/70 dark:bg-[#111827] flex flex-col max-h-48 sm:max-h-[500px]">
              <div className="p-2 border-b border-[#E2E8F0] dark:border-[#283852]">
                <div className="relative">
                  <Search className="w-3 h-3 text-[#64748B] absolute left-2 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fileQuery}
                    onChange={(e) => setFileQuery(e.target.value)}
                    placeholder={tr('Поиск по файлам...', 'Файлаар хайх...', 'Search files...')}
                    className="w-full pl-6 pr-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] font-mono text-[#0F172A] dark:text-[#E2E8F0] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>
              <div className="overflow-y-auto p-2 space-y-1">
                {filteredFiles.map((file) => {
                  const isSelected = activeFile?.path === file.path;
                  const lineCount = file.content ? file.content.split('\n').length : 0;
                  const isModified = editsByPath[file.path] !== undefined;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => {
                        setSelectedPath(file.path);
                        setRuntimeErrors([]);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md text-[11px] font-mono flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#1D4ED8] text-white'
                          : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <FileCode2 className="w-3.5 h-3.5 shrink-0 opacity-85" />
                        <span className="truncate">
                          {file.path}
                          {isModified ? ' *' : ''}
                        </span>
                      </span>
                      <span className={`text-[10px] shrink-0 ${isSelected ? 'text-blue-100' : 'text-[#64748B] dark:text-[#94A3B8]'}`}>
                        {lineCount}
                      </span>
                    </button>
                  );
                })}
                {filteredFiles.length === 0 && (
                  <div className="text-[11px] text-[#64748B] px-2 py-3 text-center">
                    {tr('Совпадений нет', 'Тохирох файл олдсонгүй', 'No matches found')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col bg-white dark:bg-[#0B1120] overflow-hidden">
              {activeFile && (
                <>
                  <div className="px-3.5 py-1.5 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A] flex items-center justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
                    <span className="truncate font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                      {activeFile.path}
                      {editsByPath[activeFile.path] !== undefined ? ` (${tr('изменён', 'өөрчлөгдсөн', 'modified')})` : ''}
                    </span>
                    <span className="uppercase">
                      {activeFile.language || 'text'} · {activeLines.length} {tr('строк', 'мөр', 'lines')}
                    </span>
                  </div>
                  {isEditing ? (
                    <textarea
                      value={activeFile.content}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRuntimeErrors([]);
                        setEditsByPath((prev) => ({ ...prev, [activeFile.path]: val }));
                      }}
                      spellCheck={false}
                      className="flex-1 w-full p-3.5 bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed focus:outline-none resize-none overflow-auto"
                    />
                  ) : (
                    <div className="flex-1 overflow-auto flex font-mono text-xs leading-relaxed">
                      <div
                        aria-hidden="true"
                        className="select-none py-3.5 px-2.5 text-right text-[11px] text-[#94A3B8] dark:text-[#475569] bg-[#F8FAFC] dark:bg-[#0D1426] border-r border-[#E2E8F0] dark:border-[#1E293B]"
                      >
                        {activeLines.map((_, idx) => (
                          <div key={idx}>{idx + 1}</div>
                        ))}
                      </div>
                      <pre className="p-3.5 flex-1 overflow-x-auto text-[#0F172A] dark:text-[#CBD5E1]">
                        {activeLines.map((line, idx) => (
                          <div key={idx}>{renderSyntaxHighlightedLine(line, activeFile.language)}</div>
                        ))}
                      </pre>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {expanded && livePreviewHtml && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] overflow-hidden flex flex-col shadow-2xl">
            <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-[#283852] bg-[#EAEFF5] dark:bg-[#182438] flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                {tr('Студия проектов Архи · Полный предпросмотр', 'Архи төслийн студи · Бүтэн урьдчилан харалт', 'Archi Project Studio · Full preview')} ({auditReport.fileCount} {tr('файлов', 'файл', 'files')})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  className="px-2.5 py-1 rounded bg-[#1D4ED8] text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>{tr('Скачать .zip', '.zip татах', 'Download .zip')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              title={tr('Полный предпросмотр проекта Архи', 'Архи төслийн бүтэн урьдчилан харалт', 'Archi Full Project Preview')}
              srcDoc={livePreviewHtml}
              sandbox="allow-scripts"
              className="flex-1 w-full bg-white border-0"
            />
          </div>
        </div>
      )}
    </>
  );
};

const WebsiteArtifactCard: React.FC<{
  code: string;
  onAskArchiFix?: (prompt: string) => void;
}> = ({ code, onAskArchiFix }) => {
  const { language, tr } = useLanguage();
  const previewId = useId();
  const [editedCode, setEditedCode] = useState<string | null>(null);
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [runtimeLogs, setRuntimeLogs] = useState<RuntimeLogEntry[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);

  const effectiveCode = editedCode ?? code;
  const htmlAudit = useMemo(
    () => auditProjectFiles([{ path: 'index.html', language: 'html', content: effectiveCode }], language),
    [effectiveCode, language]
  );
  const combinedErrors = useMemo(
    () => [...htmlAudit.warnings, ...runtimeErrors],
    [htmlAudit.warnings, runtimeErrors]
  );
  const previewHtml = useMemo(
    () => injectPreviewErrorBridge(effectiveCode, previewId, language),
    [effectiveCode, previewId, language]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const payload = event.data;
      if (
        !event.source ||
        !payload ||
        typeof payload !== 'object' ||
        payload.type !== 'archi-preview-runtime' ||
        payload.previewId !== previewId ||
        typeof payload.message !== 'string'
      ) {
        return;
      }
      const msg = payload.message.slice(0, 600).trim();
      if (!msg) return;
      const kind = normalizeRuntimeLogKind(payload.kind);
      if (kind === 'error') {
        setRuntimeErrors((prev) => (prev.includes(msg) ? prev : [...prev.slice(-4), msg]));
      }
      setRuntimeLogs((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.kind === kind && last.message === msg) {
          return [...prev.slice(0, -1), { ...last, count: last.count + 1 }];
        }
        return [...prev.slice(-39), { kind, message: msg, count: 1 }];
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [previewId]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(effectiveCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([effectiveCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `archi-site-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="my-3 rounded-xl border border-[#CBD5E1] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0F172A] overflow-hidden shadow-sm">
        <div className="px-3.5 py-2 border-b border-[#E2E8F0] dark:border-[#283852] bg-[#EAEFF5] dark:bg-[#182438] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#93C5FD]">
              {tr('Сайт · Live Preview', 'Вебсайт · Live Preview', 'Website · Live Preview')}
            </span>
            <div className="flex items-center rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-0.5">
              <button
                type="button"
                onClick={() => setTab('preview')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  tab === 'preview'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>{tr('Предпросмотр', 'Урьдчилан харах', 'Preview')}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('code')}
                className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 cursor-pointer ${
                  tab === 'code'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>HTML</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {tab === 'preview' && (
              <>
                <div className="flex items-center rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewportMode('desktop')}
                    title={tr('Десктоп', 'Ширээний дэлгэц', 'Desktop')}
                    className={`p-1 rounded cursor-pointer ${
                      viewportMode === 'desktop' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Monitor className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewportMode('mobile')}
                    title={tr('Мобильный экран (390px)', 'Гар утасны дэлгэц (390px)', 'Mobile viewport (390px)')}
                    className={`p-1 rounded cursor-pointer ${
                      viewportMode === 'mobile' ? 'bg-[#1D4ED8] text-white' : 'text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRuntimeErrors([]);
                    setRuntimeLogs([]);
                    setPreviewNonce((n) => n + 1);
                  }}
                  title={tr('Перезагрузить предпросмотр', 'Урьдчилан харалтыг дахин ачаалах', 'Reload preview')}
                  className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowConsole((prev) => !prev)}
                  title={tr('Консоль выполнения', 'Ажиллуулах консол', 'Runtime console')}
                  className={`px-2 py-1 rounded border text-[11px] flex items-center gap-1 cursor-pointer tabular-nums whitespace-nowrap ${
                    showConsole || combinedErrors.length > 0
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#93C5FD]'
                      : 'border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  <span>{tr('Консоль', 'Консол', 'Console')}{runtimeLogs.length > 0 ? ` (${runtimeLogs.length})` : ''}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3 text-[#1D4ED8]" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? tr('Скопировано', 'Хуулсан', 'Copied') : tr('Копировать', 'Хуулах', 'Copy')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>.html</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[11px] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
              title={tr('Открыть на весь экран', 'Бүтэн дэлгэцээр нээх', 'Open fullscreen')}
            >
              <Maximize2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {combinedErrors.length > 0 && (
          <div className="px-3.5 py-2 border-b border-amber-200 dark:border-amber-900/50 bg-amber-50/80 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-mono">{combinedErrors[0]}</span>
            </div>
            {onAskArchiFix && (
              <button
                type="button"
                onClick={() =>
                  onAskArchiFix(
                    tr(
                      `Исправь ошибки в HTML-приложении (${combinedErrors.slice(0, 3).join('; ')}) и выдай полный обновлённый самодостаточный HTML-документ без заглушек.`,
                      `HTML програмын алдааг засч (${combinedErrors.slice(0, 3).join('; ')}) бүрэн шинэчилсэн HTML баримтыг гаргаж өгнө үү.`,
                      `Fix the errors in the HTML application (${combinedErrors.slice(0, 3).join('; ')}) and output the complete updated self-contained HTML document without stubs.`
                    )
                  )
                }
                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                <span>{tr('Исправить с Архи', 'Архигаар засуулах', 'Fix with Archi')}</span>
              </button>
            )}
          </div>
        )}

        {tab === 'preview' ? (
          <div className="w-full bg-[#E2E8F0] dark:bg-[#0B1120] flex flex-col items-center">
            <iframe
              key={`${previewId}-${previewNonce}`}
              title={tr('Предпросмотр сайта Архи', 'Архи вэбсайтын урьдчилан харалт', 'Archi Website Preview')}
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              className={`h-[480px] sm:h-[540px] bg-white border-0 block transition-all ${
                viewportMode === 'mobile' ? 'w-[390px] max-w-full shadow-lg' : 'w-full'
              }`}
            />
            {showConsole && (
              <div className="w-full border-t border-[#CBD5E1] dark:border-[#283852] bg-[#0B1120] text-[#CBD5E1] font-mono text-[11px]">
                <div className="px-3 py-1.5 border-b border-[#1E293B] flex items-center justify-between">
                  <span className="text-[#94A3B8]">{tr('Консоль предпросмотра', 'Урьдчилан харалтын консол', 'Preview console')} ({runtimeLogs.length})</span>
                  <button
                    type="button"
                    onClick={() => setRuntimeLogs([])}
                    className="text-[10px] text-[#94A3B8] hover:text-white cursor-pointer"
                  >
                    {tr('Очистить', 'Цэвэрлэх', 'Clear')}
                  </button>
                </div>
                <div className="max-h-36 overflow-y-auto p-2.5 space-y-1">
                  {runtimeLogs.length === 0 ? (
                    <div className="text-[#64748B]">{tr('Сообщений console / ошибок пока нет.', 'Одоогоор console мессеж / алдаа алга.', 'No console messages or errors yet.')}</div>
                  ) : (
                    runtimeLogs.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`flex items-start justify-between gap-2 ${
                          entry.kind === 'error'
                            ? 'text-rose-400'
                            : entry.kind === 'warn'
                            ? 'text-amber-300'
                            : 'text-[#CBD5E1]'
                        }`}
                      >
                        <span className="break-all">
                          [{entry.kind}] {entry.message}
                        </span>
                        {entry.count > 1 && <span className="text-[10px] text-[#64748B] shrink-0">×{entry.count}</span>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <textarea
            value={effectiveCode}
            onChange={(e) => {
              setRuntimeErrors([]);
              setEditedCode(e.target.value);
            }}
            spellCheck={false}
            className="w-full h-[420px] p-3.5 bg-[#0F172A] text-[#E2E8F0] font-mono text-xs leading-relaxed focus:outline-none resize-none overflow-auto block"
          />
        )}
      </div>

      {expanded && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-6xl h-[88vh] rounded-xl bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] overflow-hidden flex flex-col shadow-2xl">
            <div className="px-4 py-2.5 border-b border-[#E2E8F0] dark:border-[#283852] bg-[#EAEFF5] dark:bg-[#182438] flex items-center justify-between">
              <span className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#93C5FD]">
                {tr('Веб-студия Архи · Полный предпросмотр', 'Архи вэб-студи · Бүтэн урьдчилан харалт', 'Archi Web Studio · Full preview')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="px-2.5 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-medium text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr('Скачать .html', '.html татах', 'Download .html')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="p-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              title={tr('Полный предпросмотр сайта Архи', 'Архи вэбсайтын бүтэн урьдчилан харалт', 'Archi Full Website Preview')}
              srcDoc={previewHtml}
              sandbox="allow-scripts"
              className="flex-1 w-full bg-white border-0"
            />
          </div>
        </div>
      )}
    </>
  );
};

export const KaTeXMath: React.FC<{ tex: string; displayMode?: boolean }> = ({ tex, displayMode = false }) => {
  const { tr } = useLanguage();
  const [copiedTex, setCopiedTex] = useState(false);

  const html = useMemo(() => {
    try {
      return katex.renderToString(tex.trim(), {
        displayMode,
        throwOnError: false,
        errorColor: '#ef4444',
        trust: false,
        maxExpand: 1000,
        maxSize: 10,
        strict: 'ignore',
      });
    } catch {
      return null;
    }
  }, [tex, displayMode]);

  if (!html) {
    return (
      <span className="font-mono text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/40 px-1.5 py-0.5 rounded text-xs">
        {displayMode ? `$$${tex}$$` : `$${tex}$`}
      </span>
    );
  }

  if (displayMode) {
    const handleCopyTex = () => {
      navigator.clipboard?.writeText(tex.trim());
      setCopiedTex(true);
      setTimeout(() => setCopiedTex(false), 1500);
    };

    return (
      <span className="relative group block my-3 py-2.5 px-3 overflow-x-auto text-center rounded-lg bg-[#EAEFF5] dark:bg-[#101827] border border-[#D8E0EB] dark:border-[#283852] text-[#0F172A] dark:text-[#F1F5F9]">
        <button
          type="button"
          onClick={handleCopyTex}
          title={tr('Скопировать LaTeX-код формулы', 'Томьёоны LaTeX кодыг хуулах', 'Copy formula LaTeX code')}
          className="opacity-70 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded border border-[#CBD5E1] dark:border-[#334155] bg-white/95 dark:bg-[#0F172A]/95 text-[10px] font-mono text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer"
        >
          {copiedTex ? <Check className="w-2.5 h-2.5 text-[#059669]" /> : <Copy className="w-2.5 h-2.5" />}
          <span>{copiedTex ? 'LaTeX ✓' : 'TeX'}</span>
        </button>
        <span dangerouslySetInnerHTML={{ __html: html }} />
      </span>
    );
  }

  return (
    <span
      className="inline-block px-1 align-baseline text-[#1D4ED8] dark:text-[#93C5FD]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

function tokenizeMath(text: string): Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> {
  const tokens: Array<{ type: 'text' | 'inline-math' | 'block-math'; content: string }> = [];
  let remaining = text;
  const mathRegex = /(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|(?<!\$|\w)\$(?!\s|\$|\d+(?:[.,]\d+)?\b)(?:\\\$|[^$\n])+?(?<!\s|\$)\$)/;

  while (remaining.length > 0) {
    const match = remaining.match(mathRegex);
    if (!match || match.index === undefined) {
      tokens.push({ type: 'text', content: remaining });
      break;
    }

    const matchIndex = match.index;
    const matchStr = match[0];

    if (matchIndex > 0) {
      tokens.push({ type: 'text', content: remaining.slice(0, matchIndex) });
    }

    if (matchStr.startsWith('$$') && matchStr.endsWith('$$')) {
      tokens.push({ type: 'block-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('\\[') && matchStr.endsWith('\\]')) {
      tokens.push({ type: 'block-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('\\(') && matchStr.endsWith('\\)')) {
      tokens.push({ type: 'inline-math', content: matchStr.slice(2, -2) });
    } else if (matchStr.startsWith('$') && matchStr.endsWith('$')) {
      tokens.push({ type: 'inline-math', content: matchStr.slice(1, -1) });
    } else {
      tokens.push({ type: 'text', content: matchStr });
    }

    remaining = remaining.slice(matchIndex + matchStr.length);
  }

  return tokens;
}

function renderInlineWithMath(text: string, keyPrefix: string = ''): React.ReactNode[] {
  const mathTokens = tokenizeMath(text);
  const elements: React.ReactNode[] = [];

  mathTokens.forEach((token, tIdx) => {
    const key = `${keyPrefix}-t-${tIdx}`;
    if (token.type === 'block-math') {
      elements.push(<KaTeXMath key={key} tex={token.content} displayMode={true} />);
    } else if (token.type === 'inline-math') {
      elements.push(<KaTeXMath key={key} tex={token.content} displayMode={false} />);
    } else {
      elements.push(...parseInlineMarkdown(token.content, key));
    }
  });

  return elements;
}

function parseInlineMarkdown(text: string, keyPrefix: string): React.ReactNode[] {
  const result: React.ReactNode[] = [];
  const inlineRegex = /(\*\*.*?\*\*|`.*?`|\*.*?\*|__.*?__|(?<![A-Za-z0-9_])_[^_\n]+?_(?![A-Za-z0-9_]))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let subIndex = 0;

  while ((match = inlineRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result.push(
        <React.Fragment key={`${keyPrefix}-txt-${subIndex++}`}>
          {text.slice(lastIndex, match.index)}
        </React.Fragment>
      );
    }

    const matched = match[0];
    if (matched.startsWith('`') && matched.endsWith('`')) {
      result.push(
        <code
          key={`${keyPrefix}-code-${subIndex++}`}
          className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#EAEFF5] dark:bg-[#101827] text-[#3B6FD8] dark:text-[#93C5FD] border border-[#D8E0EB] dark:border-[#283852]"
        >
          {matched.slice(1, -1)}
        </code>
      );
    } else if (
      (matched.startsWith('**') && matched.endsWith('**')) ||
      (matched.startsWith('__') && matched.endsWith('__'))
    ) {
      result.push(
        <strong key={`${keyPrefix}-b-${subIndex++}`} className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {matched.slice(2, -2)}
        </strong>
      );
    } else if (
      (matched.startsWith('*') && matched.endsWith('*')) ||
      (matched.startsWith('_') && matched.endsWith('_'))
    ) {
      result.push(
        <em key={`${keyPrefix}-i-${subIndex++}`} className="italic text-[#334155] dark:text-[#CBD5E1]">
          {matched.slice(1, -1)}
        </em>
      );
    }

    lastIndex = inlineRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key={`${keyPrefix}-end-${subIndex}`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return result;
}

function renderMarkdownWithMath(
  content: string,
  inlineOnly: boolean,
  onAskArchiFix?: (prompt: string) => void
): React.ReactNode {
  if (inlineOnly) {
    return <>{renderInlineWithMath(content, 'inline')}</>;
  }

  const lines = content.split('\n');
  const namedProjectFiles = extractProjectFilesFromMarkdown(content);
  const hasMultiFileWorkspace = namedProjectFiles.length >= 2;
  let workspaceRendered = false;

  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const parsedInfo = parseCodeFenceInfo(trimmed.slice(3));
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const blockCode = codeLines.join('\n');
      const commentPathMatch =
        !parsedInfo.filePath && codeLines.length > 0
          ? codeLines[0].trim().match(/^(?:\/\/|#|<!--|\/\*)\s*(?:file\s*:\s*)?([a-zA-Z0-9_./-]+\.[a-zA-Z0-9]{1,8})\s*(?:-->|\*\/)?$/i)
          : null;
      const effectiveFilePath = parsedInfo.filePath || commentPathMatch?.[1] || null;

      if (hasMultiFileWorkspace && effectiveFilePath) {
        if (!workspaceRendered) {
          workspaceRendered = true;
          elements.push(
            <ProjectWorkspaceCard
              key={`project-ws-${i}`}
              files={namedProjectFiles}
              onAskArchiFix={onAskArchiFix}
            />
          );
        }
      } else if (isRenderableWebsiteCode(parsedInfo.lang, blockCode)) {
        elements.push(
          <WebsiteArtifactCard
            key={`site-block-${i}`}
            code={blockCode}
            onAskArchiFix={onAskArchiFix}
          />
        );
      } else {
        elements.push(
          <CodeSnippetCard
            key={`code-block-${i}`}
            lang={parsedInfo.lang}
            filePath={effectiveFilePath}
            code={blockCode}
            onAskArchiFix={onAskArchiFix}
          />
        );
      }
      continue;
    }

    if (trimmed === '$$' || trimmed === '\\[') {
      const closing = trimmed === '$$' ? '$$' : '\\]';
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== closing) {
        mathLines.push(lines[i]);
        i++;
      }
      i++;
      elements.push(
        <KaTeXMath key={`katex-multiline-${i}`} tex={mathLines.join('\n')} displayMode={true} />
      );
      continue;
    }

    if (
      (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) ||
      (trimmed.startsWith('\\[') && trimmed.endsWith('\\]') && trimmed.length > 4)
    ) {
      const tex = trimmed.slice(2, -2);
      elements.push(<KaTeXMath key={`katex-block-${i}`} tex={tex} displayMode={true} />);
      i++;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|') && lines[i + 1]?.includes('---')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      elements.push(renderTable(tableLines, `tbl-${i}`));
      continue;
    }

    if (trimmed.startsWith('# ')) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-4 mb-2 pb-1.5 border-b border-[#D8E0EB] dark:border-[#283852]">
          {renderInlineWithMath(trimmed.slice(2), `h1-${i}`)}
        </h1>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-base sm:text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-3.5 mb-1.5">
          {renderInlineWithMath(trimmed.slice(3), `h2-${i}`)}
        </h2>
      );
      i++;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-sm sm:text-base font-semibold text-[#3B6FD8] dark:text-[#5B8DEF] mt-3 mb-1">
          {renderInlineWithMath(trimmed.slice(4), `h3-${i}`)}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <blockquote
          key={`quote-${i}`}
          className="my-3 px-4 py-2.5 rounded-lg border border-[#D8E0EB] dark:border-[#283852] bg-[#EAEFF5]/60 dark:bg-[#101827]/70 text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] italic"
        >
          {renderInlineWithMath(quoteLines.join(' '), `quote-${i}`)}
        </blockquote>
      );
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const isNumbered = /^\d+\.\s+/.test(trimmed);
      const listItems: string[] = [];

      while (
        i < lines.length &&
        lines[i].trim() &&
        (/^[-*•]\s+/.test(lines[i].trim()) || /^\d+\.\s+/.test(lines[i].trim()))
      ) {
        const itemLine = lines[i].trim().replace(/^([-*•]|\d+\.)\s+/, '');
        listItems.push(itemLine);
        i++;
      }

      if (isNumbered) {
        elements.push(
          <ol key={`ol-${i}`} className="my-2 space-y-1.5 pl-5 list-decimal text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1]">
            {listItems.map((item, idx) => (
              <li key={`ol-item-${idx}`} className="leading-relaxed">
                {renderInlineWithMath(item, `ol-item-${i}-${idx}`)}
              </li>
            ))}
          </ol>
        );
      } else {
        elements.push(
          <ul key={`ul-${i}`} className="my-2 space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-[#334155] dark:text-[#CBD5E1] marker:text-[#5B8DEF]">
            {listItems.map((item, idx) => (
              <li key={`ul-item-${idx}`} className="leading-relaxed">
                {renderInlineWithMath(item, `ul-item-${i}-${idx}`)}
              </li>
            ))}
          </ul>
        );
      }
      continue;
    }

    const pLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('$$') &&
      !lines[i].trim().startsWith('\\[') &&
      !lines[i].trim().startsWith('> ') &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      pLines.push(lines[i].trim());
      i++;
    }

    elements.push(
      <p key={`p-${i}`} className="my-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#CBD5E1] leading-relaxed">
        {renderInlineWithMath(pLines.join(' '), `p-${i}`)}
      </p>
    );
  }

  return <>{elements}</>;
}

function renderTable(tableLines: string[], key: string): React.ReactNode {
  if (tableLines.length < 2) return null;

  const parseRow = (line: string) =>
    line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());

  const headers = parseRow(tableLines[0]);
  const rows = tableLines.slice(2).map(parseRow);

  return (
    <div key={key} className="my-3 overflow-x-auto rounded-lg border border-[#D8E0EB] dark:border-[#283852] bg-[#FFFFFF] dark:bg-[#101827]">
      <table className="w-full text-left text-xs text-[#334155] dark:text-[#CBD5E1] divide-y divide-[#D8E0EB] dark:divide-[#283852]">
        <thead className="bg-[#EAEFF5] dark:bg-[#182438] text-[#0F172A] dark:text-[#F1F5F9] font-semibold">
          <tr>
            {headers.map((h, idx) => (
              <th key={`th-${idx}`} className="px-3.5 py-2.5">
                {renderInlineWithMath(h, `th-${idx}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#D8E0EB] dark:divide-[#283852]">
          {rows.map((row, rIdx) => (
            <tr key={`tr-${rIdx}`} className="hover:bg-[#F5F7FA] dark:hover:bg-[#1E2C45]/50 transition-colors">
              {row.map((cell, cIdx) => (
                <td key={`td-${rIdx}-${cIdx}`} className="px-3.5 py-2">
                  {renderInlineWithMath(cell, `td-${rIdx}-${cIdx}`)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
