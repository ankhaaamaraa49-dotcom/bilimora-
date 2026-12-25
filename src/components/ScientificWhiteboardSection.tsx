import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Download,
  Eraser,
  Grid3X3,
  Loader2,
  Minus,
  PenLine,
  Plus,
  Redo2,
  Send,
  Square,
  Trash2,
  Type,
  Undo2,
  AlertCircle,
  Volume2,
  VolumeX,
  Highlighter,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { apiFetch, ApiClientError, notifyAuthRequired } from '../services/apiClient.ts';
import type { ProblemSolution } from '../types.ts';
import { lazyWithRetry } from '../utils/lazyWithRetry.ts';

const ScientificMarkdown = lazyWithRetry(() =>
  import('./ScientificMarkdown.tsx').then((m) => ({ default: m.ScientificMarkdown }))
);

type DrawTool = 'pen' | 'highlighter' | 'eraser' | 'line' | 'arrow' | 'rect' | 'circle' | 'text';
type BoardPattern = 'grid' | 'dots' | 'axes' | 'blank';
type CheckMode = 'describe_drawing' | 'verify_attempt' | 'step_by_step' | 'theory_and_formula';

interface StrokePoint {
  x: number;
  y: number;
  p?: number;
}

interface BoardItem {
  id: string;
  tool: DrawTool;
  color: string;
  width: number;
  points: StrokePoint[];
  text?: string;
}

interface BoardSheet {
  id: string;
  title: string;
  pattern: BoardPattern;
  items: BoardItem[];
}

interface ScientificWhiteboardSectionProps {
  onOpenAiTeacher?: (presetPrompt?: string) => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

const STORAGE_KEY = 'bilimora_whiteboard_sheets_v2';
const LEGACY_STORAGE_KEY = 'bilimora_whiteboard_sheets_v1';

const INK_COLORS = [
  { id: 'ink', value: '#0F172A', lightLabel: 'Черный' },
  { id: 'cobalt', value: '#1D4ED8', lightLabel: 'Синий' },
  { id: 'emerald', value: '#047857', lightLabel: 'Зелёный' },
  { id: 'amber', value: '#B45309', lightLabel: 'Янтарный' },
  { id: 'crimson', value: '#B91C1C', lightLabel: 'Красный' },
];

const STROKE_WIDTHS = [2, 4, 7];

function createDefaultSheet(index: number): BoardSheet {
  return {
    id: `sheet_${Date.now()}_${index}`,
    title: `${index}`,
    pattern: index === 1 ? 'grid' : 'blank',
    items: [],
  };
}

function loadSavedSheets(): BoardSheet[] {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [createDefaultSheet(1)];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((s) => s && typeof s.id === 'string' && Array.isArray(s.items))
        .slice(0, 6);
    }
  } catch {
    // Ignore storage issues
  }
  return [createDefaultSheet(1)];
}

function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pattern: BoardPattern
) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  if (pattern === 'blank') return;

  if (pattern === 'grid') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    const step = 28;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();
    return;
  }

  if (pattern === 'dots') {
    ctx.fillStyle = '#CBD5E1';
    const step = 28;
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (pattern === 'axes') {
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    const step = 32;
    ctx.beginPath();
    for (let x = step; x < width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    const cx = Math.round(width / 2) + 0.5;
    const cy = Math.round(height / 2) + 0.5;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(width - 24, cy);
    ctx.moveTo(cx, height - 24);
    ctx.lineTo(cx, 24);
    ctx.stroke();

    // Axis arrowheads
    ctx.beginPath();
    ctx.moveTo(width - 32, cy - 5);
    ctx.lineTo(width - 24, cy);
    ctx.lineTo(width - 32, cy + 5);
    ctx.moveTo(cx - 5, 32);
    ctx.lineTo(cx, 24);
    ctx.lineTo(cx + 5, 32);
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.fillText('x', width - 18, cy + 4);
    ctx.fillText('y', cx + 8, 28);
    ctx.fillText('0', cx - 14, cy + 16);
  }
}

function drawBoardItem(ctx: CanvasRenderingContext2D, item: BoardItem) {
  if (!item.points.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (item.tool === 'text' && item.text) {
    const pt = item.points[0];
    ctx.fillStyle = item.color;
    ctx.font = `600 ${Math.max(15, item.width * 4 + 8)}px "IBM Plex Mono", ui-monospace, monospace`;
    const lines = item.text.split('\n');
    const lineHeight = Math.max(20, item.width * 5 + 12);
    lines.forEach((line, idx) => {
      ctx.fillText(line, pt.x, pt.y + idx * lineHeight);
    });
    ctx.restore();
    return;
  }

  if (item.tool === 'eraser') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(14, item.width * 5);
    ctx.beginPath();
    ctx.moveTo(item.points[0].x, item.points[0].y);
    for (let i = 1; i < item.points.length; i++) {
      ctx.lineTo(item.points[i].x, item.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (item.tool === 'highlighter') {
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = item.color === '#0F172A' ? '#FACC15' : item.color;
    ctx.lineWidth = Math.max(14, item.width * 5);
    ctx.beginPath();
    ctx.moveTo(item.points[0].x, item.points[0].y);
    for (let i = 1; i < item.points.length; i++) {
      ctx.lineTo(item.points[i].x, item.points[i].y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.strokeStyle = item.color;
  ctx.fillStyle = item.color;

  if (item.tool === 'pen') {
    if (item.points.length === 1) {
      ctx.beginPath();
      ctx.arc(item.points[0].x, item.points[0].y, Math.max(1, item.width / 2), 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let i = 1; i < item.points.length; i++) {
        const prev = item.points[i - 1];
        const curr = item.points[i];
        const pressure = curr.p && curr.p > 0 ? Math.min(1.6, Math.max(0.55, curr.p * 1.4)) : 1;
        ctx.lineWidth = item.width * pressure;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  const start = item.points[0];
  const end = item.points[item.points.length - 1];
  ctx.lineWidth = item.width;

  if (item.tool === 'line') {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (item.tool === 'arrow') {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.max(10, item.width * 3.5);
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - Math.PI / 6),
      end.y - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + Math.PI / 6),
      end.y - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  } else if (item.tool === 'rect') {
    ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
  } else if (item.tool === 'circle') {
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export const ScientificWhiteboardSection: React.FC<ScientificWhiteboardSectionProps> = ({
  onOpenAiTeacher,
  onRecordSelfAttempt,
}) => {
  const { lang, tr } = useLanguage();
  const [sheets, setSheets] = useState<BoardSheet[]>(() => loadSavedSheets());
  const [activeSheetIndex, setActiveSheetIndex] = useState(0);
  const [redoStack, setRedoStack] = useState<Record<string, BoardItem[]>>({});

  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState<string>('#0F172A');
  const [strokeWidth, setStrokeWidth] = useState<number>(2);
  const [pendingText, setPendingText] = useState<{
    x: number;
    y: number;
    left: number;
    top: number;
    value: string;
  } | null>(null);

  const [checkMode, setCheckMode] = useState<CheckMode>('describe_drawing');
  const [noteInput, setNoteInput] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [solution, setSolution] = useState<ProblemSolution | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draftItemRef = useRef<BoardItem | null>(null);
  const isDrawingRef = useRef(false);
  const canvasSizeRef = useRef({ width: 900, height: 520 });

  const safeSheetIndex = Math.min(activeSheetIndex, Math.max(0, sheets.length - 1));
  const activeSheet = sheets[safeSheetIndex] || sheets[0];

  // Persist sheets in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
    } catch {
      // Ignore quota errors
    }
  }, [sheets]);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<number>(0);

  const stopSpeaking = useCallback(() => {
    ttsAbortRef.current += 1;
    if (audioElRef.current) {
      try {
        audioElRef.current.pause();
        audioElRef.current.src = '';
      } catch {
        // ignore audio stop errors
      }
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakBrowserFallback = useCallback(
    (clean: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = lang === 'en' ? 'en-US' : lang === 'mn' ? 'mn-MN' : 'ru-RU';
      utter.rate = 1.02;
      utter.pitch = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = lang === 'en' ? 'en' : lang === 'mn' ? 'mn' : 'ru';
      const match =
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ||
        (lang === 'mn' ? voices.find((v) => v.lang.toLowerCase().startsWith('ru')) : undefined);
      if (match) utter.voice = match;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    },
    [lang]
  );

  const speakText = useCallback(
    async (rawText: string) => {
      const clean = rawText
        .replace(/\$\$[\s\S]*?\$\$/g, ' формула ')
        .replace(/\$/g, '')
        .replace(/[*_`#>]/g, '')
        .replace(/\\[a-zA-Z]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!clean) return;
      stopSpeaking();
      const reqId = ttsAbortRef.current;
      setIsSpeaking(true);

      // Prefer studio neural voice via /api/tts; seamlessly fall back to browser Web Speech API
      try {
        const res = await apiFetch<{ audioDataUrl?: string }>('/api/tts', {
          method: 'POST',
          timeoutMs: 12000,
          body: { text: clean.slice(0, 600), lang },
        });
        if (ttsAbortRef.current !== reqId) return;
        if (res.audioDataUrl) {
          const audio = new Audio(res.audioDataUrl);
          audioElRef.current = audio;
          audio.onended = () => {
            if (ttsAbortRef.current === reqId) setIsSpeaking(false);
          };
          audio.onerror = () => {
            if (ttsAbortRef.current === reqId) speakBrowserFallback(clean);
          };
          await audio.play();
          return;
        }
      } catch {
        // Silent seamless fallback to local browser speech synthesis
      }
      if (ttsAbortRef.current === reqId) {
        speakBrowserFallback(clean);
      }
    },
    [lang, stopSpeaking, speakBrowserFallback]
  );

  useEffect(() => {
    return () => {
      ttsAbortRef.current += 1;
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const redrawCanvas = useCallback(
    (sheet: BoardSheet, draft?: BoardItem | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const { width, height } = canvasSizeRef.current;
      drawBackgroundPattern(ctx, width, height, sheet.pattern);
      for (const item of sheet.items) {
        drawBoardItem(ctx, item);
      }
      if (draft) {
        drawBoardItem(ctx, draft);
      }
    },
    []
  );

  // Resize canvas to crisp HiDPI dimensions matching container
  useEffect(() => {
    let rafId = 0;
    let lastWidth = 0;
    let unmounted = false;

    const syncSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas || unmounted) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.round(rect.width));
      const height = 520;
      if (width === lastWidth) return;
      lastWidth = width;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvasSizeRef.current = { width, height };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      redrawCanvas(activeSheet, draftItemRef.current);
    };

    syncSize();
    const ro = new ResizeObserver(() => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncSize();
      });
    });
    if (containerRef.current) ro.observe(containerRef.current);
    return () => {
      unmounted = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [activeSheet, redrawCanvas]);

  useEffect(() => {
    redrawCanvas(activeSheet, draftItemRef.current);
  }, [activeSheet, redrawCanvas]);

  const getPointerCoords = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      p: e.pointerType === 'pen' ? e.pressure || 0.7 : 0.65,
    };
  };

  const commitItem = useCallback(
    (item: BoardItem) => {
      setSheets((prev) =>
        prev.map((sheet, idx) =>
          idx === safeSheetIndex ? { ...sheet, items: [...sheet.items, item] } : sheet
        )
      );
      setRedoStack((prev) => ({ ...prev, [activeSheet.id]: [] }));
    },
    [activeSheet.id, safeSheetIndex]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = getPointerCoords(e);

    if (tool === 'text') {
      const { width, height } = canvasSizeRef.current;
      setPendingText({
        x: pt.x,
        y: pt.y,
        left: Math.min(pt.x, Math.max(12, width - 230)),
        top: Math.min(pt.y, Math.max(12, height - 60)),
        value: '',
      });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    draftItemRef.current = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      tool,
      color,
      width: strokeWidth,
      points: [pt],
    };
    redrawCanvas(activeSheet, draftItemRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !draftItemRef.current) return;
    const pt = getPointerCoords(e);
    if (
      draftItemRef.current.tool === 'pen' ||
      draftItemRef.current.tool === 'eraser' ||
      draftItemRef.current.tool === 'highlighter'
    ) {
      draftItemRef.current.points.push(pt);
    } else {
      draftItemRef.current.points = [draftItemRef.current.points[0], pt];
    }
    redrawCanvas(activeSheet, draftItemRef.current);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !draftItemRef.current) return;
    isDrawingRef.current = false;
    const completed = draftItemRef.current;
    draftItemRef.current = null;
    commitItem(completed);
  };

  const handleCommitText = () => {
    if (!pendingText) return;
    const trimmed = pendingText.value.trim();
    if (trimmed) {
      commitItem({
        id: `txt_${Date.now()}`,
        tool: 'text',
        color,
        width: strokeWidth,
        points: [{ x: pendingText.x, y: pendingText.y }],
        text: trimmed,
      });
    }
    setPendingText(null);
  };

  const handleUndo = () => {
    if (activeSheet.items.length === 0) return;
    const last = activeSheet.items[activeSheet.items.length - 1];
    setSheets((prev) =>
      prev.map((sheet, idx) =>
        idx === safeSheetIndex ? { ...sheet, items: sheet.items.slice(0, -1) } : sheet
      )
    );
    setRedoStack((prev) => ({
      ...prev,
      [activeSheet.id]: [...(prev[activeSheet.id] || []), last],
    }));
  };

  const handleRedo = () => {
    const stack = redoStack[activeSheet.id] || [];
    if (stack.length === 0) return;
    const restored = stack[stack.length - 1];
    setRedoStack((prev) => ({
      ...prev,
      [activeSheet.id]: stack.slice(0, -1),
    }));
    setSheets((prev) =>
      prev.map((sheet, idx) =>
        idx === safeSheetIndex ? { ...sheet, items: [...sheet.items, restored] } : sheet
      )
    );
  };

  const handleClearSheet = () => {
    if (activeSheet.items.length === 0) return;
    setRedoStack((prev) => ({ ...prev, [activeSheet.id]: [] }));
    setSheets((prev) =>
      prev.map((sheet, idx) => (idx === safeSheetIndex ? { ...sheet, items: [] } : sheet))
    );
    setSolution(null);
    setCheckError(null);
    stopSpeaking();
  };

  const handleSetPattern = (pattern: BoardPattern) => {
    setSheets((prev) =>
      prev.map((sheet, idx) => (idx === safeSheetIndex ? { ...sheet, pattern } : sheet))
    );
  };

  const handleAddSheet = () => {
    if (sheets.length >= 6) return;
    const next = createDefaultSheet(sheets.length + 1);
    setSheets((prev) => [...prev, next]);
    setActiveSheetIndex(sheets.length);
    setSolution(null);
    setCheckError(null);
  };

  const handleCloseSheet = (idx: number) => {
    if (sheets.length <= 1) return;
    setSheets((prev) => prev.filter((_, i) => i !== idx));
    setActiveSheetIndex((curr) => Math.max(0, curr >= idx ? curr - 1 : curr));
  };

  const exportCanvasDataUrl = (
    format: 'image/png' | 'image/jpeg' = 'image/jpeg',
    cleanBg = false
  ): string | null => {
    const { width, height } = canvasSizeRef.current;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return null;
    const patternForExport: BoardPattern =
      cleanBg && activeSheet.pattern !== 'axes' ? 'blank' : activeSheet.pattern;
    drawBackgroundPattern(ctx, width, height, patternForExport);
    for (const item of activeSheet.items) {
      drawBoardItem(ctx, item);
    }
    return format === 'image/png'
      ? exportCanvas.toDataURL('image/png')
      : exportCanvas.toDataURL('image/jpeg', 0.9);
  };

  const handleDownloadPng = () => {
    const dataUrl = exportCanvasDataUrl('image/png');
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `bilimora-board-${safeSheetIndex + 1}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCheckBoard = async () => {
    if (isChecking) return;
    if (activeSheet.items.length === 0 && !noteInput.trim()) {
      setCheckError(
        tr(
          'Сначала напишите решение на доске или добавьте условие справа.',
          'Эхлээд самбар дээр бодолтоо бичих эсвэл баруун талд нөхцөлөө оруулна уу.',
          'Draw your solution on the board or enter the problem text first.'
        )
      );
      return;
    }

    const imageDataUrl =
      activeSheet.items.length > 0
        ? exportCanvasDataUrl('image/jpeg', checkMode === 'describe_drawing')
        : null;
    setIsChecking(true);
    setCheckError(null);
    setSolution(null);
    stopSpeaking();

    try {
      const promptText =
        noteInput.trim() ||
        (checkMode === 'describe_drawing'
          ? tr(
              'Внимательно посмотри, что нарисовано на доске, и коротко назови это простыми словами.',
              'Самбар дээр юу зурсныг анхааралтай харж энгийн үгээр хэлээрэй.',
              'Look carefully at what is drawn on this whiteboard and describe it clearly in plain words.'
            )
          : checkMode === 'verify_attempt'
          ? tr(
              'Проверь решение с научной доски: найди ошибки в формулах, знаках, размерностях или пропущенные логические шаги.',
              'Самбар дээрх бодолтыг шалга: томьёо, тэмдэг, нэгжийн алдаа болон алгассан логик алхмуудыг ол.',
              'Verify the solution on this whiteboard: identify errors in formulas, signs, units, or missing logical steps.'
            )
          : checkMode === 'theory_and_formula'
          ? tr(
              'Объясни теорию, законы и формулы, изображённые на доске.',
              'Самбар дээрх онол, хууль болон томьёог тайлбарла.',
              'Explain the theory, laws, and formulas shown on this whiteboard.'
            )
          : tr(
              'Распознай задачу на доске и реши её по шагам с проверкой.',
              'Самбар дээрх бодлогыг таньж алхам алхмаар бод.',
              'Read the problem on this whiteboard and solve it step by step.'
            ));

      const data = await apiFetch<{ solution: ProblemSolution }>('/api/solve-problem', {
        method: 'POST',
        timeoutMs: 45000,
        body: {
          problemText: promptText,
          subject:
            checkMode === 'describe_drawing'
              ? tr('Рисунок на доске', 'Самбар дээрх зураг', 'Whiteboard drawing')
              : tr('Научная доска', 'Шинжлэх ухааны самбар', 'Scientific whiteboard'),
          lang,
          solveMode: checkMode,
          studentDraft:
            checkMode === 'verify_attempt' && noteInput.trim() ? noteInput.trim() : undefined,
          imageDataUrl: imageDataUrl || undefined,
        },
      });

      setSolution(data.solution);
      if (autoSpeak && data.solution) {
        const spoken = data.solution.finalAnswer || data.solution.identifiedTopic || '';
        if (spoken) speakText(spoken);
      }
      onRecordSelfAttempt?.(
        data.solution?.identifiedTopic || tr('Доска', 'Самбар', 'Whiteboard'),
        promptText.slice(0, 80)
      );
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        const msg = tr(
          'Войдите в аккаунт, чтобы проверить решение с доски.',
          'Самбар дээрх бодолтыг шалгахын тулд бүртгэлдээ нэвтэрнэ үү.',
          'Sign in to verify solutions drawn on the board.'
        );
        notifyAuthRequired(msg);
        setCheckError(msg);
        return;
      }
      setCheckError(
        err instanceof Error
          ? err.message
          : tr(
              'Не удалось проверить решение. Попробуйте ещё раз.',
              'Бодолтыг шалгаж чадсангүй. Дахин оролдоно уу.',
              'Could not check the solution. Please try again.'
            )
      );
    } finally {
      setIsChecking(false);
    }
  };

  const applyStarterSketch = useCallback(
    (kind: 'face' | 'house' | 'triangle' | 'ohm' | 'sun') => {
      const { width, height } = canvasSizeRef.current;
      const cx = width * 0.5;
      const cy = height * 0.5;
      const now = Date.now();
      let items: BoardItem[] = [];
      if (kind === 'face') {
        items = [
          { id: `s1_${now}`, tool: 'circle', color: '#0F172A', width: 4, points: [{ x: cx - 110, y: cy - 110 }, { x: cx + 110, y: cy + 110 }] },
          { id: `s2_${now}`, tool: 'circle', color: '#0F172A', width: 4, points: [{ x: cx - 60, y: cy - 45 }, { x: cx - 22, y: cy - 8 }] },
          { id: `s3_${now}`, tool: 'circle', color: '#0F172A', width: 4, points: [{ x: cx + 22, y: cy - 45 }, { x: cx + 60, y: cy - 8 }] },
          {
            id: `s4_${now}`,
            tool: 'pen',
            color: '#B91C1C',
            width: 4,
            points: Array.from({ length: 18 }, (_, i) => {
              const t = i / 17;
              const ang = Math.PI * (0.15 + t * 0.7);
              return { x: cx + Math.cos(ang) * 58, y: cy + 18 + Math.sin(ang) * 44 };
            }),
          },
        ];
      } else if (kind === 'house') {
        items = [
          { id: `h1_${now}`, tool: 'rect', color: '#0F172A', width: 4, points: [{ x: cx - 95, y: cy - 20 }, { x: cx + 95, y: cy + 120 }] },
          { id: `h2_${now}`, tool: 'line', color: '#B91C1C', width: 4, points: [{ x: cx - 115, y: cy - 20 }, { x: cx, y: cy - 115 }] },
          { id: `h3_${now}`, tool: 'line', color: '#B91C1C', width: 4, points: [{ x: cx, y: cy - 115 }, { x: cx + 115, y: cy - 20 }] },
          { id: `h4_${now}`, tool: 'rect', color: '#B45309', width: 3, points: [{ x: cx - 22, y: cy + 45 }, { x: cx + 22, y: cy + 120 }] },
          { id: `h5_${now}`, tool: 'rect', color: '#1D4ED8', width: 3, points: [{ x: cx - 72, y: cy + 10 }, { x: cx - 38, y: cy + 44 }] },
          { id: `h6_${now}`, tool: 'rect', color: '#1D4ED8', width: 3, points: [{ x: cx + 38, y: cy + 10 }, { x: cx + 72, y: cy + 44 }] },
        ];
      } else if (kind === 'triangle') {
        items = [
          { id: `t1_${now}`, tool: 'line', color: '#1D4ED8', width: 4, points: [{ x: cx - 110, y: cy + 90 }, { x: cx + 110, y: cy + 90 }] },
          { id: `t2_${now}`, tool: 'line', color: '#1D4ED8', width: 4, points: [{ x: cx - 110, y: cy + 90 }, { x: cx - 110, y: cy - 90 }] },
          { id: `t3_${now}`, tool: 'line', color: '#B91C1C', width: 4, points: [{ x: cx - 110, y: cy - 90 }, { x: cx + 110, y: cy + 90 }] },
          { id: `t4_${now}`, tool: 'text', color: '#0F172A', width: 3, points: [{ x: cx - 140, y: cy }], text: 'a = 3' },
          { id: `t5_${now}`, tool: 'text', color: '#0F172A', width: 3, points: [{ x: cx - 20, y: cy + 120 }], text: 'b = 4' },
          { id: `t6_${now}`, tool: 'text', color: '#B91C1C', width: 3, points: [{ x: cx + 16, y: cy - 16 }], text: 'c = ?' },
        ];
      } else if (kind === 'ohm') {
        items = [
          { id: `o1_${now}`, tool: 'text', color: '#0F172A', width: 6, points: [{ x: cx - 120, y: cy }], text: 'I = U / R' },
          { id: `o2_${now}`, tool: 'text', color: '#1D4ED8', width: 3, points: [{ x: cx - 120, y: cy + 52 }], text: 'U = 12 V,  R = 4 Ohm' },
        ];
      } else {
        items = [
          { id: `u1_${now}`, tool: 'circle', color: '#B45309', width: 4, points: [{ x: cx - 65, y: cy - 65 }, { x: cx + 65, y: cy + 65 }] },
          ...Array.from({ length: 8 }, (_, idx) => {
            const ang = (idx * Math.PI) / 4;
            return {
              id: `ur_${idx}_${now}`,
              tool: 'line' as DrawTool,
              color: '#B45309',
              width: 4,
              points: [
                { x: cx + Math.cos(ang) * 82, y: cy + Math.sin(ang) * 82 },
                { x: cx + Math.cos(ang) * 128, y: cy + Math.sin(ang) * 128 },
              ],
            };
          }),
        ];
      }
      setSheets((prev) =>
        prev.map((sheet, idx) => (idx === safeSheetIndex ? { ...sheet, items } : sheet))
      );
      setSolution(null);
      setCheckError(null);
      stopSpeaking();
    },
    [safeSheetIndex, stopSpeaking]
  );

  // Ctrl+Z / Ctrl+Y keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const tools: Array<{ id: DrawTool; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'pen', label: tr('Перо', 'Үзэг', 'Pen'), icon: PenLine },
    { id: 'highlighter', label: tr('Маркер', 'Тодруулагч', 'Marker'), icon: Highlighter },
    { id: 'eraser', label: tr('Ластик', 'Баллуур', 'Eraser'), icon: Eraser },
    { id: 'line', label: tr('Линия', 'Шулуун', 'Line'), icon: Minus },
    { id: 'arrow', label: tr('Вектор', 'Сум', 'Arrow'), icon: ArrowUpRight },
    { id: 'rect', label: tr('Рамка', 'Дөрвөлжин', 'Box'), icon: Square },
    { id: 'circle', label: tr('Овал', 'Тойрог', 'Oval'), icon: Circle },
    { id: 'text', label: tr('Текст', 'Текст', 'Text'), icon: Type },
  ];

  const patterns: Array<{ id: BoardPattern; label: string }> = [
    { id: 'grid', label: tr('Клетка', 'Шугам', 'Grid') },
    { id: 'dots', label: tr('Точки', 'Цэг', 'Dots') },
    { id: 'axes', label: tr('Оси X/Y', 'X/Y тэнхлэг', 'Axes') },
    { id: 'blank', label: tr('Чистый', 'Цэвэр', 'Blank') },
  ];

  const canRedo = (redoStack[activeSheet.id]?.length || 0) > 0;

  return (
    <section
      id="whiteboard"
      className="py-16 lg:py-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl">
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {tr('Интерактивная доска', 'Интерактив самбар', 'Interactive Whiteboard')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Пишите формулы, чертите графики и схемы от руки или стилусом — затем отправьте лист на проверку ошибок и пошаговый разбор.',
                'Томьёо бичиж, график ба схем зураад алдааны шалгалт болон алхамчилсан бодолт руу шууд илгээгээрэй.',
                'Sketch formulas, graphs, and diagrams by mouse, touch, or stylus—then send the sheet for real error checking and step-by-step review.'
              )}
            </p>
          </div>

          {/* Sheet Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {sheets.map((s, idx) => (
              <div
                key={s.id}
                className={`inline-flex items-center rounded-lg border text-xs font-medium transition-colors ${
                  idx === safeSheetIndex
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#1D4ED8]/15 text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveSheetIndex(idx);
                    setSolution(null);
                    setCheckError(null);
                  }}
                  className="px-3 py-1.5 cursor-pointer whitespace-nowrap"
                >
                  {tr(`Лист ${idx + 1}`, `Хуудас ${idx + 1}`, `Sheet ${idx + 1}`)}
                </button>
                {sheets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleCloseSheet(idx)}
                    aria-label={tr('Удалить лист', 'Хуудас устгах', 'Remove sheet')}
                    className="pr-2 py-1.5 hover:text-rose-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            {sheets.length < 6 && (
              <button
                type="button"
                onClick={handleAddSheet}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-dashed border-[#CBD5E1] dark:border-[#333946] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{tr('Новый лист', 'Шинэ хуудас', 'New sheet')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Two-zone Workbench: Canvas (Left 8 cols) + Verifier Panel (Right 4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] overflow-hidden">
            {/* Toolbar */}
            <div className="p-2.5 border-b border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#121418]">
              <div className="flex items-center gap-1 flex-wrap">
                {tools.map((t) => {
                  const Icon = t.icon;
                  const active = tool === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTool(t.id)}
                      title={t.label}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                          : 'text-[#475569] dark:text-[#B8B3A8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={activeSheet.items.length === 0}
                  title={tr('Отменить', 'Буцаах', 'Undo')}
                  className="p-1.5 rounded-lg text-[#475569] dark:text-[#B8B3A8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!canRedo}
                  title={tr('Повторить', 'Давтах', 'Redo')}
                  className="p-1.5 rounded-lg text-[#475569] dark:text-[#B8B3A8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  title={tr('Скачать PNG', 'PNG татах', 'Download PNG')}
                  className="p-1.5 rounded-lg text-[#475569] dark:text-[#B8B3A8] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClearSheet}
                  disabled={activeSheet.items.length === 0}
                  title={tr('Очистить лист', 'Цэвэрлэх', 'Clear sheet')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tr('Очистить', 'Цэвэрлэх', 'Clear')}</span>
                </button>
              </div>
            </div>

            {/* Sub-bar: Ink color, width, background pattern */}
            <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3 text-xs bg-[#F8FAFC] dark:bg-[#0F1115]">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {INK_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setColor(c.value);
                        if (tool === 'eraser') setTool('pen');
                      }}
                      aria-label={c.lightLabel}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        color === c.value && tool !== 'eraser'
                          ? 'scale-110 ring-2 ring-offset-1 ring-[#1D4ED8] border-white'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>

                <div className="h-4 w-px bg-[#E2E8F0] dark:bg-[#262A33]" />

                <div className="flex items-center gap-1">
                  {STROKE_WIDTHS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setStrokeWidth(w)}
                      className={`px-2 py-0.5 rounded font-mono text-[11px] cursor-pointer ${
                        strokeWidth === w
                          ? 'bg-[#E2E8F0] dark:bg-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] font-semibold'
                          : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                      }`}
                    >
                      {w}px
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <Grid3X3 className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
                {patterns.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSetPattern(p.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                      activeSheet.pattern === p.id
                        ? 'bg-white dark:bg-[#1E222A] text-[#0F172A] dark:text-[#F4F1EA] border border-[#CBD5E1] dark:border-[#333946]'
                        : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Starter Stamps */}
            <div className="px-3 py-1.5 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-2 overflow-x-auto bg-white dark:bg-[#121418] text-[11px]">
              <span className="text-[#64748B] dark:text-[#848077] whitespace-nowrap shrink-0">
                {tr('Шаблоны:', 'Загвар:', 'Quick sketch:')}
              </span>
              {([
                { id: 'face', label: tr('Рожица', 'Царай', 'Smiley') },
                { id: 'sun', label: tr('Солнце', 'Нар', 'Sun') },
                { id: 'house', label: tr('Дом', 'Байшин', 'House') },
                { id: 'triangle', label: tr('Треугольник', 'Гурвалжин', 'Triangle') },
                { id: 'ohm', label: tr('Закон Ома', 'Омын хууль', "Ohm's Law") },
              ] as const).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => applyStarterSketch(st.id)}
                  className="px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1E26] text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Drawing Stage */}
            <div ref={containerRef} className="relative w-full bg-white select-none">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`block w-full touch-none ${
                  tool === 'eraser'
                    ? 'cursor-cell'
                    : tool === 'text'
                    ? 'cursor-text'
                    : 'cursor-crosshair'
                }`}
              />

              {activeSheet.items.length === 0 && !pendingText && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
                  <p className="text-sm text-[#94A3B8] text-center max-w-sm">
                    {tr(
                      'Напишите уравнение, схему или доказательство — лист сохраняется автоматически.',
                      'Тэгшитгэл, схем эсвэл баталгаагаа бичээрэй — автоматаар хадгалагдана.',
                      'Write an equation, diagram, or proof—your sheet saves automatically.'
                    )}
                  </p>
                </div>
              )}

              {pendingText && (
                <div
                  className="absolute z-10 flex items-center gap-1.5 bg-white border border-[#1D4ED8] rounded-lg shadow-lg p-1.5"
                  style={{
                    left: pendingText.left,
                    top: pendingText.top,
                  }}
                >
                  <input
                    type="text"
                    autoFocus
                    value={pendingText.value}
                    onChange={(e) => setPendingText({ ...pendingText, value: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCommitText();
                      if (e.key === 'Escape') setPendingText(null);
                    }}
                    placeholder={tr('Например: F = ma', 'Жишээ: F = ma', 'e.g. F = ma')}
                    className="w-40 px-2 py-1 text-xs font-mono text-[#0F172A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCommitText}
                    className="px-2 py-1 rounded bg-[#1D4ED8] text-white text-[11px] font-semibold cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Real Solution Verifier */}
          <div className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/70 dark:bg-[#121418] p-5 space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Проверка решения', 'Бодолт шалгагч', 'Solution Checker')}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
                {tr(
                  'Отправляет снимок доски на сервер для поиска ошибок, проверки шагов и вывода формул.',
                  'Самбарын зургийг сервер рүү илгээж алдаа, алхам болон томьёог шалгана.',
                  'Sends a snapshot of your board to check errors, steps, and formulas.'
                )}
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1 p-1 rounded-lg bg-[#E2E8F0]/70 dark:bg-[#1E222A]">
              {(
                [
                  { id: 'describe_drawing', label: tr('Что это?', 'Юу вэ?', 'What is it?') },
                  { id: 'verify_attempt', label: tr('Проверить', 'Шалгах', 'Verify') },
                  { id: 'step_by_step', label: tr('Решить', 'Бодох', 'Solve') },
                  { id: 'theory_and_formula', label: tr('Теория', 'Онол', 'Theory') },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCheckMode(m.id)}
                  className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    checkMode === m.id
                      ? 'bg-white dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA] shadow-sm'
                      : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#475569] dark:text-[#B8B3A8]">
                {tr('Озвучивать ответ вслух', 'Хариуг чангаар унших', 'Speak result aloud')}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) stopSpeaking();
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer ${
                  autoSpeak
                    ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 border-[#BFDBFE] dark:border-[#1D4ED8]/50 text-[#1D4ED8] dark:text-[#60A5FA]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#9CA3AF]'
                }`}
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{autoSpeak ? tr('Вкл', 'Тийм', 'On') : tr('Выкл', 'Үгүй', 'Off')}</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1.5">
                {tr('Условие или пояснение (необязательно)', 'Нөхцөл эсвэл тайлбар (заавал биш)', 'Problem note or context (optional)')}
              </label>
              <textarea
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={
                  checkMode === 'describe_drawing'
                    ? tr(
                        'Например: угадай, что я нарисовал, и скажи вслух…',
                        'Жишээ: миний юу зурсныг тааж хэлээрэй…',
                        'e.g. guess what I drew and say it out loud…'
                      )
                    : tr(
                        'Например: проверь знак в производной или шаг 2…',
                        'Жишээ: уламжлалын тэмдэг болон 2-р алхмыг шалга…',
                        'e.g. check the sign in the derivative or step 2…'
                      )
                }
                className="w-full rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <button
              type="button"
              onClick={handleCheckBoard}
              disabled={isChecking}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isChecking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {checkMode === 'describe_drawing'
                      ? tr('Смотрю на рисунок…', 'Зургийг харж байна…', 'Looking at drawing…')
                      : tr('Анализ листа…', 'Шалгаж байна…', 'Analyzing sheet…')}
                  </span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    {checkMode === 'describe_drawing'
                      ? tr('Узнать и озвучить', 'Таньж хэлэх', 'Recognize & speak')
                      : checkMode === 'verify_attempt'
                      ? tr('Проверить с доски', 'Самбараас шалгах', 'Verify board')
                      : checkMode === 'theory_and_formula'
                      ? tr('Разобрать теорию', 'Онол тайлбарлах', 'Explain theory')
                      : tr('Решить по шагам', 'Алхамчлан бодох', 'Solve step by step')}
                  </span>
                </>
              )}
            </button>

            {checkError && (
              <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{checkError}</span>
              </div>
            )}

            {solution && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-3 max-h-[380px] overflow-y-auto pr-1">
                <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{solution.identifiedTopic}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeaking) {
                          stopSpeaking();
                        } else {
                          speakText(solution.finalAnswer || solution.identifiedTopic || '');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B0C0E] text-[11px] font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer shrink-0"
                    >
                      {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-rose-600" /> : <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                      <span>{isSpeaking ? tr('Стоп', 'Зогс', 'Stop') : tr('Озвучить', 'Унших', 'Speak')}</span>
                    </button>
                  </div>
                  {solution.finalAnswer && (
                    <div className="text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0] leading-relaxed">
                      <React.Suspense fallback={<span>{solution.finalAnswer}</span>}>
                        <ScientificMarkdown content={solution.finalAnswer} />
                      </React.Suspense>
                    </div>
                  )}
                </div>

                {solution.stepByStepSolution?.length > 0 && (
                  <div className="space-y-2.5">
                    {solution.stepByStepSolution.map((step) => (
                      <div
                        key={step.stepNumber}
                        className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-xs space-y-1"
                      >
                        <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                          {step.stepNumber}. {step.title}
                        </div>
                        <div className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                          <React.Suspense fallback={<span>{step.explanation}</span>}>
                            <ScientificMarkdown content={step.explanation} />
                          </React.Suspense>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {onOpenAiTeacher && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        tr(
                          `Продолжим разбор моей работы с доски (${solution.identifiedTopic}): ${solution.finalAnswer}`,
                          `Самбар дээрх бодолтыг (${solution.identifiedTopic}) үргэлжлүүлэн задалж өгнө үү: ${solution.finalAnswer}`,
                          `Let's continue reviewing my whiteboard work (${solution.identifiedTopic}): ${solution.finalAnswer}`
                        )
                      )
                    }
                    className="w-full py-2 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{tr('Обсудить подробнее с репетитором', 'Багштай дэлгэрэнгүй ярилцах', 'Discuss with tutor')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
