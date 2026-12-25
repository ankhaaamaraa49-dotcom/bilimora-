import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CornerDownLeft,
  Delete,
  Eraser,
  PenTool,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { FIPI_SUBJECT_META, type FipiSubjectId } from '../data/fipiExamBank.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { evaluateSafeMath } from '../utils/fipiMathEvaluator.ts';

export type FipiWorkspaceToolId = 'none' | 'scratchpad' | 'calculator' | 'reference';

interface FipiWorkspaceToolsProps {
  activeTool: FipiWorkspaceToolId;
  subject: FipiSubjectId;
  onClose: () => void;
  onInsertAnswer: (value: string) => void;
}

function formatCalcResult(val: number): string {
  if (Math.abs(val) < 1e-12) return '0';
  const rounded = Number(val.toPrecision(10));
  return String(rounded);
}

const REFERENCE_SHEETS: Record<FipiSubjectId, { ru: string; mn: string; en: string }> = {
  math: {
    ru: [
      '- **Корни и степени:** $a^m \\cdot a^n = a^{m+n}$, $\\dfrac{a^m}{a^n} = a^{m-n}$, $(a^m)^n = a^{mn}$, $a^{-n} = \\dfrac{1}{a^n}$',
      '- **Квадратное уравнение $ax^2+bx+c=0$:** $D = b^2 - 4ac$, $x_{1,2} = \\dfrac{-b \\pm \\sqrt{D}}{2a}$',
      '- **Логарифмы:** $\\log_a(xy) = \\log_a x + \\log_a y$, $\\log_a\\left(\\frac{x}{y}\\right) = \\log_a x - \\log_a y$, $a^{\\log_a b} = b$',
      '- **Производные:** $(x^n)\' = nx^{n-1}$, $(e^x)\' = e^x$, $(\\ln x)\' = \\frac{1}{x}$, $k_{\\text{кас}} = f\'(x_0)$',
      '- **Геометрия:** $S_{\\triangle} = \\frac{1}{2}ah = \\frac{1}{2}ab\\sin\\gamma$, $a^2+b^2=c^2$, $S_{\\text{круга}}=\\pi R^2$',
    ].join('\n'),
    mn: [
      '- **Зэрэг:** $a^m \\cdot a^n = a^{m+n}$, $\\dfrac{a^m}{a^n} = a^{m-n}$, $a^{-n} = \\dfrac{1}{a^n}$',
      '- **Квадрат тэгшитгэл:** $D = b^2 - 4ac$, $x_{1,2} = \\dfrac{-b \\pm \\sqrt{D}}{2a}$',
      '- **Логарифм:** $\\log_a(xy) = \\log_a x + \\log_a y$, $a^{\\log_a b} = b$',
      '- **Уламжлал:** $(x^n)\' = nx^{n-1}$, $k = f\'(x_0)$',
    ].join('\n'),
    en: [
      '- **Exponents:** $a^m \\cdot a^n = a^{m+n}$, $a^m/a^n = a^{m-n}$, $a^{-n} = 1/a^n$',
      '- **Quadratic:** $D = b^2 - 4ac$, $x_{1,2} = (-b \\pm \\sqrt{D})/(2a)$',
      '- **Logarithms:** $\\log_a(xy) = \\log_a x + \\log_a y$, $a^{\\log_a b} = b$',
      '- **Derivatives:** $(x^n)\' = nx^{n-1}$, tangent slope $k = f\'(x_0)$',
    ].join('\n'),
  },
  physics: {
    ru: [
      '- **Константы ФИПИ:** $g = 10\\text{ м/с}^2$, $\\rho_{\\text{воды}} = 1000\\text{ кг/м}^3$, $c_{\\text{воды}} = 4200\\text{ Дж/(кг}\\cdot^\\circ\\text{C)}$, $R = 8.31\\text{ Дж/(моль}\\cdot\\text{К)}$',
      '- **Механика:** $F_{\\text{упр}} = k\\Delta x$, $F_A = \\rho g V$, $a_c = \\frac{v^2}{R} = \\omega^2 R$, $T = 2\\pi\\sqrt{\\frac{l}{g}}$',
      '- **Термодинамика:** $Q = cm\\Delta t$, $pV = \\nu RT$, $\\eta_{\\max} = 1 - \\frac{T_х}{T_н}$',
      '- **Электричество и оптика:** $I = \\frac{U}{R}$, $P = UI = I^2 R$, $n_1\\sin\\alpha = n_2\\sin\\beta$, $E_{\\phi} = A_{\\text{вых}} + E_{k\\max}$',
    ].join('\n'),
    mn: [
      '- **Тогтмолууд:** $g = 10\\text{ м/с}^2$, $\\rho_{\\text{ус}} = 1000\\text{ кг/м}^3$, $c_{\\text{ус}} = 4200$, $R = 8.31$',
      '- **Механик:** $F = k\\Delta x$, $F_A = \\rho g V$, $T = 2\\pi\\sqrt{l/g}$',
      '- **Дулаан ба цахилгаан:** $Q = cm\\Delta t$, $I = U/R$, $P = UI$',
      '- **Оптик ба квант:** $n_1\\sin\\alpha = n_2\\sin\\beta$, $E_{\\phi} = A + E_{k\\max}$',
    ].join('\n'),
    en: [
      '- **FIPI Constants:** $g = 10\\text{ m/s}^2$, $\\rho_{\\text{water}} = 1000\\text{ kg/m}^3$, $c_{\\text{water}} = 4200\\text{ J/(kg}\\cdot^\\circ\\text{C)}$, $R = 8.31$',
      '- **Mechanics:** $F = k\\Delta x$, $F_A = \\rho g V$, $T = 2\\pi\\sqrt{l/g}$',
      '- **Thermo & Circuits:** $Q = cm\\Delta t$, $I = U/R$, $P = UI = I^2 R$',
      '- **Optics & Quantum:** $n_1\\sin\\alpha = n_2\\sin\\beta$, $E_{\\text{photon}} = A + E_{k\\max}$',
    ].join('\n'),
  },
  chemistry: {
    ru: [
      '- **Количество вещества:** $n = \\frac{m}{M} = \\frac{V}{V_m}$ ($V_m = 22.4\\text{ л/моль}$ при н.у.), $N_A = 6.02 \\cdot 10^{23}\\text{ моль}^{-1}$',
      '- **Молярные массы (г/моль):** $\\text{H}=1, \\text{C}=12, \\text{N}=14, \\text{O}=16, \\text{Na}=23, \\text{S}=32, \\text{Cl}=35.5, \\text{Fe}=56, \\text{Cu}=64$',
      '- **Растворы:** $\\omega = \\frac{m_{\\text{в-ва}}}{m_{\\text{р-ра}}} \\cdot 100\\%$; при разбавлении водой $m_{\\text{соли}} = \\text{const}$',
      '- **Гидролиз и осадки:** сильное основание + слабая кислота $\\to \\text{pH}>7$; $\\text{Ba}^{2+} + \\text{SO}_4^{2-} \\to \\text{BaSO}_4\\downarrow$ (белый)',
    ].join('\n'),
    mn: [
      '- **Моль:** $n = m/M = V/22.4$, $N_A = 6.02 \\cdot 10^{23}$',
      '- **Массууд:** $\\text{Fe}=56, \\text{Cu}=64, \\text{O}=16, \\text{C}=12, \\text{S}=32$',
      '- **Уусмал:** $\\omega = m_{\\text{бодис}}/m_{\\text{уусмал}} \\cdot 100\\%$',
    ].join('\n'),
    en: [
      '- **Moles:** $n = m/M = V/22.4$ (STP), $N_A = 6.02 \\cdot 10^{23}$',
      '- **Molar Masses:** $\\text{Fe}=56, \\text{Cu}=64, \\text{O}=16, \\text{C}=12, \\text{S}=32$',
      '- **Solutions:** $\\omega = (m_{\\text{solute}} / m_{\\text{solution}})\\cdot 100\\%$',
    ].join('\n'),
  },
  informatics: {
    ru: [
      '- **Степени двойки:** $2^5=32,\\; 2^6=64,\\; 2^7=128,\\; 2^8=256,\\; 2^{10}=1024,\\; 2^{16}=65536$',
      '- **Единицы:** $1\\text{ байт} = 8\\text{ бит}$, $1\\text{ Кбайт} = 1024\\text{ байт}$, UTF-16 = $2\\text{ байта/символ}$',
      '- **Растр и звук:** $N = 2^i$, $I_{\\text{изобр}} = W \\cdot H \\cdot i$, $I_{\\text{звук}} = k \\cdot f \\cdot i \\cdot t$',
      '- **Законы логики:** $\\neg(A \\land B) = \\neg A \\lor \\neg B$, $\\neg(A \\lor B) = \\neg A \\land \\neg B$, $A \\to B = \\neg A \\lor B$',
    ].join('\n'),
    mn: [
      '- **2-ын зэрэг:** $2^7=128,\\; 2^8=256,\\; 2^{10}=1024,\\; 2^{16}=65536$',
      '- **Нэгж:** $1\\text{ байт} = 8\\text{ бит}$, $1\\text{ Кбайт} = 1024\\text{ байт}$',
      '- **Зураг ба логик:** $N = 2^i$, $I = W \\cdot H \\cdot i$, $A \\to B = \\neg A \\lor B$',
    ].join('\n'),
    en: [
      '- **Powers of 2:** $2^7=128,\\; 2^8=256,\\; 2^{10}=1024,\\; 2^{16}=65536$',
      '- **Storage:** $1\\text{ byte} = 8\\text{ bits}$, $1\\text{ KB} = 1024\\text{ B}$, UTF-16 = $2\\text{ B/char}$',
      '- **Media & Logic:** $N = 2^i$, $I = W \\cdot H \\cdot i$, $A \\to B \\equiv \\neg A \\lor B$',
    ].join('\n'),
  },
  biology: {
    ru: [
      '- **Правило Чаргаффа (ДНК):** $\\%A = \\%T$, $\\%G = \\%C$, $\\%A + \\%T + \\%G + \\%C = 100\\%$',
      '- **Генетический код:** $1\\text{ аминокислота} = 1\\text{ триплет} = 3\\text{ нуклеотида}$ (иРНК)',
      '- **Энергетический обмен:** $1\\text{ глюкоза} \\to 2\\text{ АТФ (гликолиз)} + 36\\text{ АТФ (О}_2\\text{)} = 38\\text{ АТФ}$',
      '- **Деление и экология:** соматическая клетка $2n$, гамета $n$; правило Линдемана — на следующий уровень переходит $10\\%$ энергии',
    ].join('\n'),
    mn: [
      '- **Чаргаффы дүрэм:** $A = T$, $G = C$, нийлбэр $100\\%$',
      '- **Ген код:** $1\\text{ амин хүчил} = 3\\text{ нуклеотид}$',
      '- **Энерги:** $2\\text{ АТФ} + 36\\text{ АТФ} = 38\\text{ АТФ}$; Линдеман $10\\%$',
    ].join('\n'),
    en: [
      '- **Chargaff Rule:** $A = T$, $G = C$, total $100\\%$',
      '- **Genetic Code:** $1\\text{ amino acid} = 1\\text{ codon} = 3\\text{ nucleotides}$',
      '- **Respiration & Ecology:** $2 + 36 = 38\\text{ ATP}$ per glucose; $10\\%$ trophic energy rule',
    ].join('\n'),
  },
};

const PEN_COLORS = [
  { id: 'blue', hex: '#2563EB', label: 'Синий' },
  { id: 'emerald', hex: '#059669', label: 'Зелёный' },
  { id: 'red', hex: '#DC2626', label: 'Красный' },
  { id: 'amber', hex: '#D97706', label: 'Оранжевый' },
];

export const FipiWorkspaceTools: React.FC<FipiWorkspaceToolsProps> = ({
  activeTool,
  subject,
  onClose,
  onInsertAnswer,
}) => {
  const { lang, tr } = useLanguage();

  // Scratchpad canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [penColor, setPenColor] = useState('#2563EB');
  const [eraserMode, setEraserMode] = useState(false);

  // Scientific calculator state
  const [calcExpr, setCalcExpr] = useState('');
  const [angleMode, setAngleMode] = useState<'deg' | 'rad'>('deg');
  const [calcEvaluated, setCalcEvaluated] = useState<string | null>(null);

  // Reference subject tab (automatically resets to active task subject when task subject changes)
  const [refSubjectState, setRefSubjectState] = useState<{
    base: FipiSubjectId;
    chosen: FipiSubjectId;
  }>({ base: subject, chosen: subject });
  const refSubject = refSubjectState.base === subject ? refSubjectState.chosen : subject;

  if (activeTool === 'none') return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    if (!pt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPtRef.current = pt;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasPoint(e);
    if (!canvas || !ctx || !pt) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (eraserMode) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 18;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = 2.6;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const liveCalcValue = evaluateSafeMath(calcExpr, angleMode);
  const displayResult =
    calcEvaluated !== null
      ? calcEvaluated
      : liveCalcValue !== null
      ? formatCalcResult(liveCalcValue)
      : null;

  const appendCalc = (snippet: string) => {
    setCalcEvaluated(null);
    setCalcExpr((prev) => prev + snippet);
  };

  const handleCalcEquals = () => {
    if (liveCalcValue === null) return;
    const formatted = formatCalcResult(liveCalcValue);
    setCalcExpr(formatted);
    setCalcEvaluated(formatted);
  };

  return (
    <div className="rounded-xl border border-[#CBD5E1] dark:border-[#2E3440] bg-[#F8FAFC] dark:bg-[#0D1016] p-4 space-y-3">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-2.5">
        <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
          {activeTool === 'scratchpad' && (
            <>
              <PenTool className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>{tr('Черновик КИМ (рисование формул и схем)', 'Ноорог самбар', 'Exam Scratchpad')}</span>
            </>
          )}
          {activeTool === 'calculator' && (
            <>
              <Calculator className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>{tr('Научный калькулятор ФИПИ', 'Шинжлэх ухааны тооны машин', 'Scientific Calculator')}</span>
            </>
          )}
          {activeTool === 'reference' && (
            <>
              <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>{tr('Справочные материалы ФИПИ', 'ФИПИ лавлах материал', 'FIPI Reference Sheet')}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          aria-label={tr('Закрыть инструмент', 'Хаах', 'Close tool')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tool 1: Canvas Scratchpad */}
      {activeTool === 'scratchpad' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {PEN_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setEraserMode(false);
                    setPenColor(c.hex);
                  }}
                  aria-label={c.label}
                  className={`w-6 h-6 rounded-md border cursor-pointer transition-transform ${
                    !eraserMode && penColor === c.hex
                      ? 'border-[#0F172A] dark:border-white scale-110'
                      : 'border-[#CBD5E1] dark:border-[#262A33]'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <button
                type="button"
                onClick={() => setEraserMode((prev) => !prev)}
                className={`px-2.5 py-1 rounded-md border text-xs font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  eraserMode
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                    : 'bg-white dark:bg-[#121418] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>{tr('Ластик', 'Баллуур', 'Eraser')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleClearCanvas}
              className="px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{tr('Очистить лист', 'Цэвэрлэх', 'Clear')}</span>
            </button>
          </div>

          <div
            className="rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#090B10] overflow-hidden touch-none"
            style={{
              backgroundImage:
                'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <canvas
              ref={canvasRef}
              width={860}
              height={240}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="w-full h-48 sm:h-56 cursor-crosshair block"
            />
          </div>
        </div>
      )}

      {/* Tool 2: Scientific Calculator */}
      {activeTool === 'calculator' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={calcExpr}
              onChange={(e) => {
                setCalcEvaluated(null);
                setCalcExpr(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCalcEquals();
                }
              }}
              placeholder={tr('Например: 4200 * 2 * 40 / 1000 или sqrt(225)', 'Ж.нь: sqrt(225) эсвэл 12^2', 'e.g. sqrt(225) or 12^2 / 8')}
              className="flex-1 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-white dark:bg-[#121418] text-sm font-mono tabular-nums text-[#0F172A] dark:text-[#F4F1EA]"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAngleMode((prev) => (prev === 'deg' ? 'rad' : 'deg'))}
                className="px-2.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-mono font-semibold text-[#475569] dark:text-[#B8B3A8] cursor-pointer"
              >
                {angleMode.toUpperCase()}
              </button>
              <div className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm font-mono font-bold tabular-nums min-w-[90px] text-right text-[#1D4ED8] dark:text-[#60A5FA]">
                {displayResult ?? '—'}
              </div>
              <button
                type="button"
                disabled={displayResult === null}
                onClick={() => {
                  if (displayResult !== null) onInsertAnswer(displayResult);
                }}
                className="px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
                <span>{tr('В ответ', 'Хариу руу', 'Use Result')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5 font-mono text-xs tabular-nums">
            {[
              { label: 'sqrt(', add: 'sqrt(' },
              { label: 'x²', add: '^2' },
              { label: '^', add: '^' },
              { label: '(', add: '(' },
              { label: ')', add: ')' },
              { label: 'sin', add: 'sin(' },
              { label: 'cos', add: 'cos(' },
              { label: 'log2', add: 'log2(' },
              { label: '7', add: '7' },
              { label: '8', add: '8' },
              { label: '9', add: '9' },
              { label: '÷', add: '/' },
              { label: 'ln', add: 'ln(' },
              { label: 'log10', add: 'log10(' },
              { label: 'π', add: 'pi' },
              { label: '2^', add: '2^' },
              { label: '4', add: '4' },
              { label: '5', add: '5' },
              { label: '6', add: '6' },
              { label: '×', add: '*' },
              { label: '1', add: '1' },
              { label: '2', add: '2' },
              { label: '3', add: '3' },
              { label: '-', add: '-' },
              { label: '0', add: '0' },
              { label: '.', add: '.' },
              { label: '+', add: '+' },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => appendCalc(btn.add)}
                className="py-1.5 px-2 rounded-md border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#1D4ED8] text-[#0F172A] dark:text-[#F4F1EA] font-semibold cursor-pointer"
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCalcEvaluated(null);
                setCalcExpr((prev) => prev.slice(0, -1));
              }}
              aria-label="Backspace"
              className="py-1.5 px-2 rounded-md border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] flex items-center justify-center cursor-pointer"
            >
              <Delete className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCalcExpr('');
                setCalcEvaluated(null);
              }}
              className="py-1.5 px-2 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer"
            >
              C
            </button>
            <button
              type="button"
              onClick={handleCalcEquals}
              className="col-span-3 py-1.5 px-2 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold cursor-pointer"
            >
              =
            </button>
          </div>
        </div>
      )}

      {/* Tool 3: Official Reference Sheet */}
      {activeTool === 'reference' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(FIPI_SUBJECT_META) as FipiSubjectId[]).map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setRefSubjectState({ base: subject, chosen: sid })}
                className={`px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer whitespace-nowrap ${
                  refSubject === sid
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                    : 'bg-white dark:bg-[#121418] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                {FIPI_SUBJECT_META[sid].label[lang]}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA]">
            <ScientificMarkdown content={REFERENCE_SHEETS[refSubject][lang]} />
          </div>
        </div>
      )}
    </div>
  );
};
