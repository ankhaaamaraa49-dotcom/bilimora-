import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Trash2, Download, Wrench, Undo2, PenTool, Minus, Square, Circle, Eraser, Grid } from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { InnovationHandoff } from './innovationProgress.ts';

interface InventionReview {
  consultantNote: string;
  mathChecks: Array<{ metric: string; status: 'ok' | 'warning'; comment: string }>;
  risks: string[];
  engineeringQuestions: string[];
  suggestedTest: string;
}

interface InventionStudioPanelProps {
  handoff?: InnovationHandoff | null;
  onReviewed?: () => void;
}

type Tool = 'pen' | 'line' | 'rect' | 'circle' | 'eraser';

const COLORS = ['#1D4ED8', '#0F172A', '#059669', '#DC2626'];

export const InventionStudioPanel: React.FC<InventionStudioPanelProps> = ({ handoff, onReviewed }) => {
  const { lang, tr } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const [undoCount, setUndoCount] = useState(0);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState(COLORS[0]);
  const [showGrid, setShowGrid] = useState(true);

  const [title, setTitle] = useState(() => tr('Атмосферный сборщик влаги', 'Агаараас чийг цуглуулагч', 'Atmospheric Moisture Harvester'));
  const [problem, setProblem] = useState(() =>
    tr('Нехватка питьевой воды в засушливых горных и степных районах без сети электроснабжения.', 'Цахилгааны сүлжээгүй хуурай бүс нутгийн ундны усны хомсдол.', 'Clean water scarcity in arid off-grid steppe and mountain regions.')
  );
  const [concept, setConcept] = useState(() =>
    tr('Пассивная радиационная поверхность охлаждения + гидрофобные рёбра конденсации с накопителем под солнечным тентом.', 'Пассив цацрагийн хөргөлттэй гадаргуу + нарны сүүдрэвч дорх конденсацын сав.', 'Passive radiative cooling surface paired with hydrophobic condensation fins feeding a shaded gravity tank.')
  );
  const [massKg, setMassKg] = useState('18');
  const [powerW, setPowerW] = useState('25');
  const [efficiencyPct, setEfficiencyPct] = useState('64');
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState<InventionReview | null>(null);

  useEffect(() => {
    if (handoff?.title || handoff?.problem) {
      if (handoff.title) setTitle(handoff.title);
      if (handoff.problem) setProblem(handoff.problem);
      setReview(null);
    }
  }, [handoff?.token, handoff?.title, handoff?.problem]);

  // Live feasibility estimate
  const feasibility = useMemo(() => {
    const m = Math.max(0.1, Number(massKg) || 1);
    const p = Math.max(0, Number(powerW) || 0);
    const e = Math.max(0, Math.min(100, Number(efficiencyPct) || 0));
    const powerToMass = p / m;
    const score = Math.max(
      12,
      Math.min(
        98,
        Math.round(e * 0.65 + (powerToMass <= 12 ? 25 : powerToMass <= 30 ? 15 : 4) + (m <= 50 ? 10 : 3))
      )
    );
    return { powerToMass, score, realistic: e <= 85 && powerToMass <= 40 };
  }, [massKg, powerW, efficiencyPct]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const pushHistory = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current = [...historyRef.current.slice(-19), ctx.getImageData(0, 0, canvas.width, canvas.height)];
    setUndoCount(historyRef.current.length);
  };

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushHistory();
    const pt = getCoords(e);
    drawingRef.current = true;
    startPtRef.current = pt;
    snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 14;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
    }

    if (tool === 'pen' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !startPtRef.current) return;
    const pt = getCoords(e);

    if (tool === 'pen' || tool === 'eraser') {
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      return;
    }

    if (snapshotRef.current) {
      ctx.putImageData(snapshotRef.current, 0, 0);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    if (tool === 'line') {
      ctx.moveTo(startPtRef.current.x, startPtRef.current.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    } else if (tool === 'rect') {
      ctx.strokeRect(
        startPtRef.current.x,
        startPtRef.current.y,
        pt.x - startPtRef.current.x,
        pt.y - startPtRef.current.y
      );
    } else if (tool === 'circle') {
      const rx = Math.hypot(pt.x - startPtRef.current.x, pt.y - startPtRef.current.y);
      ctx.arc(startPtRef.current.x, startPtRef.current.y, rx, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const endDraw = () => {
    drawingRef.current = false;
    startPtRef.current = null;
    snapshotRef.current = null;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) ctx.globalCompositeOperation = 'source-over';
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length === 0) return;
    const prev = historyRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setUndoCount(historyRef.current.length);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    pushHistory();
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const exportSketch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bilimora-invention-blueprint.png';
    a.click();
  };

  const handleConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const data = await apiFetch<InventionReview>('/api/innovation/invention-review', {
        method: 'POST',
        body: {
          title: title.trim(),
          problem: problem.trim(),
          concept: concept.trim(),
          constraints: {
            massKg: Number(massKg) || undefined,
            powerW: Number(powerW) || undefined,
            efficiencyPct: Number(efficiencyPct) || undefined,
          },
          lang,
        },
        skipAuthPrompt: true,
      });
      setReview(data);
      onReviewed?.();
    } finally {
      setLoading(false);
    }
  };

  const toolBtns: Array<{ id: Tool; icon: React.ReactNode; label: string }> = [
    { id: 'pen', icon: <PenTool className="w-3.5 h-3.5" />, label: tr('Перо', 'Үзэг', 'Pen') },
    { id: 'line', icon: <Minus className="w-3.5 h-3.5" />, label: tr('Линия', 'Шулуун', 'Line') },
    { id: 'rect', icon: <Square className="w-3.5 h-3.5" />, label: tr('Блок', 'Дөрвөлжин', 'Box') },
    { id: 'circle', icon: <Circle className="w-3.5 h-3.5" />, label: tr('Круг', 'Тойрог', 'Circle') },
    { id: 'eraser', icon: <Eraser className="w-3.5 h-3.5" />, label: tr('Ластик', 'Баллуур', 'Eraser') },
  ];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
          {tr('Идея 08 · Архи — технический консультант, а не автор изобретения', 'Санаа 08 · Архи нь зохион бүтээгч биш, техникийн зөвлөх', 'Idea 08 · Archi acts as technical consultant, not the author')}
        </p>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Invention Studio
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleConsult} className="lg:col-span-6 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tr('Название изобретения', 'Бүтээлийн нэр', 'Invention title')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <textarea
            rows={2}
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder={tr('Какую проблему решает?', 'Ямар асуудлыг шийдэх вэ?', 'Problem statement')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <textarea
            rows={3}
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            placeholder={tr('Принцип работы и конструкция', 'Ажиллах зарчим ба бүтэц', 'Engineering concept')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <div className="grid grid-cols-3 gap-2">
            <label className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('Масса (кг)', 'Масс (кг)', 'Mass (kg)')}
              <input type="number" min="0.1" step="0.5" value={massKg} onChange={(e) => setMassKg(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] tabular-nums" />
            </label>
            <label className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('Мощность (Вт)', 'Чадал (Вт)', 'Power (W)')}
              <input type="number" min="0" value={powerW} onChange={(e) => setPowerW(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] tabular-nums" />
            </label>
            <label className="text-[11px] text-[#64748B] dark:text-[#848077]">
              {tr('КПД (%)', 'АҮК (%)', 'Efficiency (%)')}
              <input type="number" min="1" max="100" value={efficiencyPct} onChange={(e) => setEfficiencyPct(e.target.value)} className="mt-1 w-full px-2.5 py-1.5 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] tabular-nums" />
            </label>
          </div>

          {/* Live Feasibility Gauge */}
          <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#64748B] dark:text-[#848077]">
                {tr('Удельная мощность:', 'Хувийн чадал:', 'Power/Mass:')} {feasibility.powerToMass.toFixed(1)} W/kg
              </span>
              <span className={feasibility.realistic ? 'text-emerald-600 dark:text-emerald-400 font-bold tabular-nums' : 'text-amber-600 dark:text-amber-400 font-bold tabular-nums'}>
                {tr('Индекс реализма:', 'Бодит байдлын индекс:', 'Feasibility:')} {feasibility.score}/100
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden">
              <div
                className={`h-full transition-all ${feasibility.realistic ? 'bg-emerald-500' : 'bg-amber-500'}`}
                style={{ width: `${feasibility.score}%` }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
            <span>{tr('Запросить тех. консультацию Архи', 'Архигаас техникийн зөвлөгөө авах', 'Ask Archi for engineering review')}</span>
          </button>
        </form>

        {/* Multi-Tool Blueprint Studio */}
        <div className="lg:col-span-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1">
              {toolBtns.map((tb) => (
                <button
                  key={tb.id}
                  type="button"
                  onClick={() => setTool(tb.id)}
                  title={tb.label}
                  className={`p-1.5 rounded-md border cursor-pointer ${
                    tool === tb.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  {tb.icon}
                </button>
              ))}
              <div className="flex items-center gap-1 pl-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setColor(c);
                      if (tool === 'eraser') setTool('pen');
                    }}
                    aria-label={c}
                    className={`w-4 h-4 rounded-full cursor-pointer border ${color === c ? 'ring-2 ring-offset-1 ring-[#1D4ED8] border-white' : 'border-[#CBD5E1]'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setShowGrid((g) => !g)} title={tr('Сетка', 'Тор', 'Grid')} className={`p-1.5 rounded border cursor-pointer ${showGrid ? 'border-[#1D4ED8] text-[#1D4ED8]' : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B]'}`}>
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={handleUndo} disabled={undoCount === 0} title={tr('Отменить', 'Буцаах', 'Undo')} className="p-1.5 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] hover:text-[#0F172A] disabled:opacity-40 cursor-pointer">
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={exportSketch} className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
              <button type="button" onClick={clearCanvas} className="text-[#64748B] hover:text-red-600 flex items-center gap-1 cursor-pointer">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            className={`relative rounded-xl border border-[#CBD5E1] dark:border-[#262A33] overflow-hidden bg-white dark:bg-[#0B0C0E] ${
              showGrid
                ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#262a33_1px,transparent_1px)] [background-size:18px_18px]'
                : ''
            }`}
          >
            <canvas
              ref={canvasRef}
              width={560}
              height={280}
              onPointerDown={startDraw}
              onPointerMove={moveDraw}
              onPointerUp={endDraw}
              onPointerLeave={endDraw}
              className="w-full h-[250px] cursor-crosshair touch-none block"
            />
          </div>
          <p className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            {tr('Инженерный чертёж · Перо, линии, блоки, круги, отмена и экспорт PNG', 'Инженерийн зураг · Үзэг, шулуун, блок, тойрог, буцаах, PNG татах', 'Blueprint canvas · Pen, lines, boxes, circles, undo & PNG export')}
          </p>
        </div>
      </div>

      {review && (
        <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-4">
          <p className="text-sm text-[#0F172A] dark:text-[#F4F1EA]">{review.consultantNote}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {review.mathChecks.map((m, i) => (
              <div key={i} className={`p-3 rounded-lg border text-xs ${m.status === 'warning' ? 'border-amber-500/40 bg-amber-500/5' : 'border-emerald-500/40 bg-emerald-500/5'}`}>
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA]">{m.metric}</div>
                <p className="mt-1 text-[#475569] dark:text-[#B8B3A8]">{m.comment}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <h4 className="font-mono text-amber-600 dark:text-amber-400 mb-1.5">{tr('Риски', 'Эрсдэлүүд', 'Risks')}</h4>
              <ul className="list-disc list-inside space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                {review.risks.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] mb-1.5">{tr('Вопросы инженеру', 'Инженерийн асуултууд', 'Engineering Questions')}</h4>
              <ul className="list-disc list-inside space-y-1 text-[#0F172A] dark:text-[#F4F1EA]">
                {review.engineeringQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8] pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
            <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{tr('Первый стендовый тест:', 'Эхний туршилт:', 'First bench test:')}</strong> {review.suggestedTest}
          </p>
        </div>
      )}
    </div>
  );
};
