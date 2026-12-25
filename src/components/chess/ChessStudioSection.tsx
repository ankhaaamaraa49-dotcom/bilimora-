import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Cpu,
  Flag,
  Lightbulb,
  MessageSquare,
  Play,
  RotateCcw,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
  Check,
  AlertTriangle,
  Download,
  Puzzle,
  Shuffle,
  Trophy,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  CHESS_OPENINGS,
  detectOpeningByMoves,
  getBookCandidateSan,
  type ChessOpening,
} from '../../data/chessOpenings.ts';
import { CHESS_PUZZLES, type ChessPuzzle } from '../../data/chessPuzzles.ts';
import {
  BOARD_START_FEN,
  MOVE_BADGE_META,
  analyzePosition,
  classifyMove,
  computeAccuracyPercent,
  evalToWhiteBarPercent,
  formatEval,
  getPieceMaterialValue,
  pickEngineMove,
  playChessSound,
  type EngineAnalysisResult,
  type EngineLevel,
  type MoveClassification,
} from '../../utils/chessEngine.ts';
import { ChessPieceSvg, type PieceCode } from './ChessPiecesSvg.tsx';

interface ChessStudioSectionProps {
  onOpenAiTeacher?: (prompt?: string) => void;
}

type StudioTab = 'play' | 'openings' | 'puzzles' | 'analysis';
type GameMode = 'engine' | 'local' | 'analysis';
type BoardThemeId = 'green' | 'blue' | 'wood' | 'dark';
type TimeControlId = 'bullet' | 'blitz' | 'rapid' | 'unlimited';

interface BoardTheme {
  id: BoardThemeId;
  light: string;
  dark: string;
  lastLight: string;
  lastDark: string;
  selectBg: string;
  coordLight: string;
  coordDark: string;
  labelRu: string;
  labelMn: string;
  labelEn: string;
}

const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  green: {
    id: 'green',
    light: '#EEEED2',
    dark: '#769656',
    lastLight: '#F7F783',
    lastDark: '#BBCB44',
    selectBg: 'rgba(246, 246, 105, 0.72)',
    coordLight: '#769656',
    coordDark: '#EEEED2',
    labelRu: 'Классика',
    labelMn: 'Сонгодог',
    labelEn: 'Green',
  },
  blue: {
    id: 'blue',
    light: '#EAE9D2',
    dark: '#4B7399',
    lastLight: '#D4E4F7',
    lastDark: '#6A9BC2',
    selectBg: 'rgba(96, 165, 250, 0.55)',
    coordLight: '#4B7399',
    coordDark: '#EAE9D2',
    labelRu: 'Небо',
    labelMn: 'Цэнхэр',
    labelEn: 'Slate',
  },
  wood: {
    id: 'wood',
    light: '#F0D9B5',
    dark: '#B58863',
    lastLight: '#F5E48D',
    lastDark: '#C9A84F',
    selectBg: 'rgba(245, 200, 80, 0.58)',
    coordLight: '#B58863',
    coordDark: '#F0D9B5',
    labelRu: 'Орех',
    labelMn: 'Мод',
    labelEn: 'Walnut',
  },
  dark: {
    id: 'dark',
    light: '#CBD5E1',
    dark: '#475569',
    lastLight: '#93C5FD',
    lastDark: '#3B669E',
    selectBg: 'rgba(96, 165, 250, 0.5)',
    coordLight: '#334155',
    coordDark: '#E2E8F0',
    labelRu: 'Турнир',
    labelMn: 'Тэмцээн',
    labelEn: 'Tournament',
  },
};

const TIME_CONTROLS: Record<TimeControlId, { label: string; initialSec: number; incSec: number }> = {
  bullet: { label: '1+0', initialSec: 60, incSec: 0 },
  blitz: { label: '3+2', initialSec: 180, incSec: 2 },
  rapid: { label: '10+0', initialSec: 600, incSec: 0 },
  unlimited: { label: '∞', initialSec: 0, incSec: 0 },
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface MoveRecord {
  ply: number; // 1-indexed
  san: string;
  uci: string;
  from: Square;
  to: Square;
  color: 'w' | 'b';
  fenAfter: string;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  classification?: MoveClassification;
  cpLoss?: number;
  evalAfterCp?: number;
  mateAfter?: number | null;
  bestBeforeSan?: string | null;
}

interface BoardArrow {
  from: Square;
  to: Square;
  color: string;
  key: string;
}

interface ReviewSummary {
  whiteAccuracy: number;
  blackAccuracy: number;
  whiteCounts: Partial<Record<MoveClassification, number>>;
  blackCounts: Partial<Record<MoveClassification, number>>;
  evalPoints: number[]; // cp clamped -1000..1000 for each ply 0..N
}

const STORAGE_OPENINGS_KEY = 'bilimora_chess_openings_done_v1';
const STORAGE_PREFS_KEY = 'bilimora_chess_prefs_v1';
const STORAGE_PUZZLES_KEY = 'bilimora_chess_puzzles_v1';

function squareToCoords(sq: Square, flipped: boolean): { x: number; y: number } {
  const fileIdx = sq.charCodeAt(0) - 97; // 0..7
  const rankIdx = 8 - parseInt(sq[1], 10); // 0..7 (8->0, 1->7)
  const col = flipped ? 7 - fileIdx : fileIdx;
  const row = flipped ? 7 - rankIdx : rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function coordsToSquare(clientX: number, clientY: number, rect: DOMRect, flipped: boolean): Square | null {
  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;
  if (relX < 0 || relX >= 1 || relY < 0 || relY >= 1) return null;
  const col = Math.floor(relX * 8);
  const row = Math.floor(relY * 8);
  const fileIdx = flipped ? 7 - col : col;
  const rankIdx = flipped ? 7 - row : row;
  return (FILES[fileIdx] + RANKS[rankIdx]) as Square;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function computeCapturedAndMaterial(fen: string): {
  whiteCaptured: PieceCode[];
  blackCaptured: PieceCode[];
  deltaWhite: number;
} {
  const startCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const wCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const bCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const chess = new Chess(fen);
  const board = chess.board();
  let wMat = 0;
  let bMat = 0;

  for (const row of board) {
    for (const cell of row) {
      if (!cell) continue;
      if (cell.color === 'w') {
        wCounts[cell.type] += 1;
        wMat += getPieceMaterialValue(cell.type);
      } else {
        bCounts[cell.type] += 1;
        bMat += getPieceMaterialValue(cell.type);
      }
    }
  }

  const order: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];
  const whiteCaptured: PieceCode[] = [];
  const blackCaptured: PieceCode[] = [];
  for (const pt of order) {
    const missingB = Math.max(0, startCounts[pt] - bCounts[pt]);
    for (let i = 0; i < missingB; i++) whiteCaptured.push(('b' + pt.toUpperCase()) as PieceCode);
    const missingW = Math.max(0, startCounts[pt] - wCounts[pt]);
    for (let i = 0; i < missingW; i++) blackCaptured.push(('w' + pt.toUpperCase()) as PieceCode);
  }
  return { whiteCaptured, blackCaptured, deltaWhite: wMat - bMat };
}

function findCheckedKingSquare(chess: Chess): Square | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.type === 'k' && cell.color === turn) {
        return cell.square;
      }
    }
  }
  return null;
}

export const ChessStudioSection: React.FC<ChessStudioSectionProps> = ({ onOpenAiTeacher }) => {
  const { lang, tr } = useLanguage();
  const pickLoc = useCallback(
    (obj: { ru: string; mn: string; en: string }) => (lang === 'mn' ? obj.mn : lang === 'en' ? obj.en : obj.ru),
    [lang]
  );

  // Load persisted preferences safely
  const [boardThemeId, setBoardThemeId] = useState<BoardThemeId>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { theme?: BoardThemeId };
        if (parsed.theme && BOARD_THEMES[parsed.theme]) return parsed.theme;
      }
    } catch {
      // ignore storage errors
    }
    return 'green';
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { sound?: boolean };
        if (typeof parsed.sound === 'boolean') return parsed.sound;
      }
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [completedOpenings, setCompletedOpenings] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_OPENINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x): x is string => typeof x === 'string');
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify({ theme: boardThemeId, sound: soundEnabled }));
    } catch {
      // ignore storage errors
    }
  }, [boardThemeId, soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_OPENINGS_KEY, JSON.stringify(completedOpenings));
    } catch {
      // ignore storage errors
    }
  }, [completedOpenings]);

  // Studio UI State
  const [activeTab, setActiveTab] = useState<StudioTab>('play');
  const [gameMode, setGameMode] = useState<GameMode>('engine');
  const [playerSidePref, setPlayerSidePref] = useState<'w' | 'b' | 'random'>('w');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [engineLevel, setEngineLevel] = useState<EngineLevel>(1600);
  const [timeControl, setTimeControl] = useState<TimeControlId>('rapid');
  const [flipped, setFlipped] = useState(false);
  const [showEvalBar, setShowEvalBar] = useState(true);
  const [showBestArrow, setShowBestArrow] = useState(true);
  const [analysisDepth, setAnalysisDepth] = useState<number>(3);

  // Core Game History State
  const [startFen, setStartFen] = useState<string>(BOARD_START_FEN);
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [viewPly, setViewPly] = useState<number>(0);
  const [resignedBy, setResignedBy] = useState<'w' | 'b' | null>(null);
  const [timeoutWinner, setTimeoutWinner] = useState<'w' | 'b' | null>(null);

  // Clocks
  const [whiteSec, setWhiteSec] = useState<number>(TIME_CONTROLS.rapid.initialSec);
  const [blackSec, setBlackSec] = useState<number>(TIME_CONTROLS.rapid.initialSec);

  // Selection, Drag & Annotations
  const [selectedSq, setSelectedSq] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square; color: 'w' | 'b' } | null>(null);
  const [dragState, setDragState] = useState<{
    from: Square;
    piece: PieceCode;
    x: number;
    y: number;
    active: boolean;
  } | null>(null);
  const [markedSquares, setMarkedSquares] = useState<Square[]>([]);
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([]);
  const rightDragStartRef = useRef<Square | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  // Engine Analysis & Review
  const [analysis, setAnalysis] = useState<EngineAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [hintActive, setHintActive] = useState(false);

  // Opening Trainer State
  const [openingFilter, setOpeningFilter] = useState<'all' | 'w' | 'b'>('all');
  const [activeOpening, setActiveOpening] = useState<ChessOpening | null>(null);
  const [openingStepIdx, setOpeningStepIdx] = useState<number>(0);
  const [openingFeedback, setOpeningFeedback] = useState<{ kind: 'ok' | 'wrong' | 'done'; text: string } | null>(null);
  const [openingShowHint, setOpeningShowHint] = useState(true);

  // Import/Export state
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<'fen' | 'pgn' | null>(null);

  // Tactical Puzzles Trainer State
  const [puzzleStats, setPuzzleStats] = useState<{ rating: number; streak: number; solvedIds: string[] }>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PUZZLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { rating?: number; streak?: number; solvedIds?: string[] };
        return {
          rating: typeof parsed.rating === 'number' ? parsed.rating : 1000,
          streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
          solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds.filter((x): x is string => typeof x === 'string') : [],
        };
      }
    } catch {
      // ignore storage errors
    }
    return { rating: 1000, streak: 0, solvedIds: [] };
  });
  const [activePuzzle, setActivePuzzle] = useState<ChessPuzzle | null>(null);
  const [puzzleFeedback, setPuzzleFeedback] = useState<{ kind: 'ok' | 'wrong' | 'done'; text: string } | null>(null);
  const [puzzleShowHint, setPuzzleShowHint] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PUZZLES_KEY, JSON.stringify(puzzleStats));
    } catch {
      // ignore storage errors
    }
  }, [puzzleStats]);

  // Compute current FEN & Chess instance at viewed ply
  const currentFen = useMemo(() => {
    if (viewPly === 0 || moves.length === 0) return startFen;
    return moves[Math.min(viewPly, moves.length) - 1]?.fenAfter ?? startFen;
  }, [startFen, moves, viewPly]);

  const chessAtView = useMemo(() => {
    try {
      return new Chess(currentFen);
    } catch {
      return new Chess(BOARD_START_FEN);
    }
  }, [currentFen]);

  const headFen = moves.length > 0 ? moves[moves.length - 1].fenAfter : startFen;
  const chessAtHead = useMemo(() => {
    try {
      return new Chess(headFen);
    } catch {
      return new Chess(BOARD_START_FEN);
    }
  }, [headFen]);

  const sanHistoryToView = useMemo(() => moves.slice(0, viewPly).map((m) => m.san), [moves, viewPly]);
  const detectedOpening = useMemo(() => detectOpeningByMoves(sanHistoryToView), [sanHistoryToView]);

  const legalTargetsForSelected = useMemo(() => {
    if (!selectedSq) return new Map<Square, { isCapture: boolean; isPromo: boolean }>();
    const map = new Map<Square, { isCapture: boolean; isPromo: boolean }>();
    try {
      const ms = chessAtView.moves({ square: selectedSq, verbose: true });
      for (const m of ms) {
        const existing = map.get(m.to);
        map.set(m.to, {
          isCapture: Boolean(m.captured || existing?.isCapture),
          isPromo: Boolean(m.promotion || existing?.isPromo),
        });
      }
    } catch {
      // ignore invalid square
    }
    return map;
  }, [chessAtView, selectedSq]);

  const checkedKingSq = useMemo(() => findCheckedKingSquare(chessAtView), [chessAtView]);
  const material = useMemo(() => computeCapturedAndMaterial(currentFen), [currentFen]);
  const lastMove = viewPly > 0 ? moves[viewPly - 1] : null;
  const isAtHead = viewPly === moves.length;

  const isGameEnded =
    Boolean(resignedBy) ||
    Boolean(timeoutWinner) ||
    chessAtHead.isGameOver();

  const gameStatusText = useMemo(() => {
    if (resignedBy) {
      return resignedBy === 'w'
        ? tr('Белые сдались · Победа чёрных', 'Цагаан бууж өгөв · Хар хожлоо', 'White resigned · Black wins')
        : tr('Чёрные сдались · Победа белых', 'Хар бууж өгөв · Цагаан хожлоо', 'Black resigned · White wins');
    }
    if (timeoutWinner) {
      return timeoutWinner === 'w'
        ? tr('Время чёрных истекло · Победа белых', 'Харын цаг дуусав · Цагаан хожлоо', 'Black ran out of time · White wins')
        : tr('Время белых истекло · Победа чёрных', 'Цагааны цаг дуусав · Хар хожлоо', 'White ran out of time · Black wins');
    }
    if (chessAtHead.isCheckmate()) {
      const winner = chessAtHead.turn() === 'w' ? 'b' : 'w';
      return winner === 'w'
        ? tr('Мат · Победа белых', 'Мад · Цагаан хожлоо', 'Checkmate · White wins')
        : tr('Мат · Победа чёрных', 'Мад · Хар хожлоо', 'Checkmate · Black wins');
    }
    if (chessAtHead.isStalemate()) {
      return tr('Пат · Ничья', 'Пат · Тэнцлээ', 'Stalemate · Draw');
    }
    if (chessAtHead.isThreefoldRepetition()) {
      return tr('Троекратное повторение · Ничья', 'Гурван удаа давтагдлаа · Тэнцлээ', 'Threefold repetition · Draw');
    }
    if (chessAtHead.isInsufficientMaterial()) {
      return tr('Недостаточно материала · Ничья', 'Хүрэлцэхгүй дүрс · Тэнцлээ', 'Insufficient material · Draw');
    }
    if (chessAtHead.isDraw()) {
      return tr('Ничья по правилу 50 ходов', '50 нүүдлийн дүрэм · Тэнцлээ', 'Draw by 50-move rule');
    }
    if (activeOpening && openingStepIdx >= activeOpening.moves.length) {
      return tr('Дебют успешно пройден', 'Гараа амжилттай дууслаа', 'Opening completed');
    }
    const turnLabel =
      chessAtView.turn() === 'w'
        ? tr('Ход белых', 'Цагааны нүүдэл', 'White to move')
        : tr('Ход чёрных', 'Харын нүүдэл', 'Black to move');
    return chessAtView.inCheck()
      ? `${turnLabel} · ${tr('Шах!', 'Шах!', 'Check!')}`
      : turnLabel;
  }, [resignedBy, timeoutWinner, chessAtHead, chessAtView, activeOpening, openingStepIdx, tr]);

  // Run position analysis automatically whenever currentFen changes (debounced lightly)
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setIsAnalyzing(true);
      const res = analyzePosition(currentFen, {
        maxDepth: activeTab === 'analysis' ? analysisDepth : Math.min(analysisDepth, 3),
        multiPv: activeTab === 'analysis' ? 3 : 2,
        timeBudgetMs: activeTab === 'analysis' ? 360 : 200,
      });
      if (!cancelled) {
        setAnalysis(res);
        setIsAnalyzing(false);
      }
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [currentFen, analysisDepth, activeTab]);

  // Live chess clock timer (only active in play mode when game started & not ended)
  useEffect(() => {
    if (activeOpening || gameMode === 'analysis' || timeControl === 'unlimited') return;
    if (moves.length === 0 || isGameEnded) return;
    const turn = chessAtHead.turn();
    const id = window.setInterval(() => {
      if (turn === 'w') {
        setWhiteSec((prev) => {
          if (prev <= 1) {
            setTimeoutWinner('b');
            playChessSound('gameover', soundEnabled);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackSec((prev) => {
          if (prev <= 1) {
            setTimeoutWinner('w');
            playChessSound('gameover', soundEnabled);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeOpening, gameMode, timeControl, moves.length, isGameEnded, chessAtHead, soundEnabled]);

  const executeMoveSound = useCallback(
    (moved: Move, gameAfter: Chess) => {
      if (gameAfter.isGameOver()) {
        playChessSound('gameover', soundEnabled);
      } else if (gameAfter.inCheck()) {
        playChessSound('check', soundEnabled);
      } else if (moved.promotion) {
        playChessSound('promote', soundEnabled);
      } else if (moved.flags.includes('k') || moved.flags.includes('q')) {
        playChessSound('castle', soundEnabled);
      } else if (moved.captured) {
        playChessSound('capture', soundEnabled);
      } else {
        playChessSound('move', soundEnabled);
      }
    },
    [soundEnabled]
  );

  // Core move committer
  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol): boolean => {
      if (resignedBy || timeoutWinner) return false;
      const baseMoves = viewPly < moves.length ? moves.slice(0, viewPly) : moves;
      const baseFen = baseMoves.length > 0 ? baseMoves[baseMoves.length - 1].fenAfter : startFen;
      const tempChess = new Chess(baseFen);

      let moved: Move | null;
      try {
        moved = tempChess.move({ from, to, promotion });
      } catch {
        moved = null;
      }
      if (!moved) {
        playChessSound('illegal', soundEnabled);
        return false;
      }

      // Tactical Puzzle enforcement
      if (activePuzzle) {
        const expectedSan = activePuzzle.solutionSan[0];
        if (moved.san !== expectedSan) {
          playChessSound('illegal', soundEnabled);
          setPuzzleStats((prev) => ({
            ...prev,
            streak: 0,
            rating: Math.max(400, prev.rating - 14),
          }));
          setPuzzleFeedback({
            kind: 'wrong',
            text: tr(
              `Не лучший ход (${moved.san}). Попробуйте ещё раз — нужна тактика!`,
              `Буруу нүүдэл (${moved.san}). Дахин оролдоорой!`,
              `Not the best move (${moved.san}). Try again — look for the tactic!`
            ),
          });
          setSelectedSq(null);
          return false;
        }
        playChessSound('good', soundEnabled);
        setPuzzleStats((prev) => {
          const already = prev.solvedIds.includes(activePuzzle.id);
          return {
            rating: already ? prev.rating : prev.rating + 18,
            streak: prev.streak + 1,
            solvedIds: already ? prev.solvedIds : [...prev.solvedIds, activePuzzle.id],
          };
        });
        setPuzzleFeedback({
          kind: 'done',
          text: tr(
            `Блестяще! Ход ${moved.san} решает задачу «${activePuzzle.title.ru}» (+18 Elo).`,
            `Гайхалтай! ${moved.san} нүүдэл «${activePuzzle.title.mn}» бодлогыг шийдлээ.`,
            `Solved! ${moved.san} cracks "${activePuzzle.title.en}".`
          ),
        });
      }

      // Opening Trainer enforcement
      if (activeOpening) {
        const expectedStep = activeOpening.moves[openingStepIdx];
        if (expectedStep && moved.san !== expectedStep.san) {
          playChessSound('illegal', soundEnabled);
          setOpeningFeedback({
            kind: 'wrong',
            text: tr(
              `Ожидается ход ${expectedStep.san}. ${expectedStep.comment.ru}`,
              `Хүлээгдэж буй нүүдэл: ${expectedStep.san}. ${expectedStep.comment.mn}`,
              `Expected ${expectedStep.san}. ${expectedStep.comment.en}`
            ),
          });
          setSelectedSq(null);
          return false;
        }
        const nextIdx = openingStepIdx + 1;
        setOpeningStepIdx(nextIdx);
        if (nextIdx >= activeOpening.moves.length) {
          playChessSound('good', soundEnabled);
          setOpeningFeedback({
            kind: 'done',
            text: tr(
              `Отлично! Вы полностью прошли «${activeOpening.name.ru}».`,
              `Маш сайн! Та «${activeOpening.name.mn}» гарааг бүрэн дуусгалаа.`,
              `Excellent! You completed the ${activeOpening.name.en}.`
            ),
          });
          setCompletedOpenings((prev) =>
            prev.includes(activeOpening.id) ? prev : [...prev, activeOpening.id]
          );
        } else {
          playChessSound('good', soundEnabled);
          setOpeningFeedback({
            kind: 'ok',
            text: tr(
              `Верно: ${moved.san}. ${expectedStep ? expectedStep.comment.ru : ''}`,
              `Зөв: ${moved.san}. ${expectedStep ? expectedStep.comment.mn : ''}`,
              `Correct: ${moved.san}. ${expectedStep ? expectedStep.comment.en : ''}`
            ),
          });
        }
      }

      // Classify book move immediately
      const prevSans = baseMoves.map((m) => m.san);
      const bookCandidates = getBookCandidateSan(prevSans);
      const isBook = bookCandidates.includes(moved.san);

      const newRecord: MoveRecord = {
        ply: baseMoves.length + 1,
        san: moved.san,
        uci: moved.from + moved.to + (moved.promotion || ''),
        from: moved.from,
        to: moved.to,
        color: moved.color,
        fenAfter: tempChess.fen(),
        captured: moved.captured,
        promotion: moved.promotion,
        classification: isBook ? 'book' : undefined,
      };

      const nextMoves = [...baseMoves, newRecord];
      setMoves(nextMoves);
      setViewPly(nextMoves.length);
      setSelectedSq(null);
      setHintActive(false);
      setMarkedSquares([]);
      setUserArrows([]);
      setReviewSummary(null);

      // Clock increment
      if (!activeOpening && gameMode !== 'analysis' && timeControl !== 'unlimited') {
        const inc = TIME_CONTROLS[timeControl].incSec;
        if (inc > 0) {
          if (moved.color === 'w') setWhiteSec((s) => s + inc);
          else setBlackSec((s) => s + inc);
        }
      }

      if (!activeOpening) {
        executeMoveSound(moved, tempChess);
      }
      return true;
    },
    [
      resignedBy,
      timeoutWinner,
      viewPly,
      moves,
      startFen,
      soundEnabled,
      activeOpening,
      activePuzzle,
      openingStepIdx,
      tr,
      gameMode,
      timeControl,
      executeMoveSound,
    ]
  );

  // Automatic opponent reply during Opening Trainer drill
  useEffect(() => {
    if (!activeOpening) return;
    if (openingStepIdx >= activeOpening.moves.length) return;
    const turn = chessAtHead.turn();
    if (turn === activeOpening.color) return;
    const expectedStep = activeOpening.moves[openingStepIdx];
    const timer = window.setTimeout(() => {
      const tempChess = new Chess(headFen);
      try {
        const mv = tempChess.move(expectedStep.san);
        if (mv) {
          const rec: MoveRecord = {
            ply: moves.length + 1,
            san: mv.san,
            uci: mv.from + mv.to + (mv.promotion || ''),
            from: mv.from,
            to: mv.to,
            color: mv.color,
            fenAfter: tempChess.fen(),
            captured: mv.captured,
            promotion: mv.promotion,
            classification: 'book',
          };
          const next = [...moves, rec];
          setMoves(next);
          setViewPly(next.length);
          const nextIdx = openingStepIdx + 1;
          setOpeningStepIdx(nextIdx);
          executeMoveSound(mv, tempChess);
          if (nextIdx >= activeOpening.moves.length) {
            setOpeningFeedback({
              kind: 'done',
              text: tr(
                `Линия «${activeOpening.name.ru}» завершена.`,
                `«${activeOpening.name.mn}» хувилбар дууслаа.`,
                `Line "${activeOpening.name.en}" completed.`
              ),
            });
            setCompletedOpenings((prev) =>
              prev.includes(activeOpening.id) ? prev : [...prev, activeOpening.id]
            );
          }
        }
      } catch {
        // ignore invalid opening step
      }
    }, 460);
    return () => window.clearTimeout(timer);
  }, [activeOpening, openingStepIdx, chessAtHead, headFen, moves, executeMoveSound, tr]);

  // Automatic Engine reply in vs-Engine mode
  useEffect(() => {
    if (activeOpening || activePuzzle || gameMode !== 'engine' || isGameEnded || !isAtHead) return;
    const turn = chessAtHead.turn();
    if (turn === playerColor) return;

    let cancelled = false;
    setIsBotThinking(true);
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const pick = pickEngineMove(headFen, moves.map((m) => m.san), engineLevel);
      if (pick && !cancelled) {
        const from = pick.uci.slice(0, 2) as Square;
        const to = pick.uci.slice(2, 4) as Square;
        const promo = pick.uci.length > 4 ? (pick.uci[4] as PieceSymbol) : undefined;
        commitMove(from, to, promo);
      }
      if (!cancelled) setIsBotThinking(false);
    }, 340);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setIsBotThinking(false);
    };
  }, [activeOpening, activePuzzle, gameMode, isGameEnded, isAtHead, chessAtHead, playerColor, headFen, moves, engineLevel, commitMove]);

  const tryMoveOrPromote = useCallback(
    (from: Square, to: Square) => {
      const temp = new Chess(currentFen);
      const candidates = temp.moves({ square: from, verbose: true }).filter((m) => m.to === to);
      if (candidates.length === 0) return false;
      if (candidates.some((m) => m.promotion)) {
        const piece = temp.get(from);
        if (piece) {
          setPendingPromotion({ from, to, color: piece.color });
          return true;
        }
      }
      return commitMove(from, to);
    },
    [currentFen, commitMove]
  );

  // Start a new game
  const handleNewGame = useCallback(
    (overrideSide?: 'w' | 'b' | 'random', overrideMode?: GameMode) => {
      const mode = overrideMode ?? gameMode;
      const pref = overrideSide ?? playerSidePref;
      const chosenColor: 'w' | 'b' = pref === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : pref;
      setActiveOpening(null);
      setActivePuzzle(null);
      setPuzzleFeedback(null);
      setOpeningFeedback(null);
      setOpeningStepIdx(0);
      setGameMode(mode);
      setPlayerColor(chosenColor);
      setFlipped(mode === 'engine' ? chosenColor === 'b' : false);
      setStartFen(BOARD_START_FEN);
      setMoves([]);
      setViewPly(0);
      setResignedBy(null);
      setTimeoutWinner(null);
      setSelectedSq(null);
      setPendingPromotion(null);
      setMarkedSquares([]);
      setUserArrows([]);
      setReviewSummary(null);
      setHintActive(false);
      setWhiteSec(TIME_CONTROLS[timeControl].initialSec);
      setBlackSec(TIME_CONTROLS[timeControl].initialSec);
    },
    [gameMode, playerSidePref, timeControl]
  );

  const handleStartOpening = useCallback(
    (opening: ChessOpening) => {
      setActiveTab('openings');
      setActivePuzzle(null);
      setPuzzleFeedback(null);
      setActiveOpening(opening);
      setOpeningStepIdx(0);
      setOpeningFeedback({
        kind: 'ok',
        text: pickLoc(opening.keyIdea),
      });
      setStartFen(BOARD_START_FEN);
      setMoves([]);
      setViewPly(0);
      setResignedBy(null);
      setTimeoutWinner(null);
      setFlipped(opening.color === 'b');
      setPlayerColor(opening.color);
      setSelectedSq(null);
      setPendingPromotion(null);
      setMarkedSquares([]);
      setUserArrows([]);
      setReviewSummary(null);
      setHintActive(false);
    },
    [pickLoc]
  );

  const handleStartPuzzle = useCallback(
    (puzzle: ChessPuzzle) => {
      const side: 'w' | 'b' = puzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
      setActiveTab('puzzles');
      setActiveOpening(null);
      setOpeningFeedback(null);
      setActivePuzzle(puzzle);
      setPuzzleShowHint(false);
      setPuzzleFeedback({
        kind: 'ok',
        text: pickLoc(puzzle.prompt),
      });
      setStartFen(puzzle.fen);
      setMoves([]);
      setViewPly(0);
      setResignedBy(null);
      setTimeoutWinner(null);
      setFlipped(side === 'b');
      setPlayerColor(side);
      setSelectedSq(null);
      setPendingPromotion(null);
      setMarkedSquares([]);
      setUserArrows([]);
      setReviewSummary(null);
      setHintActive(false);
    },
    [pickLoc]
  );

  // Keyboard shortcuts for Chess Studio navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        setViewPly((p) => Math.max(0, p - 1));
        setSelectedSq(null);
      } else if (e.key === 'ArrowRight') {
        setViewPly((p) => Math.min(moves.length, p + 1));
        setSelectedSq(null);
      } else if (e.key === 'f' || e.key === 'F') {
        setFlipped((f) => !f);
      } else if (e.key === 'h' || e.key === 'H') {
        if (activePuzzle) setPuzzleShowHint((h) => !h);
        else setHintActive((h) => !h);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moves.length, activePuzzle]);

  const handleUndo = useCallback(() => {
    if (moves.length === 0) return;
    if (activeOpening) {
      const removeCount = moves.length >= 2 && chessAtHead.turn() === activeOpening.color ? 2 : 1;
      const next = moves.slice(0, Math.max(0, moves.length - removeCount));
      setMoves(next);
      setViewPly(next.length);
      setOpeningStepIdx(next.length);
      setOpeningFeedback(null);
      return;
    }
    const removeCount = gameMode === 'engine' && chessAtHead.turn() === playerColor && moves.length >= 2 ? 2 : 1;
    const next = moves.slice(0, Math.max(0, moves.length - removeCount));
    setMoves(next);
    setViewPly(next.length);
    setResignedBy(null);
    setTimeoutWinner(null);
    setSelectedSq(null);
    setReviewSummary(null);
  }, [moves, activeOpening, chessAtHead, gameMode, playerColor]);

  // Run full Game Review (Chess.com-style move classification + Accuracy % + Eval Graph)
  const handleRunReview = useCallback(() => {
    if (moves.length === 0 || isReviewing) return;
    setIsReviewing(true);
    window.setTimeout(() => {
      const evals: Array<{ scoreCp: number; mateIn: number | null; bestUci: string | null; bestSan: string | null }> = [];
      let fenCursor = startFen;
      const startRes = analyzePosition(fenCursor, { maxDepth: 2, multiPv: 1, timeBudgetMs: 95 });
      evals.push({
        scoreCp: startRes.scoreCp,
        mateIn: startRes.mateIn,
        bestUci: startRes.bestMoveUci,
        bestSan: startRes.bestMoveSan,
      });

      const updated: MoveRecord[] = [];
      const wLosses: number[] = [];
      const bLosses: number[] = [];
      const wCounts: Partial<Record<MoveClassification, number>> = {};
      const bCounts: Partial<Record<MoveClassification, number>> = {};
      const evalPoints: number[] = [Math.max(-900, Math.min(900, startRes.scoreCp))];

      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        const prev = evals[i];
        const afterRes = analyzePosition(mv.fenAfter, { maxDepth: 2, multiPv: 1, timeBudgetMs: 95 });
        evals.push({
          scoreCp: afterRes.scoreCp,
          mateIn: afterRes.mateIn,
          bestUci: afterRes.bestMoveUci,
          bestSan: afterRes.bestMoveSan,
        });

        const isWhiteMove = mv.color === 'w';
        const isBook = getBookCandidateSan(moves.slice(0, i).map((m) => m.san)).includes(mv.san);
        const playedBest = Boolean(prev.bestUci && mv.uci.startsWith(prev.bestUci.slice(0, 4)));
        const isSacrifice =
          Boolean(mv.captured) &&
          getPieceMaterialValue(mv.captured!) <
            getPieceMaterialValue(new Chess(fenCursor).get(mv.from)?.type || 'p');

        const { classification, cpLoss } = classifyMove({
          prevScoreWhiteCp: prev.scoreCp,
          nextScoreWhiteCp: afterRes.scoreCp,
          prevMateWhite: prev.mateIn,
          nextMateWhite: afterRes.mateIn,
          isWhiteMove,
          isBookMove: isBook,
          playedBest,
          isSacrifice,
        });

        if (!isBook) {
          if (isWhiteMove) wLosses.push(cpLoss);
          else bLosses.push(cpLoss);
        }
        if (isWhiteMove) wCounts[classification] = (wCounts[classification] || 0) + 1;
        else bCounts[classification] = (bCounts[classification] || 0) + 1;

        updated.push({
          ...mv,
          classification,
          cpLoss,
          evalAfterCp: afterRes.scoreCp,
          mateAfter: afterRes.mateIn,
          bestBeforeSan: prev.bestSan,
        });

        const pt =
          afterRes.mateIn !== null
            ? afterRes.mateIn >= 0
              ? 900
              : -900
            : Math.max(-900, Math.min(900, afterRes.scoreCp));
        evalPoints.push(pt);
        fenCursor = mv.fenAfter;
      }

      setMoves(updated);
      setReviewSummary({
        whiteAccuracy: computeAccuracyPercent(wLosses),
        blackAccuracy: computeAccuracyPercent(bLosses),
        whiteCounts: wCounts,
        blackCounts: bCounts,
        evalPoints,
      });
      setIsReviewing(false);
    }, 30);
  }, [moves, isReviewing, startFen]);

  // Board pointer handlers (click-to-move + smooth drag-and-drop + right-click arrows)
  const handleSquarePointerDown = (e: React.PointerEvent, sq: Square, piece: PieceCode | null) => {
    if (e.button === 2) {
      rightDragStartRef.current = sq;
      return;
    }
    if (e.button !== 0 || pendingPromotion) return;

    const canControl =
      activePuzzle
        ? puzzleFeedback?.kind !== 'done' && isAtHead
        : activeOpening
        ? chessAtView.turn() === activeOpening.color && isAtHead
        : gameMode === 'engine'
        ? chessAtView.turn() === playerColor && !isGameEnded && !isBotThinking
        : !isGameEnded || gameMode === 'analysis';

    // If a piece is already selected and user clicks a legal destination, move immediately
    if (selectedSq && selectedSq !== sq && legalTargetsForSelected.has(sq)) {
      if (canControl) {
        tryMoveOrPromote(selectedSq, sq);
      }
      return;
    }

    if (piece && canControl && piece[0] === chessAtView.turn()) {
      setSelectedSq(sq);
      setDragState({
        from: sq,
        piece,
        x: e.clientX,
        y: e.clientY,
        active: false,
      });
    } else {
      setSelectedSq(null);
    }
  };

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              active: prev.active || Math.hypot(e.clientX - prev.x, e.clientY - prev.y) > 4,
            }
          : null
      );
    };
    const onUp = (e: PointerEvent) => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (rect && dragState.active) {
        const dropSq = coordsToSquare(e.clientX, e.clientY, rect, flipped);
        if (dropSq && dropSq !== dragState.from) {
          tryMoveOrPromote(dragState.from, dropSq);
        }
      }
      setDragState(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [dragState, flipped, tryMoveOrPromote]);

  const handleSquareContextUp = (sq: Square) => {
    const start = rightDragStartRef.current;
    rightDragStartRef.current = null;
    if (!start) return;
    if (start === sq) {
      setMarkedSquares((prev) => (prev.includes(sq) ? prev.filter((x) => x !== sq) : [...prev, sq]));
    } else {
      const key = `${start}-${sq}`;
      setUserArrows((prev) =>
        prev.some((a) => a.key === key)
          ? prev.filter((a) => a.key !== key)
          : [...prev, { from: start, to: sq, color: 'rgba(245, 158, 11, 0.85)', key }]
      );
    }
  };

  // Build PGN string
  const currentPgn = useMemo(() => {
    const c = new Chess(startFen);
    for (const m of moves) {
      try {
        c.move(m.san);
      } catch {
        break;
      }
    }
    return c.pgn();
  }, [startFen, moves]);

  const handleCopy = (kind: 'fen' | 'pgn') => {
    const val = kind === 'fen' ? currentFen : currentPgn || '';
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedFlag(kind);
    window.setTimeout(() => setCopiedFlag(null), 1600);
  };

  const handleLoadImport = () => {
    const raw = importText.trim();
    if (!raw) return;
    setImportError(null);
    try {
      // Try FEN first
      const cFen = new Chess(raw);
      setActiveOpening(null);
      setStartFen(cFen.fen());
      setMoves([]);
      setViewPly(0);
      setGameMode('analysis');
      setResignedBy(null);
      setTimeoutWinner(null);
      setReviewSummary(null);
      setImportText('');
      return;
    } catch {
      // Fall through to PGN
    }
    try {
      const cPgn = new Chess();
      cPgn.loadPgn(raw);
      const hist = cPgn.history({ verbose: true });
      const replay = new Chess();
      const loaded: MoveRecord[] = [];
      for (const mv of hist) {
        const applied = replay.move(mv.san);
        if (!applied) break;
        loaded.push({
          ply: loaded.length + 1,
          san: applied.san,
          uci: applied.from + applied.to + (applied.promotion || ''),
          from: applied.from,
          to: applied.to,
          color: applied.color,
          fenAfter: replay.fen(),
          captured: applied.captured,
          promotion: applied.promotion,
        });
      }
      setActiveOpening(null);
      setStartFen(BOARD_START_FEN);
      setMoves(loaded);
      setViewPly(loaded.length);
      setGameMode('analysis');
      setResignedBy(null);
      setTimeoutWinner(null);
      setReviewSummary(null);
      setImportText('');
    } catch {
      setImportError(tr('Некорректный FEN или PGN.', 'Буруу FEN эсвэл PGN.', 'Invalid FEN or PGN.'));
    }
  };

  // Compute arrows to display over the SVG overlay
  const renderedArrows = useMemo(() => {
    const list: BoardArrow[] = [...userArrows];
    if (activePuzzle && puzzleShowHint && puzzleFeedback?.kind !== 'done') {
      const temp = new Chess(currentFen);
      try {
        const mv = temp.move(activePuzzle.solutionSan[0]);
        if (mv) {
          list.push({
            from: mv.from,
            to: mv.to,
            color: 'rgba(234, 179, 8, 0.9)',
            key: `pz-${mv.from}-${mv.to}`,
          });
        }
      } catch {
        // ignore
      }
    } else if (activeOpening && openingShowHint && openingStepIdx < activeOpening.moves.length) {
      const expected = activeOpening.moves[openingStepIdx];
      if (chessAtView.turn() === activeOpening.color) {
        const temp = new Chess(currentFen);
        try {
          const mv = temp.move(expected.san);
          if (mv) {
            list.push({
              from: mv.from,
              to: mv.to,
              color: 'rgba(234, 179, 8, 0.88)',
              key: `op-${mv.from}-${mv.to}`,
            });
          }
        } catch {
          // ignore
        }
      }
    } else if ((showBestArrow && (activeTab === 'analysis' || hintActive)) && analysis?.bestMoveUci) {
      const from = analysis.bestMoveUci.slice(0, 2) as Square;
      const to = analysis.bestMoveUci.slice(2, 4) as Square;
      list.push({
        from,
        to,
        color: 'rgba(129, 182, 76, 0.88)',
        key: `eng-${from}-${to}`,
      });
    }
    return list;
  }, [userArrows, activePuzzle, puzzleShowHint, puzzleFeedback, activeOpening, openingShowHint, openingStepIdx, chessAtView, currentFen, showBestArrow, activeTab, hintActive, analysis]);

  const theme = BOARD_THEMES[boardThemeId];
  const boardMatrix = chessAtView.board();
  const displayRows = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  const evalWhitePct = evalToWhiteBarPercent(analysis?.scoreCp ?? 0, analysis?.mateIn ?? null);
  const evalText = formatEval(analysis?.scoreCp ?? 0, analysis?.mateIn ?? null);

  const topColor: 'w' | 'b' = flipped ? 'w' : 'b';
  const bottomColor: 'w' | 'b' = flipped ? 'b' : 'w';

  const renderPlayerStrip = (side: 'w' | 'b') => {
    const isTurn = chessAtView.turn() === side && !isGameEnded;
    const isBotSide = gameMode === 'engine' && !activeOpening && side !== playerColor;
    const label =
      activeOpening
        ? side === activeOpening.color
          ? tr('Вы (ученик)', 'Та (суралцагч)', 'You (student)')
          : tr('Тренер (дебют)', 'Дасгалжуулагч (гараа)', 'Opening Trainer')
        : isBotSide
        ? tr(`Движок · ${engineLevel}`, `Хөдөлгүүр · ${engineLevel}`, `Engine · ${engineLevel}`)
        : gameMode === 'analysis'
        ? side === 'w'
          ? tr('Белые', 'Цагаан', 'White')
          : tr('Чёрные', 'Хар', 'Black')
        : side === 'w'
        ? tr('Белые', 'Цагаан', 'White')
        : tr('Чёрные', 'Хар', 'Black');

    const captured = side === 'w' ? material.whiteCaptured : material.blackCaptured;
    const adv = side === 'w' ? material.deltaWhite : -material.deltaWhite;
    const sec = side === 'w' ? whiteSec : blackSec;
    const lowTime = timeControl !== 'unlimited' && sec <= 20;

    return (
      <div className="flex items-center justify-between gap-3 py-1.5 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-7 h-7 rounded-md flex items-center justify-center border shrink-0 ${
              side === 'w'
                ? 'bg-[#FAF8F2] border-[#CBD5E1] text-[#0F172A]'
                : 'bg-[#1E222A] border-[#334155] text-[#F4F1EA]'
            }`}
          >
            <ChessPieceSvg piece={side === 'w' ? 'wK' : 'bK'} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">
              <span>{label}</span>
              {isBotSide && isBotThinking && (
                <span className="text-[11px] font-normal text-[#1D4ED8] dark:text-[#60A5FA]">
                  {tr('думает…', 'бодож байна…', 'thinking…')}
                </span>
              )}
              {isTurn && !isBotThinking && (
                <span className="text-[11px] font-normal text-[#64748B] dark:text-[#9CA3AF]">
                  {tr('· ход', '· нүүдэл', '· turn')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 min-h-[18px]">
              {captured.slice(0, 12).map((pc, idx) => (
                <ChessPieceSvg key={`${pc}-${idx}`} piece={pc} className="w-3.5 h-3.5 -ml-0.5 first:ml-0" />
              ))}
              {adv > 0 && (
                <span className="text-[11px] font-mono font-semibold text-[#475569] dark:text-[#CBD5E1] ml-1 tabular-nums">
                  +{adv}
                </span>
              )}
            </div>
          </div>
        </div>

        {!activeOpening && gameMode !== 'analysis' && timeControl !== 'unlimited' && (
          <div
            className={`px-2.5 py-1 rounded-md font-mono text-sm font-bold tabular-nums shrink-0 border ${
              lowTime && isTurn
                ? 'bg-[#DC2626] text-white border-[#B91C1C]'
                : isTurn
                ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                : 'bg-[#F1F5F9] dark:bg-[#1A1D23] text-[#475569] dark:text-[#9CA3AF] border-[#E2E8F0] dark:border-[#262A33]'
            }`}
          >
            {formatClock(sec)}
          </div>
        )}
      </div>
    );
  };

  // Group moves into pairs for Chess.com-style move table
  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; white?: MoveRecord; black?: MoveRecord }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: moves[i],
        black: moves[i + 1],
      });
    }
    return pairs;
  }, [moves]);

  const filteredOpenings = useMemo(
    () => CHESS_OPENINGS.filter((op) => openingFilter === 'all' || op.color === openingFilter),
    [openingFilter]
  );

  const handleAskAiCoach = () => {
    if (!onOpenAiTeacher) return;
    const opName = detectedOpening ? pickLoc(detectedOpening.opening.name) : tr('неизвестный дебют', 'тодорхойгүй гараа', 'custom position');
    const prompt = tr(
      `Разбери мою шахматную позицию как тренер:\nFEN: ${currentFen}\nДебют: ${opName}\nОценка движка: ${evalText} (лучший ход: ${analysis?.bestMoveSan || '—'})\nПоследний ход: ${lastMove?.san || 'начальная позиция'}.\nОбъясни главный план, угрозы и как лучше продолжать.`,
      `Миний шатрын байрлалыг дасгалжуулагчийн хувьд шинжилж өгнө үү:\nFEN: ${currentFen}\nГараа: ${opName}\nҮнэлгээ: ${evalText} (шилдэг нүүдэл: ${analysis?.bestMoveSan || '—'})\nСүүлийн нүүдэл: ${lastMove?.san || 'эхлэл'}.`,
      `Analyze this chess position like a coach:\nFEN: ${currentFen}\nOpening: ${opName}\nEngine eval: ${evalText} (best move: ${analysis?.bestMoveSan || '—'})\nLast move: ${lastMove?.san || 'start position'}.\nExplain the main plan, threats, and candidate ideas.`
    );
    onOpenAiTeacher(prompt);
  };

  return (
    <section
      id="chess"
      className="py-16 sm:py-20 bg-[#F8FAFC] dark:bg-[#0D0F13] border-t border-[#E2E8F0] dark:border-[#262A33]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono text-[#64748B] dark:text-[#9CA3AF] mb-1.5">
              {tr('Интерактивная студия · Правила ФИДЕ · Дебютная книга · Анализ α-β', 'Интерактив студи · ФИДЕ дүрэм · Гарааны ном · α-β шинжилгээ', 'Interactive studio · FIDE rules · Opening trainer · α-β engine')}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Шахматы, дебюты и оценка ходов', 'Шатар, гарааны сургалт ба нүүдлийн үнэлгээ', 'Chess, Openings & Move Analysis')}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Играйте против движка или вдвоём, проходите 12 классических дебютов с подсказками и проверяйте каждый ход с шкалой оценки, точностью % и лучшими линиями.',
                'Хөдөлгүүрийн эсрэг эсвэл хоёул тоглож, 12 сонгодог гарааг заавартайгаар сураад нүүдэл бүрийг үнэлгээний шугам болон нарийвчлалын хувиар шалгаарай.',
                'Play against the engine or a friend, drill 12 classic openings with live coaching, and review every move with an evaluation bar, accuracy %, and MultiPV lines.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] transition-colors cursor-pointer"
              title={soundEnabled ? tr('Выключить звук', 'Дуу унтраах', 'Mute sound') : tr('Включить звук', 'Дуу асаах', 'Unmute sound')}
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{soundEnabled ? tr('Звук вкл', 'Дуутай', 'Sound on') : tr('Без звука', 'Дуугүй', 'Muted')}</span>
            </button>
            {onOpenAiTeacher && (
              <button
                type="button"
                onClick={handleAskAiCoach}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{tr('ИИ-тренер', 'AI дасгалжуулагч', 'AI Coach')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Chess.com-style Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px] gap-6 items-start">
          {/* Left: Eval Bar + Player Strips + Chessboard */}
          <div className="flex flex-col items-center lg:items-start w-full">
            <div className="w-full max-w-[660px] mx-auto">
              {/* Live status & detected opening */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1 text-xs">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{gameStatusText}</span>
                {detectedOpening ? (
                  <span className="text-[#64748B] dark:text-[#9CA3AF] truncate max-w-[320px]">
                    <span className="font-mono">{detectedOpening.opening.eco}</span> · {pickLoc(detectedOpening.opening.name)}
                  </span>
                ) : activeOpening ? (
                  <span className="text-[#64748B] dark:text-[#9CA3AF]">
                    <span className="font-mono">{activeOpening.eco}</span> · {pickLoc(activeOpening.name)}
                  </span>
                ) : (
                  <span className="text-[#64748B] dark:text-[#9CA3AF] font-mono tabular-nums">
                    {tr('Глубина', 'Гүн', 'Depth')} {analysis?.depth ?? 0} · {evalText}
                  </span>
                )}
              </div>

              {renderPlayerStrip(topColor)}

              {/* Board + Eval Bar Container */}
              <div className="flex items-stretch gap-2 w-full">
                {showEvalBar && (
                  <div
                    className="relative w-7 sm:w-8 rounded-md overflow-hidden border border-[#CBD5E1] dark:border-[#334155] bg-[#1E222A] shrink-0 select-none"
                    title={tr('Шкала оценки (позиция белых vs чёрных)', 'Үнэлгээний шугам', 'Evaluation bar')}
                  >
                    <div
                      className="absolute inset-x-0 bg-[#F4F2EC] transition-all duration-300 ease-out"
                      style={{
                        height: `${evalWhitePct}%`,
                        bottom: flipped ? 'auto' : 0,
                        top: flipped ? 0 : 'auto',
                      }}
                    />
                    <span
                      className={`absolute inset-x-0 text-center font-mono text-[10px] font-bold tabular-nums leading-none py-1.5 ${
                        (flipped ? evalWhitePct >= 50 : evalWhitePct < 50)
                          ? 'top-0 text-white'
                          : 'bottom-0 text-[#1E222A]'
                      }`}
                    >
                      {evalText}
                    </span>
                  </div>
                )}

                {/* Chessboard */}
                <div
                  ref={boardRef}
                  className="relative flex-1 aspect-square rounded-md overflow-hidden border border-[#94A3B8]/50 dark:border-[#334155] shadow-md select-none touch-none"
                  onContextMenu={(e) => e.preventDefault()}
                >
                  <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
                    {displayRows.map((rankChar, rowIdx) =>
                      displayFiles.map((fileChar, colIdx) => {
                        const sq = (fileChar + rankChar) as Square;
                        const boardR = 8 - parseInt(rankChar, 10);
                        const boardC = fileChar.charCodeAt(0) - 97;
                        const cell = boardMatrix[boardR]?.[boardC] ?? null;
                        const pieceCode: PieceCode | null = cell
                          ? ((cell.color + cell.type.toUpperCase()) as PieceCode)
                          : null;

                        const isLight = (boardR + boardC) % 2 === 0;
                        const isLastFrom = lastMove?.from === sq;
                        const isLastTo = lastMove?.to === sq;
                        const isSelected = selectedSq === sq;
                        const legalTarget = legalTargetsForSelected.get(sq);
                        const isKingChecked = checkedKingSq === sq;
                        const isMarked = markedSquares.includes(sq);
                        const showBadgeOnSq =
                          lastMove &&
                          lastMove.to === sq &&
                          lastMove.classification &&
                          !activeOpening;

                        let bg = isLight ? theme.light : theme.dark;
                        if (isLastFrom || isLastTo) {
                          bg = isLight ? theme.lastLight : theme.lastDark;
                        }

                        const isBeingDragged = dragState?.active && dragState.from === sq;

                        return (
                          <div
                            key={sq}
                            data-square={sq}
                            onPointerDown={(e) => handleSquarePointerDown(e, sq, pieceCode)}
                            onPointerUp={(e) => {
                              if (e.button === 2) handleSquareContextUp(sq);
                            }}
                            style={{ backgroundColor: bg }}
                            className="relative flex items-center justify-center cursor-pointer"
                          >
                            {isSelected && (
                              <div
                                className="absolute inset-0 pointer-events-none"
                                style={{ backgroundColor: theme.selectBg }}
                              />
                            )}
                            {isMarked && (
                              <div className="absolute inset-0 bg-[#DC2626]/45 pointer-events-none" />
                            )}
                            {isKingChecked && (
                              <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                  background:
                                    'radial-gradient(circle, rgba(220,38,38,0.88) 0%, rgba(220,38,38,0.35) 55%, transparent 80%)',
                                }}
                              />
                            )}

                            {/* Coordinates */}
                            {colIdx === 0 && (
                              <span
                                style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                                className="absolute top-0.5 left-1 text-[10px] font-bold leading-none pointer-events-none opacity-85"
                              >
                                {rankChar}
                              </span>
                            )}
                            {rowIdx === 7 && (
                              <span
                                style={{ color: isLight ? theme.coordLight : theme.coordDark }}
                                className="absolute bottom-0.5 right-1 text-[10px] font-bold leading-none pointer-events-none opacity-85"
                              >
                                {fileChar}
                              </span>
                            )}

                            {/* Piece */}
                            {pieceCode && (
                              <div
                                className={`w-[86%] h-[86%] transition-opacity duration-100 ${
                                  isBeingDragged ? 'opacity-25' : 'opacity-100'
                                }`}
                              >
                                <ChessPieceSvg piece={pieceCode} />
                              </div>
                            )}

                            {/* Legal move indicator */}
                            {legalTarget && !legalTarget.isCapture && (
                              <div className="absolute w-[28%] h-[28%] rounded-full bg-black/22 pointer-events-none" />
                            )}
                            {legalTarget && legalTarget.isCapture && (
                              <div className="absolute inset-[6%] rounded-full border-[4px] border-black/25 pointer-events-none" />
                            )}

                            {/* Chess.com-style move classification badge */}
                            {showBadgeOnSq && lastMove.classification && (
                              <div
                                className={`absolute -top-0.5 -right-0.5 z-10 w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shadow ${
                                  MOVE_BADGE_META[lastMove.classification].bgClass
                                } ${MOVE_BADGE_META[lastMove.classification].textClass}`}
                                title={
                                  lang === 'mn'
                                    ? MOVE_BADGE_META[lastMove.classification].labelMn
                                    : lang === 'en'
                                    ? MOVE_BADGE_META[lastMove.classification].labelEn
                                    : MOVE_BADGE_META[lastMove.classification].labelRu
                                }
                              >
                                {MOVE_BADGE_META[lastMove.classification].code}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* SVG Arrow Overlay */}
                  {renderedArrows.length > 0 && (
                    <svg
                      viewBox="0 0 800 800"
                      className="absolute inset-0 w-full h-full pointer-events-none z-10"
                    >
                      <defs>
                        {renderedArrows.map((ar) => (
                          <marker
                            key={`mk-${ar.key}`}
                            id={`arrow-${ar.key}`}
                            viewBox="0 0 10 10"
                            refX="6"
                            refY="5"
                            markerWidth="4.5"
                            markerHeight="4.5"
                            orient="auto-start-reverse"
                          >
                            <path d="M 0 0 L 10 5 L 0 10 z" fill={ar.color} />
                          </marker>
                        ))}
                      </defs>
                      {renderedArrows.map((ar) => {
                        const a = squareToCoords(ar.from, flipped);
                        const b = squareToCoords(ar.to, flipped);
                        const dx = b.x - a.x;
                        const dy = b.y - a.y;
                        const len = Math.hypot(dx, dy) || 1;
                        const endX = b.x - (dx / len) * 20;
                        const endY = b.y - (dy / len) * 20;
                        return (
                          <line
                            key={ar.key}
                            x1={a.x}
                            y1={a.y}
                            x2={endX}
                            y2={endY}
                            stroke={ar.color}
                            strokeWidth="16"
                            strokeLinecap="round"
                            markerEnd={`url(#arrow-${ar.key})`}
                          />
                        );
                      })}
                    </svg>
                  )}

                  {/* Promotion Picker Overlay */}
                  {pendingPromotion && (
                    <div className="absolute inset-0 z-30 bg-black/45 flex items-center justify-center p-4">
                      <div className="bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl p-4 shadow-xl">
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-3 text-center">
                          {tr('Выберите фигуру превращения', 'Шилжих дүрсээ сонгоно уу', 'Choose promotion piece')}
                        </div>
                        <div className="flex items-center gap-2">
                          {(['q', 'r', 'b', 'n'] as PieceSymbol[]).map((pt) => {
                            const pc = (pendingPromotion.color + pt.toUpperCase()) as PieceCode;
                            return (
                              <button
                                key={pt}
                                type="button"
                                onClick={() => {
                                  const { from, to } = pendingPromotion;
                                  setPendingPromotion(null);
                                  commitMove(from, to, pt);
                                }}
                                className="w-14 h-14 p-2 rounded-lg bg-[#F1F5F9] dark:bg-[#1E222A] hover:bg-[#E2E8F0] dark:hover:bg-[#2A2F3A] border border-[#CBD5E1] dark:border-[#334155] transition-colors cursor-pointer"
                              >
                                <ChessPieceSvg piece={pc} />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Game-Over Banner Overlay */}
                  {isGameEnded && !activeOpening && !activePuzzle && (
                    <div className="absolute inset-0 z-20 bg-black/50 flex items-center justify-center p-4">
                      <div className="bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl p-5 shadow-2xl max-w-xs w-full text-center space-y-3">
                        <Trophy className="w-8 h-8 text-[#E5B82E] mx-auto" />
                        <div className="text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                          {gameStatusText}
                        </div>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleNewGame()}
                            className="py-2 px-3 rounded-lg bg-[#81B64C] hover:bg-[#72A440] text-white text-xs font-bold cursor-pointer"
                          >
                            {tr('Реванш', 'Дахин тоглох', 'Rematch')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('play');
                              handleRunReview();
                            }}
                            className="py-2 px-3 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-bold cursor-pointer"
                          >
                            {tr('Обзор партии', 'Шалгах', 'Review')}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {renderPlayerStrip(bottomColor)}

              {/* Quick Board Toolbar */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => { setViewPly(0); setSelectedSq(null); }}
                    disabled={viewPly === 0}
                    className="p-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] disabled:opacity-40 text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                    title={tr('В начало', 'Эхлэл рүү', 'First move')}
                  >
                    <ChevronsLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setViewPly((p) => Math.max(0, p - 1)); setSelectedSq(null); }}
                    disabled={viewPly === 0}
                    className="p-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] disabled:opacity-40 text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                    title={tr('Назад', 'Өмнөх', 'Previous move')}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setViewPly((p) => Math.min(moves.length, p + 1)); setSelectedSq(null); }}
                    disabled={viewPly >= moves.length}
                    className="p-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] disabled:opacity-40 text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                    title={tr('Вперёд', 'Дараах', 'Next move')}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => { setViewPly(moves.length); setSelectedSq(null); }}
                    disabled={viewPly >= moves.length}
                    className="p-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] disabled:opacity-40 text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                    title={tr('В конец', 'Төгсгөл рүү', 'Latest move')}
                  >
                    <ChevronsRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                    title={tr('Перевернуть доску', 'Хөлөг эргүүлэх', 'Flip board')}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tr('Повернуть', 'Эргүүлэх', 'Flip')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={moves.length === 0}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] disabled:opacity-40 text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26] cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{tr('Отмена', 'Буцаах', 'Undo')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHintActive((h) => !h)}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                      hintActive
                        ? 'bg-[#81B64C] text-white border-[#6E9E3D]'
                        : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1A1E26]'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{tr('Подсказка', 'Санамж', 'Hint')}</span>
                  </button>
                  {!activeOpening && gameMode !== 'analysis' && !isGameEnded && moves.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setResignedBy(gameMode === 'engine' ? playerColor : chessAtHead.turn());
                        playChessSound('gameover', soundEnabled);
                      }}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#14171D] text-xs font-medium text-[#DC2626] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#2B1517] cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{tr('Сдаться', 'Бууж өгөх', 'Resign')}</span>
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#848077]">
                {tr(
                  'Подсказка: перетаскивайте или кликайте фигуры. Правый клик — выделить клетку или нарисовать стрелку плана.',
                  'Зөвлөмж: дүрсээ чирэх эсвэл дарж нүүнэ үү. Баруун товчлуураар сум зурна.',
                  'Tip: Drag or click to move. Right-click or right-drag to highlight squares and draw plan arrows.'
                )}
              </p>
            </div>
          </div>

          {/* Right: Chess.com-style Tabbed Control Panel */}
          <div className="bg-white dark:bg-[#14171D] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl overflow-hidden shadow-sm flex flex-col">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318]">
              {[
                { id: 'play' as const, icon: Play, label: tr('Игра', 'Тоглох', 'Play') },
                { id: 'openings' as const, icon: BookOpen, label: tr('Дебюты', 'Гараа', 'Openings') },
                { id: 'puzzles' as const, icon: Puzzle, label: tr('Пазлы', 'Бодлого', 'Puzzles') },
                { id: 'analysis' as const, icon: Cpu, label: tr('Анализ', 'Шинж', 'Analysis') },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2.5 px-1 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#81B64C] text-[#0F172A] dark:text-[#F4F1EA] bg-white dark:bg-[#14171D]'
                        : 'border-transparent text-[#64748B] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-4 max-h-[700px] overflow-y-auto">
              {/* TAB 1: PLAY & GAME REVIEW */}
              {activeTab === 'play' && (
                <>
                  {/* Mode Selector */}
                  <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1A1D23]">
                    {[
                      { id: 'engine' as const, label: tr('С движком', 'Хөдөлгүүр', 'vs Engine') },
                      { id: 'local' as const, label: tr('2 игрока', '2 тоглогч', '2 Players') },
                      { id: 'analysis' as const, label: tr('Свободно', 'Чөлөөт', 'Free Board') },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleNewGame(undefined, m.id)}
                        className={`py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          gameMode === m.id && !activeOpening
                            ? 'bg-white dark:bg-[#14171D] text-[#0F172A] dark:text-[#F4F1EA] shadow-sm'
                            : 'text-[#64748B] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Engine Rating & Side & Time Control */}
                  {gameMode === 'engine' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="text-[11px] font-medium text-[#64748B] dark:text-[#9CA3AF] mb-1">
                          {tr('Сила движка', 'Түвшин (Elo)', 'Engine Elo')}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {([800, 1200, 1600, 2000] as EngineLevel[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setEngineLevel(lvl)}
                              className={`py-1 rounded-md text-xs font-mono font-semibold tabular-nums border cursor-pointer ${
                                engineLevel === lvl
                                  ? 'bg-[#81B64C] text-white border-[#6E9E3D]'
                                  : 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#262A33]'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] font-medium text-[#64748B] dark:text-[#9CA3AF] mb-1">
                          {tr('Играть за', 'Өнгө сонгох', 'Play as')}
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {([
                            { id: 'w' as const, label: tr('Б', 'Ц', 'W') },
                            { id: 'random' as const, label: '?' },
                            { id: 'b' as const, label: tr('Ч', 'Х', 'B') },
                          ]).map((side) => (
                            <button
                              key={side.id}
                              type="button"
                              onClick={() => {
                                setPlayerSidePref(side.id);
                                handleNewGame(side.id, 'engine');
                              }}
                              className={`py-1 rounded-md text-xs font-semibold border cursor-pointer ${
                                playerSidePref === side.id
                                  ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                                  : 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#262A33]'
                              }`}
                            >
                              {side.label}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-4 gap-1 mt-1">
                          {(['bullet', 'blitz', 'rapid', 'unlimited'] as TimeControlId[]).map((tc) => (
                            <button
                              key={tc}
                              type="button"
                              onClick={() => {
                                setTimeControl(tc);
                                setWhiteSec(TIME_CONTROLS[tc].initialSec);
                                setBlackSec(TIME_CONTROLS[tc].initialSec);
                              }}
                              className={`py-1 rounded-md text-[10px] font-mono tabular-nums border cursor-pointer ${
                                timeControl === tc
                                  ? 'bg-[#1D4ED8] text-white border-transparent'
                                  : 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#64748B] dark:text-[#9CA3AF] border-[#E2E8F0] dark:border-[#262A33]'
                              }`}
                            >
                              {TIME_CONTROLS[tc].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Primary Action Row */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleNewGame()}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#81B64C] hover:bg-[#72A440] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{tr('Новая партия', 'Шинэ тоглолт', 'New Game')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRunReview}
                      disabled={moves.length === 0 || isReviewing}
                      className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] disabled:opacity-45 text-white dark:text-[#0B0C0E] text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {isReviewing
                          ? tr('Анализирую…', 'Шалгаж байна…', 'Reviewing…')
                          : tr('Обзор партии', 'Тоглолтын дүн', 'Game Review')}
                      </span>
                    </button>
                  </div>

                  {/* Game Review Accuracy & Evaluation Graph */}
                  {reviewSummary && (
                    <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318] space-y-2.5">
                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-2 rounded-md bg-white dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                          <div className="text-[11px] text-[#64748B] dark:text-[#9CA3AF]">
                            {tr('Точность белых', 'Цагааны нарийвчлал', 'White Accuracy')}
                          </div>
                          <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                            {reviewSummary.whiteAccuracy.toFixed(1)}%
                          </div>
                        </div>
                        <div className="p-2 rounded-md bg-white dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
                          <div className="text-[11px] text-[#64748B] dark:text-[#9CA3AF]">
                            {tr('Точность чёрных', 'Харын нарийвчлал', 'Black Accuracy')}
                          </div>
                          <div className="text-xl font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                            {reviewSummary.blackAccuracy.toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      {/* Evaluation Graph SVG */}
                      {reviewSummary.evalPoints.length >= 2 && (
                        <div className="relative h-20 rounded-md overflow-hidden bg-[#1E222A] border border-[#CBD5E1] dark:border-[#334155]">
                          <svg
                            viewBox={`0 0 ${reviewSummary.evalPoints.length - 1} 100`}
                            preserveAspectRatio="none"
                            className="w-full h-full cursor-pointer"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                              const target = Math.round(ratio * (reviewSummary.evalPoints.length - 1));
                              setViewPly(target);
                            }}
                          >
                            <polygon
                              fill="#F4F2EC"
                              points={`0,100 ${reviewSummary.evalPoints
                                .map((cp, i) => `${i},${100 - evalToWhiteBarPercent(cp, null)}`)
                                .join(' ')} ${reviewSummary.evalPoints.length - 1},100`}
                            />
                            <line
                              x1="0"
                              y1="50"
                              x2={reviewSummary.evalPoints.length - 1}
                              y2="50"
                              stroke="rgba(148,163,184,0.45)"
                              strokeWidth="0.6"
                            />
                            <line
                              x1={viewPly}
                              y1="0"
                              x2={viewPly}
                              y2="100"
                              stroke="#81B64C"
                              strokeWidth="0.9"
                            />
                          </svg>
                        </div>
                      )}

                      {/* Badge Breakdown */}
                      <div className="space-y-1 text-[11px]">
                        {(['brilliant', 'great', 'best', 'book', 'inaccuracy', 'mistake', 'blunder'] as MoveClassification[]).map(
                          (cls) => {
                            const wc = reviewSummary.whiteCounts[cls] || 0;
                            const bc = reviewSummary.blackCounts[cls] || 0;
                            if (wc === 0 && bc === 0) return null;
                            const meta = MOVE_BADGE_META[cls];
                            return (
                              <div key={cls} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                                <span className="font-mono font-semibold text-right tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                                  {wc}
                                </span>
                                <span className="flex items-center gap-1.5 text-[#475569] dark:text-[#CBD5E1] min-w-[120px] justify-center">
                                  <span className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${meta.bgClass} ${meta.textClass}`}>
                                    {meta.code}
                                  </span>
                                  <span>
                                    {lang === 'mn' ? meta.labelMn : lang === 'en' ? meta.labelEn : meta.labelRu}
                                  </span>
                                </span>
                                <span className="font-mono font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                                  {bc}
                                </span>
                              </div>
                            );
                          }
                        )}
                      </div>
                    </div>
                  )}

                  {/* Move History Table */}
                  <div className="border border-[#E2E8F0] dark:border-[#262A33] rounded-lg overflow-hidden">
                    <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#101318] border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-medium text-[#64748B] dark:text-[#9CA3AF]">
                      <span>{tr('Список ходов', 'Нүүдлийн жагсаалт', 'Move list')}</span>
                      <span className="font-mono tabular-nums">{moves.length} {tr('пл.', 'нүүд.', 'ply')}</span>
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-[#F1F5F9] dark:divide-[#1E222A]">
                      {movePairs.length === 0 ? (
                        <div className="p-4 text-center text-xs text-[#64748B] dark:text-[#848077]">
                          {tr('Сделайте первый ход на доске.', 'Хөлөг дээр эхний нүүдлээ хийнэ үү.', 'Make your first move on the board.')}
                        </div>
                      ) : (
                        movePairs.map((pair) => (
                          <div
                            key={pair.num}
                            className="grid grid-cols-[36px_1fr_1fr] items-center text-xs font-mono"
                          >
                            <span className="px-2 py-1.5 text-[#64748B] dark:text-[#848077] tabular-nums">
                              {pair.num}.
                            </span>
                            {[pair.white, pair.black].map((mv, idx) =>
                              mv ? (
                                <button
                                  key={mv.ply}
                                  type="button"
                                  onClick={() => { setViewPly(mv.ply); setSelectedSq(null); }}
                                  className={`px-2 py-1.5 text-left flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                                    viewPly === mv.ply
                                      ? 'bg-[#81B64C]/25 text-[#0F172A] dark:text-[#F4F1EA] font-bold'
                                      : 'text-[#0F172A] dark:text-[#E2E8F0] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A]'
                                  }`}
                                >
                                  <span>{mv.san}</span>
                                  {mv.classification && (
                                    <span
                                      className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center shrink-0 ${
                                        MOVE_BADGE_META[mv.classification].bgClass
                                      } ${MOVE_BADGE_META[mv.classification].textClass}`}
                                    >
                                      {MOVE_BADGE_META[mv.classification].code}
                                    </span>
                                  )}
                                </button>
                              ) : (
                                <span key={`empty-${pair.num}-${idx}`} className="px-2 py-1.5" />
                              )
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* TAB 2: OPENING TRAINER */}
              {activeTab === 'openings' && (
                <div className="space-y-3">
                  {activeOpening ? (
                    <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318] space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#9CA3AF]">
                            {activeOpening.eco} · {activeOpening.color === 'w' ? tr('За белых', 'Цагаанаар', 'As White') : tr('За чёрных', 'Хараар', 'As Black')}
                          </div>
                          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                            {pickLoc(activeOpening.name)}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveOpening(null)}
                          className="text-xs font-medium text-[#64748B] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                        >
                          {tr('К списку', 'Жагсаалт', 'All')}
                        </button>
                      </div>

                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                        {tr('Шаг', 'Алхам', 'Step')}{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {Math.min(openingStepIdx, activeOpening.moves.length)} / {activeOpening.moves.length}
                        </span>
                      </div>

                      {openingFeedback && (
                        <div
                          className={`p-2.5 rounded-md text-xs border flex items-start gap-2 ${
                            openingFeedback.kind === 'wrong'
                              ? 'bg-[#FEF2F2] dark:bg-[#2B1517] border-[#FECACA] dark:border-[#7F1D1D] text-[#991B1B] dark:text-[#FCA5A5]'
                              : openingFeedback.kind === 'done'
                              ? 'bg-[#ECFDF5] dark:bg-[#0F2A1F] border-[#A7F3D0] dark:border-[#065F46] text-[#065F46] dark:text-[#6EE7B7]'
                              : 'bg-white dark:bg-[#1A1D23] border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#E2E8F0]'
                          }`}
                        >
                          {openingFeedback.kind === 'wrong' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <Check className="w-4 h-4 shrink-0 mt-0.5" />
                          )}
                          <span>{openingFeedback.text}</span>
                        </div>
                      )}

                      {openingStepIdx < activeOpening.moves.length && activeOpening.moves[openingStepIdx].trap && (
                        <div className="p-2 rounded-md bg-[#FFFBEB] dark:bg-[#271F0E] border border-[#FDE68A] dark:border-[#78350F] text-[11px] text-[#92400E] dark:text-[#FCD34D]">
                          <strong>{tr('Ловушка:', 'Урхи:', 'Trap:')}</strong>{' '}
                          {pickLoc(activeOpening.moves[openingStepIdx].trap!)}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleStartOpening(activeOpening)}
                          className="flex-1 py-1.5 px-2.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#1A1D23] text-xs font-medium cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]"
                        >
                          {tr('Начать заново', 'Дахин эхлэх', 'Restart')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpeningShowHint((h) => !h)}
                          className={`flex-1 py-1.5 px-2.5 rounded-md border text-xs font-medium cursor-pointer ${
                            openingShowHint
                              ? 'bg-[#E5B82E]/25 border-[#D4A017] text-[#78350F] dark:text-[#FCD34D]'
                              : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#1A1D23] text-[#475569] dark:text-[#CBD5E1]'
                          }`}
                        >
                          {openingShowHint
                            ? tr('Скрыть стрелку', 'Сум нуух', 'Hide arrow')
                            : tr('Показать стрелку', 'Сум харуулах', 'Show arrow')}
                        </button>
                      </div>

                      {/* Sequence strip */}
                      <div className="flex flex-wrap gap-1 pt-1 font-mono text-[11px]">
                        {activeOpening.moves.map((step, i) => (
                          <span
                            key={`${step.san}-${i}`}
                            className={`px-1.5 py-0.5 rounded ${
                              i < openingStepIdx
                                ? 'bg-[#81B64C]/25 text-[#3F6212] dark:text-[#BEF264] font-semibold'
                                : i === openingStepIdx
                                ? 'bg-[#E5B82E]/35 text-[#78350F] dark:text-[#FCD34D] font-bold'
                                : 'text-[#64748B] dark:text-[#848077]'
                            }`}
                          >
                            {i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ''}
                            {step.san}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#1A1D23] flex-1">
                          {[
                            { id: 'all' as const, label: tr('Все', 'Бүгд', 'All') },
                            { id: 'w' as const, label: tr('Белые', 'Цагаан', 'White') },
                            { id: 'b' as const, label: tr('Чёрные', 'Хар', 'Black') },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setOpeningFilter(f.id)}
                              className={`py-1 rounded-md text-xs font-medium cursor-pointer ${
                                openingFilter === f.id
                                  ? 'bg-white dark:bg-[#14171D] text-[#0F172A] dark:text-[#F4F1EA] shadow-sm'
                                  : 'text-[#64748B] dark:text-[#9CA3AF]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                        <span className="text-xs font-mono text-[#64748B] dark:text-[#9CA3AF] tabular-nums shrink-0">
                          {completedOpenings.length}/{CHESS_OPENINGS.length}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const pool = filteredOpenings.length ? filteredOpenings : CHESS_OPENINGS;
                          const pick = pool[Math.floor(Math.random() * pool.length)];
                          handleStartOpening(pick);
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-[#81B64C] hover:bg-[#72A440] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>{tr('Случайный дебют', 'Санамсаргүй гараа', 'Random Opening')}</span>
                      </button>

                      <div className="space-y-2">
                        {filteredOpenings.map((op) => {
                          const done = completedOpenings.includes(op.id);
                          return (
                            <button
                              key={op.id}
                              type="button"
                              onClick={() => handleStartOpening(op)}
                              className="w-full text-left p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#81B64C] bg-[#F8FAFC] dark:bg-[#101318] transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                                  {pickLoc(op.name)}
                                </span>
                                <span className="text-[11px] font-mono text-[#64748B] dark:text-[#9CA3AF] shrink-0">
                                  {done ? '✓ ' : ''}
                                  {op.eco}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#9CA3AF] line-clamp-2">
                                {pickLoc(op.summary)}
                              </p>
                              <div className="mt-1.5 text-[11px] text-[#475569] dark:text-[#CBD5E1] font-mono">
                                {op.color === 'w' ? tr('Белые', 'Цагаан', 'White') : tr('Чёрные', 'Хар', 'Black')} ·{' '}
                                {op.moves.length} {tr('ход.', 'нүүд.', 'ply')}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB: TACTICAL PUZZLES */}
              {activeTab === 'puzzles' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-[#101318] border border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="text-[10px] text-[#64748B] dark:text-[#9CA3AF]">{tr('Рейтинг', 'Рейтинг', 'Rating')}</div>
                      <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">{puzzleStats.rating}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-[#101318] border border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="text-[10px] text-[#64748B] dark:text-[#9CA3AF]">{tr('Серия', 'Цуврал', 'Streak')}</div>
                      <div className="font-mono text-sm font-bold text-[#81B64C] tabular-nums">{puzzleStats.streak}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-[#101318] border border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="text-[10px] text-[#64748B] dark:text-[#9CA3AF]">{tr('Решено', 'Бодсон', 'Solved')}</div>
                      <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                        {puzzleStats.solvedIds.length}/{CHESS_PUZZLES.length}
                      </div>
                    </div>
                  </div>

                  {activePuzzle ? (
                    <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318] space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#9CA3AF]">
                            {pickLoc(activePuzzle.theme)} · Elo {activePuzzle.rating}
                          </div>
                          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                            {pickLoc(activePuzzle.title)}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActivePuzzle(null)}
                          className="text-xs font-medium text-[#64748B] dark:text-[#9CA3AF] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                        >
                          {tr('К списку', 'Жагсаалт', 'All')}
                        </button>
                      </div>

                      {puzzleFeedback && (
                        <div
                          className={`p-2.5 rounded-md text-xs border flex items-start gap-2 ${
                            puzzleFeedback.kind === 'wrong'
                              ? 'bg-[#FEF2F2] dark:bg-[#2B1517] border-[#FECACA] dark:border-[#7F1D1D] text-[#991B1B] dark:text-[#FCA5A5]'
                              : puzzleFeedback.kind === 'done'
                              ? 'bg-[#ECFDF5] dark:bg-[#0F2A1F] border-[#A7F3D0] dark:border-[#065F46] text-[#065F46] dark:text-[#6EE7B7]'
                              : 'bg-white dark:bg-[#1A1D23] border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#E2E8F0]'
                          }`}
                        >
                          {puzzleFeedback.kind === 'wrong' ? (
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <Check className="w-4 h-4 shrink-0 mt-0.5" />
                          )}
                          <span>{puzzleFeedback.text}</span>
                        </div>
                      )}

                      {puzzleShowHint && puzzleFeedback?.kind !== 'done' && (
                        <div className="p-2 rounded-md bg-[#FFFBEB] dark:bg-[#271F0E] border border-[#FDE68A] dark:border-[#78350F] text-[11px] text-[#92400E] dark:text-[#FCD34D]">
                          {pickLoc(activePuzzle.hint)}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPuzzleShowHint((h) => !h)}
                          className="py-1.5 px-2.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#1A1D23] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer"
                        >
                          {puzzleShowHint ? tr('Скрыть подсказку', 'Санамж нуух', 'Hide hint') : tr('Подсказка', 'Санамж', 'Hint')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const idx = CHESS_PUZZLES.findIndex((p) => p.id === activePuzzle.id);
                            handleStartPuzzle(CHESS_PUZZLES[(idx + 1) % CHESS_PUZZLES.length]);
                          }}
                          className="py-1.5 px-2.5 rounded-md bg-[#81B64C] hover:bg-[#72A440] text-white text-xs font-bold cursor-pointer"
                        >
                          {tr('Следующая', 'Дараах', 'Next Puzzle')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const unsolved = CHESS_PUZZLES.filter((p) => !puzzleStats.solvedIds.includes(p.id));
                          const pool = unsolved.length ? unsolved : CHESS_PUZZLES;
                          handleStartPuzzle(pool[0]);
                        }}
                        className="w-full py-2 px-3 rounded-lg bg-[#81B64C] hover:bg-[#72A440] text-white text-xs font-bold cursor-pointer"
                      >
                        {tr('Начать решение задач', 'Бодлого бодож эхлэх', 'Start Tactical Training')}
                      </button>
                      <div className="space-y-1.5">
                        {CHESS_PUZZLES.map((pz) => {
                          const solved = puzzleStats.solvedIds.includes(pz.id);
                          return (
                            <button
                              key={pz.id}
                              type="button"
                              onClick={() => handleStartPuzzle(pz)}
                              className="w-full text-left p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#81B64C] bg-[#F8FAFC] dark:bg-[#101318] transition-colors cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                                  {solved ? '✓ ' : ''}
                                  {pickLoc(pz.title)}
                                </span>
                                <span className="font-mono text-[11px] text-[#64748B] dark:text-[#9CA3AF] tabular-nums">
                                  {pz.rating}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-[#9CA3AF]">
                                {pickLoc(pz.theme)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 3: STOCKFISH-STYLE ANALYSIS ENGINE */}
              {activeTab === 'analysis' && (
                <div className="space-y-4">
                  <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318]">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Движок оценки (PeSTO α-β)', 'Үнэлгээний хөдөлгүүр (PeSTO α-β)', 'Evaluation Engine (PeSTO α-β)')}
                      </span>
                      <span className="font-mono text-sm font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                        {evalText}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#9CA3AF] tabular-nums">
                      <span>
                        {isAnalyzing
                          ? tr('расчёт…', 'тооцоолж байна…', 'searching…')
                          : `${tr('глубина', 'гүн', 'depth')} ${analysis?.depth ?? 0}`}
                      </span>
                      <span>
                        {(analysis?.nodes ?? 0).toLocaleString()} {tr('узл.', 'зангилаа', 'nodes')} ·{' '}
                        {Math.round((analysis?.nps ?? 0) / 1000)}k nps
                      </span>
                    </div>

                    {/* MultiPV Top 3 Lines */}
                    <div className="mt-3 space-y-1.5">
                      {(analysis?.topLines ?? []).length === 0 ? (
                        <div className="text-xs text-[#64748B] dark:text-[#848077]">
                          {tr('Позиция завершена.', 'Өрөг дууссан байна.', 'Game position is finished.')}
                        </div>
                      ) : (
                        (analysis?.topLines ?? []).map((line, idx) => (
                          <button
                            key={line.uci}
                            type="button"
                            onClick={() => {
                              const from = line.uci.slice(0, 2) as Square;
                              const to = line.uci.slice(2, 4) as Square;
                              const promo = line.uci.length > 4 ? (line.uci[4] as PieceSymbol) : undefined;
                              commitMove(from, to, promo);
                            }}
                            className="w-full text-left flex items-start gap-2 p-2 rounded-md bg-white dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#81B64C] transition-colors cursor-pointer"
                          >
                            <span
                              className={`px-1.5 py-0.5 rounded font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                                line.scoreCp >= 0
                                  ? 'bg-[#F1F5F9] text-[#0F172A]'
                                  : 'bg-[#1E222A] text-[#F4F1EA]'
                              }`}
                            >
                              {formatEval(line.scoreCp, line.mateIn)}
                            </span>
                            <span className="text-xs font-mono text-[#0F172A] dark:text-[#E2E8F0] leading-snug break-words">
                              <strong className={idx === 0 ? 'text-[#5A8A2A] dark:text-[#A3E635]' : ''}>
                                {line.san}
                              </strong>{' '}
                              <span className="text-[#64748B] dark:text-[#9CA3AF]">
                                {line.pvSan.slice(1, 6).join(' ')}
                              </span>
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Depth & Display Toggles */}
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#475569] dark:text-[#CBD5E1]">
                        {tr('Глубина поиска', 'Хайлтын гүн', 'Search depth')}: <strong className="font-mono tabular-nums">{analysisDepth}</strong>
                      </span>
                      <input
                        type="range"
                        min={2}
                        max={5}
                        step={1}
                        value={analysisDepth}
                        onChange={(e) => setAnalysisDepth(parseInt(e.target.value, 10))}
                        className="w-32 accent-[#81B64C]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setShowEvalBar((v) => !v)}
                        className={`py-1.5 px-2.5 rounded-md border text-xs font-medium cursor-pointer ${
                          showEvalBar
                            ? 'bg-[#81B64C]/20 border-[#81B64C] text-[#3F6212] dark:text-[#BEF264]'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {tr('Шкала оценки', 'Үнэлгээний шугам', 'Eval bar')}: {showEvalBar ? tr('вкл', 'асаах', 'on') : tr('выкл', 'унтраах', 'off')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowBestArrow((v) => !v)}
                        className={`py-1.5 px-2.5 rounded-md border text-xs font-medium cursor-pointer ${
                          showBestArrow
                            ? 'bg-[#81B64C]/20 border-[#81B64C] text-[#3F6212] dark:text-[#BEF264]'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {tr('Стрелка хода', 'Шилдэг сум', 'Best arrow')}: {showBestArrow ? tr('вкл', 'асаах', 'on') : tr('выкл', 'унтраах', 'off')}
                      </button>
                    </div>
                  </div>

                  {/* Board Themes */}
                  <div>
                    <div className="text-[11px] font-medium text-[#64748B] dark:text-[#9CA3AF] mb-1.5">
                      {tr('Оформление доски', 'Хөлгийн өнгө', 'Board theme')}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(Object.values(BOARD_THEMES) as BoardTheme[]).map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => setBoardThemeId(th.id)}
                          className={`flex flex-col items-center gap-1 p-1.5 rounded-md border cursor-pointer ${
                            boardThemeId === th.id
                              ? 'border-[#81B64C] bg-[#81B64C]/10'
                              : 'border-[#E2E8F0] dark:border-[#262A33]'
                          }`}
                        >
                          <div className="w-7 h-7 rounded-sm overflow-hidden grid grid-cols-2 grid-rows-2 border border-black/15">
                            <span style={{ backgroundColor: th.light }} />
                            <span style={{ backgroundColor: th.dark }} />
                            <span style={{ backgroundColor: th.dark }} />
                            <span style={{ backgroundColor: th.light }} />
                          </div>
                          <span className="text-[10px] text-[#475569] dark:text-[#CBD5E1]">
                            {lang === 'mn' ? th.labelMn : lang === 'en' ? th.labelEn : th.labelRu}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* FEN / PGN Import & Export */}
                  <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy('fen')}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] cursor-pointer"
                      >
                        {copiedFlag === 'fen' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>FEN</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy('pgn')}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] cursor-pointer"
                      >
                        {copiedFlag === 'pgn' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>PGN</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob([currentPgn || '[Event "Bilimora Chess"]\n*'], { type: 'text/plain;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = 'bilimora-game.pgn';
                          document.body.appendChild(a);
                          a.click();
                          a.remove();
                          URL.revokeObjectURL(url);
                        }}
                        className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-md border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F1F5F9] dark:hover:bg-[#1E222A] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.pgn</span>
                      </button>
                    </div>
                    <textarea
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      rows={2}
                      placeholder={tr('Вставьте FEN или PGN для разбора…', 'Шинжлэх FEN эсвэл PGN буулгана уу…', 'Paste FEN or PGN to load…')}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#101318] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#81B64C]"
                    />
                    {importError && <p className="text-[11px] text-[#DC2626]">{importError}</p>}
                    <button
                      type="button"
                      onClick={handleLoadImport}
                      disabled={!importText.trim()}
                      className="w-full py-1.5 rounded-md bg-[#0F172A] dark:bg-[#F4F1EA] disabled:opacity-40 text-white dark:text-[#0B0C0E] text-xs font-semibold cursor-pointer"
                    >
                      {tr('Загрузить позицию', 'Байрлал ачаалах', 'Load Position')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Floating Dragged Piece */}
      {dragState?.active && (
        <div
          className="fixed z-50 pointer-events-none"
          style={{
            left: dragState.x - 36,
            top: dragState.y - 36,
            width: 72,
            height: 72,
          }}
        >
          <ChessPieceSvg piece={dragState.piece} />
        </div>
      )}
    </section>
  );
};
