import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  X,
  RotateCcw,
  Play,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';
import {
  type AdaptiveDrillState,
  type AdaptiveDrillTrack,
  type VerbalLogicItem,
  TRACK_LIMITS,
  computeNextDifficulty,
  createDefaultAdaptiveState,
  loadAdaptiveDrillState,
  pickVerbalLogicRound,
  recommendWeakestDrill,
  saveAdaptiveDrillState,
} from '../../data/adaptiveDrillsData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  ADAPTIVE_TRACK_META_I18N,
  getLocalizedVerbalLogicItem,
} from '../../i18n/cognitiveTranslations.ts';

interface AdaptiveDrillsTabProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onDrillComplete?: (payload: {
    track: AdaptiveDrillTrack;
    accuracyPct: number;
    levelAfter: number;
    topic: string;
  }) => void;
}

type DrillView = 'overview' | AdaptiveDrillTrack;

interface CompletionSummary {
  track: AdaptiveDrillTrack;
  accuracyPct: number;
  levelBefore: number;
  levelAfter: number;
  direction: 'up' | 'down' | 'hold';
  detail: string;
  mistakesNote?: string;
}

const N_BACK_ALPHABET_CYRILLIC = ['А', 'К', 'М', 'О', 'Р', 'Т', 'С', 'В'];
const N_BACK_ALPHABET_LATIN = ['A', 'K', 'M', 'O', 'R', 'T', 'S', 'B'];

function generateDigitSequence(length: number): string {
  const digits: number[] = [];
  while (digits.length < length) {
    const next = Math.floor(Math.random() * 10);
    if (digits.length > 0 && digits[digits.length - 1] === next) continue;
    digits.push(next);
  }
  return digits.join('');
}

function generateGridSequence(length: number, gridSize: number): number[] {
  const total = gridSize * gridSize;
  const seq: number[] = [];
  while (seq.length < length) {
    const next = Math.floor(Math.random() * total);
    if (seq.length > 0 && seq[seq.length - 1] === next) continue;
    seq.push(next);
  }
  return seq;
}

function generateNBackStream(
  n: number,
  alphabet: string[],
  total = 18
): { letters: string[]; matchIndices: Set<number> } {
  const letters: string[] = [];
  const matchIndices = new Set<number>();
  for (let i = 0; i < total; i += 1) {
    if (i >= n && Math.random() < 0.34) {
      letters.push(letters[i - n]);
      matchIndices.add(i);
    } else {
      let pick = alphabet[Math.floor(Math.random() * alphabet.length)];
      if (i >= n && pick === letters[i - n]) {
        pick = alphabet[(alphabet.indexOf(pick) + 1) % alphabet.length];
      }
      letters.push(pick);
    }
  }
  // Ensure at least 3 matches exist so accuracy is meaningful
  let guard = 0;
  while (matchIndices.size < 3 && guard < 20) {
    guard += 1;
    const idx = n + Math.floor(Math.random() * (total - n));
    letters[idx] = letters[idx - n];
    matchIndices.add(idx);
  }
  return { letters, matchIndices };
}

export const AdaptiveDrillsTab: React.FC<AdaptiveDrillsTabProps> = ({
  onOpenAiTeacher,
  onDrillComplete,
}) => {
  const { lang, tr } = useLanguage();
  const [state, setState] = useState<AdaptiveDrillState>(() => loadAdaptiveDrillState());
  const [view, setView] = useState<DrillView>('overview');
  const [summary, setSummary] = useState<CompletionSummary | null>(null);
  const trackMeta = useCallback(
    (track: AdaptiveDrillTrack) => ADAPTIVE_TRACK_META_I18N[track][lang],
    [lang]
  );

  // ---- Verbal Logic state ----
  const [vlItems, setVlItems] = useState<VerbalLogicItem[]>([]);
  const [vlIndex, setVlIndex] = useState(0);
  const [vlSelected, setVlSelected] = useState<number | null>(null);
  const [vlCorrect, setVlCorrect] = useState(0);
  const [vlMistakes, setVlMistakes] = useState<string[]>([]);

  // ---- Backward Digit Span state ----
  const [dsTrial, setDsTrial] = useState(0);
  const [dsTotalTrials] = useState(3);
  const [dsSeq, setDsSeq] = useState('');
  const [dsDisplayIdx, setDsDisplayIdx] = useState(-1);
  const [dsPhase, setDsPhase] = useState<'idle' | 'showing' | 'input' | 'feedback'>('idle');
  const [dsInput, setDsInput] = useState('');
  const [dsCorrectCount, setDsCorrectCount] = useState(0);
  const [dsLastOk, setDsLastOk] = useState<boolean | null>(null);

  // ---- Spatial Grid Span state ----
  const [gsTrial, setGsTrial] = useState(0);
  const [gsTotalTrials] = useState(3);
  const [gsSeq, setGsSeq] = useState<number[]>([]);
  const [gsGridSize, setGsGridSize] = useState(3);
  const [gsActiveCell, setGsActiveCell] = useState<number | null>(null);
  const [gsPhase, setGsPhase] = useState<'idle' | 'showing' | 'input' | 'feedback'>('idle');
  const [gsUserSeq, setGsUserSeq] = useState<number[]>([]);
  const [gsCorrectCount, setGsCorrectCount] = useState(0);
  const [gsLastOk, setGsLastOk] = useState<boolean | null>(null);

  // ---- N-Back state ----
  const [nbN, setNbN] = useState(2);
  const [nbLetters, setNbLetters] = useState<string[]>([]);
  const [nbMatches, setNbMatches] = useState<Set<number>>(new Set());
  const [nbIdx, setNbIdx] = useState(-1);
  const [nbRunning, setNbRunning] = useState(false);
  const [nbPressedThisTurn, setNbPressedThisTurn] = useState(false);
  const [nbStats, setNbStats] = useState({ hits: 0, misses: 0, falseAlarms: 0 });
  const nbStatsRef = useRef({ hits: 0, misses: 0, falseAlarms: 0 });
  const nbPressedRef = useRef(false);
  const nbTimersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    nbTimersRef.current.forEach((t) => window.clearTimeout(t));
    nbTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const recordResult = useCallback(
    (track: AdaptiveDrillTrack, accuracyPct: number, detail: string, mistakesNote?: string) => {
      const clampedAcc = Math.max(0, Math.min(100, Math.round(accuracyPct)));
      let computed: CompletionSummary | null = null;
      setState((prev) => {
        const lim = TRACK_LIMITS[track];
        const currentTrack = prev.tracks[track];
        const next = computeNextDifficulty(
          currentTrack.level,
          clampedAcc,
          lim.min,
          lim.max,
          currentTrack.streakHit,
          currentTrack.streakMiss
        );
        const updated: AdaptiveDrillState = {
          version: 1,
          tracks: {
            ...prev.tracks,
            [track]: {
              level: next.nextLevel,
              streakHit: next.nextStreakHit,
              streakMiss: next.nextStreakMiss,
              sessionsCount: currentTrack.sessionsCount + 1,
              lastAccuracyPct: clampedAcc,
              bestLevel: Math.max(currentTrack.bestLevel, next.nextLevel),
            },
          },
          history: [
            {
              id: `${track}-${Date.now()}`,
              track,
              timestamp: new Date().toISOString(),
              levelBefore: currentTrack.level,
              levelAfter: next.nextLevel,
              accuracyPct: clampedAcc,
              detail,
            },
            ...prev.history,
          ].slice(0, 15),
        };
        saveAdaptiveDrillState(updated);
        computed = {
          track,
          accuracyPct: clampedAcc,
          levelBefore: currentTrack.level,
          levelAfter: next.nextLevel,
          direction: next.direction,
          detail,
          mistakesNote,
        };
        return updated;
      });
      // Read safely after state updater runs synchronously on our local computation
      const lim = TRACK_LIMITS[track];
      const cur = state.tracks[track];
      const next = computeNextDifficulty(
        cur.level,
        clampedAcc,
        lim.min,
        lim.max,
        cur.streakHit,
        cur.streakMiss
      );
      setSummary(
        computed ?? {
          track,
          accuracyPct: clampedAcc,
          levelBefore: cur.level,
          levelAfter: next.nextLevel,
          direction: next.direction,
          detail,
          mistakesNote,
        }
      );
      onDrillComplete?.({
        track,
        accuracyPct: clampedAcc,
        levelAfter: next.nextLevel,
        topic: trackMeta(track).shortLabel,
      });
    },
    [onDrillComplete, state.tracks, trackMeta]
  );

  // ---- Start helpers ----
  const startVerbalLogic = useCallback(() => {
    clearTimers();
    setSummary(null);
    const items = pickVerbalLogicRound(state.tracks.verbal_logic.level, 4);
    setVlItems(items);
    setVlIndex(0);
    setVlSelected(null);
    setVlCorrect(0);
    setVlMistakes([]);
    setView('verbal_logic');
  }, [clearTimers, state.tracks.verbal_logic.level]);

  const launchDigitTrial = useCallback(
    (length: number) => {
      clearTimers();
      const seq = generateDigitSequence(length);
      setDsSeq(seq);
      setDsInput('');
      setDsLastOk(null);
      setDsDisplayIdx(0);
      setDsPhase('showing');

      seq.split('').forEach((_, i) => {
        if (i === 0) return;
        const id = window.setTimeout(() => {
          setDsDisplayIdx(i);
        }, i * 850);
        nbTimersRef.current.push(id);
      });
      const endId = window.setTimeout(() => {
        setDsDisplayIdx(-1);
        setDsPhase('input');
      }, seq.length * 850 + 200);
      nbTimersRef.current.push(endId);
    },
    [clearTimers]
  );

  const startDigitSpan = useCallback(() => {
    clearTimers();
    setSummary(null);
    setDsTrial(0);
    setDsCorrectCount(0);
    setView('digit_span');
    launchDigitTrial(state.tracks.digit_span.level);
  }, [clearTimers, launchDigitTrial, state.tracks.digit_span.level]);

  const launchGridTrial = useCallback(
    (length: number) => {
      clearTimers();
      const gSize = length >= 6 ? 4 : 3;
      const seq = generateGridSequence(length, gSize);
      setGsGridSize(gSize);
      setGsSeq(seq);
      setGsUserSeq([]);
      setGsLastOk(null);
      setGsPhase('showing');
      setGsActiveCell(null);

      seq.forEach((cell, i) => {
        const onId = window.setTimeout(() => setGsActiveCell(cell), i * 750 + 250);
        const offId = window.setTimeout(() => setGsActiveCell(null), i * 750 + 650);
        nbTimersRef.current.push(onId, offId);
      });
      const readyId = window.setTimeout(() => {
        setGsActiveCell(null);
        setGsPhase('input');
      }, seq.length * 750 + 350);
      nbTimersRef.current.push(readyId);
    },
    [clearTimers]
  );

  const startGridSpan = useCallback(() => {
    clearTimers();
    setSummary(null);
    setGsTrial(0);
    setGsCorrectCount(0);
    setView('grid_span');
    launchGridTrial(state.tracks.grid_span.level);
  }, [clearTimers, launchGridTrial, state.tracks.grid_span.level]);

  const startNBack = useCallback(() => {
    clearTimers();
    setSummary(null);
    const nVal = state.tracks.n_back.level;
    const alphabet = lang === 'en' ? N_BACK_ALPHABET_LATIN : N_BACK_ALPHABET_CYRILLIC;
    const { letters, matchIndices } = generateNBackStream(nVal, alphabet, 18);
    setNbN(nVal);
    setNbLetters(letters);
    setNbMatches(matchIndices);
    setNbIdx(-1);
    setNbRunning(true);
    setNbPressedThisTurn(false);
    nbPressedRef.current = false;
    nbStatsRef.current = { hits: 0, misses: 0, falseAlarms: 0 };
    setNbStats({ hits: 0, misses: 0, falseAlarms: 0 });
    setView('n_back');

    const stepMs = 1550;
    letters.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        // Score previous turn before advancing
        if (idx > 0) {
          const prevIdx = idx - 1;
          if (matchIndices.has(prevIdx) && !nbPressedRef.current) {
            nbStatsRef.current = {
              ...nbStatsRef.current,
              misses: nbStatsRef.current.misses + 1,
            };
            setNbStats({ ...nbStatsRef.current });
          }
        }
        nbPressedRef.current = false;
        setNbPressedThisTurn(false);
        setNbIdx(idx);
      }, idx * stepMs + 200);
      nbTimersRef.current.push(id);
    });

    const endId = window.setTimeout(() => {
      const lastIdx = letters.length - 1;
      if (matchIndices.has(lastIdx) && !nbPressedRef.current) {
        nbStatsRef.current = {
          ...nbStatsRef.current,
          misses: nbStatsRef.current.misses + 1,
        };
      }
      const final = nbStatsRef.current;
      setNbStats({ ...final });
      setNbRunning(false);
      setNbIdx(-1);

      const totalTargets = Math.max(1, matchIndices.size);
      const hitRate = final.hits / totalTargets;
      const faPenalty = final.falseAlarms / Math.max(1, letters.length - totalTargets);
      const acc = Math.max(0, Math.min(100, Math.round((hitRate - faPenalty * 0.65) * 100)));
      recordResult(
        'n_back',
        acc,
        tr(
          `${nVal}-Back · попаданий ${final.hits}/${matchIndices.size}, ложных ${final.falseAlarms}`,
          `${nVal}-Back · таарсан ${final.hits}/${matchIndices.size}, хуурамч ${final.falseAlarms}`,
          `${nVal}-Back · hits ${final.hits}/${matchIndices.size}, false ${final.falseAlarms}`
        )
      );
    }, letters.length * stepMs + 300);
    nbTimersRef.current.push(endId);
  }, [clearTimers, lang, recordResult, state.tracks.n_back.level, tr]);

  const triggerNBackMatch = useCallback(() => {
    if (!nbRunning || nbIdx < 0 || nbPressedRef.current) return;
    nbPressedRef.current = true;
    setNbPressedThisTurn(true);
    if (nbMatches.has(nbIdx)) {
      nbStatsRef.current = { ...nbStatsRef.current, hits: nbStatsRef.current.hits + 1 };
    } else {
      nbStatsRef.current = {
        ...nbStatsRef.current,
        falseAlarms: nbStatsRef.current.falseAlarms + 1,
      };
    }
    setNbStats({ ...nbStatsRef.current });
  }, [nbIdx, nbMatches, nbRunning]);

  // ---- Keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (view === 'n_back' && nbRunning && e.code === 'Space') {
        e.preventDefault();
        triggerNBackMatch();
        return;
      }
      if (view === 'verbal_logic' && !summary && vlItems[vlIndex]) {
        if (vlSelected === null && ['1', '2', '3', '4'].includes(e.key)) {
          const optIdx = Number(e.key) - 1;
          setVlSelected(optIdx);
          if (optIdx === vlItems[vlIndex].correctIndex) {
            setVlCorrect((c) => c + 1);
          } else {
            const locItem = getLocalizedVerbalLogicItem(vlItems[vlIndex], lang);
            setVlMistakes((m) => [...m, locItem.categoryLabel]);
          }
        } else if (vlSelected !== null && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          const isLast = vlIndex + 1 >= vlItems.length;
          if (isLast) {
            const pct = Math.round((vlCorrect / Math.max(1, vlItems.length)) * 100);
            recordResult(
              'verbal_logic',
              pct,
              tr(
                `${vlCorrect}/${vlItems.length} верно (ур. ${state.tracks.verbal_logic.level})`,
                `${vlCorrect}/${vlItems.length} зөв (түв. ${state.tracks.verbal_logic.level})`,
                `${vlCorrect}/${vlItems.length} correct (lvl ${state.tracks.verbal_logic.level})`
              ),
              vlMistakes.length > 0 ? vlMistakes.join(', ') : undefined
            );
          } else {
            setVlIndex((i) => i + 1);
            setVlSelected(null);
          }
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    lang,
    nbRunning,
    recordResult,
    state.tracks.verbal_logic.level,
    summary,
    tr,
    triggerNBackMatch,
    view,
    vlCorrect,
    vlIndex,
    vlItems,
    vlMistakes,
    vlSelected,
  ]);

  const launchTrack = (track: AdaptiveDrillTrack) => {
    if (track === 'verbal_logic') startVerbalLogic();
    else if (track === 'digit_span') startDigitSpan();
    else if (track === 'grid_span') startGridSpan();
    else startNBack();
  };

  const resetProgress = () => {
    clearTimers();
    const fresh = createDefaultAdaptiveState();
    saveAdaptiveDrillState(fresh);
    setState(fresh);
    setSummary(null);
    setView('overview');
  };

  const recommendedTrack = recommendWeakestDrill(state);

  const handleVerbalSelect = (idx: number) => {
    if (vlSelected !== null || !vlItems[vlIndex]) return;
    setVlSelected(idx);
    if (idx === vlItems[vlIndex].correctIndex) {
      setVlCorrect((c) => c + 1);
    } else {
      const locItem = getLocalizedVerbalLogicItem(vlItems[vlIndex], lang);
      setVlMistakes((m) => [...m, locItem.categoryLabel]);
    }
  };

  const handleVerbalNext = () => {
    const isLast = vlIndex + 1 >= vlItems.length;
    if (isLast) {
      const pct = Math.round((vlCorrect / Math.max(1, vlItems.length)) * 100);
      recordResult(
        'verbal_logic',
        pct,
        tr(
          `${vlCorrect}/${vlItems.length} верно (ур. ${state.tracks.verbal_logic.level})`,
          `${vlCorrect}/${vlItems.length} зөв (түв. ${state.tracks.verbal_logic.level})`,
          `${vlCorrect}/${vlItems.length} correct (lvl ${state.tracks.verbal_logic.level})`
        ),
        vlMistakes.length > 0 ? vlMistakes.join(', ') : undefined
      );
    } else {
      setVlIndex((i) => i + 1);
      setVlSelected(null);
    }
  };

  const handleDigitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dsPhase !== 'input') return;
    const expected = dsSeq.split('').reverse().join('');
    const cleaned = dsInput.replace(/\D/g, '');
    const ok = cleaned === expected;
    const nextCorrect = ok ? dsCorrectCount + 1 : dsCorrectCount;
    setDsLastOk(ok);
    setDsCorrectCount(nextCorrect);
    setDsPhase('feedback');

    const id = window.setTimeout(() => {
      if (dsTrial + 1 >= dsTotalTrials) {
        const pct = Math.round((nextCorrect / dsTotalTrials) * 100);
        recordResult(
          'digit_span',
          pct,
          tr(
            `${nextCorrect}/${dsTotalTrials} верно (длина ${state.tracks.digit_span.level})`,
            `${nextCorrect}/${dsTotalTrials} зөв (урт ${state.tracks.digit_span.level})`,
            `${nextCorrect}/${dsTotalTrials} correct (len ${state.tracks.digit_span.level})`
          )
        );
      } else {
        setDsTrial((t) => t + 1);
        launchDigitTrial(state.tracks.digit_span.level);
      }
    }, 1050);
    nbTimersRef.current.push(id);
  };

  const handleGridCellClick = (cellIdx: number) => {
    if (gsPhase !== 'input') return;
    const nextSeq = [...gsUserSeq, cellIdx];
    setGsUserSeq(nextSeq);
    const stepPos = nextSeq.length - 1;
    if (nextSeq[stepPos] !== gsSeq[stepPos]) {
      setGsLastOk(false);
      setGsPhase('feedback');
      const id = window.setTimeout(() => {
        if (gsTrial + 1 >= gsTotalTrials) {
          const pct = Math.round((gsCorrectCount / gsTotalTrials) * 100);
          recordResult(
            'grid_span',
            pct,
            tr(
              `${gsCorrectCount}/${gsTotalTrials} верно (длина ${state.tracks.grid_span.level})`,
              `${gsCorrectCount}/${gsTotalTrials} зөв (урт ${state.tracks.grid_span.level})`,
              `${gsCorrectCount}/${gsTotalTrials} correct (len ${state.tracks.grid_span.level})`
            )
          );
        } else {
          setGsTrial((t) => t + 1);
          launchGridTrial(state.tracks.grid_span.level);
        }
      }, 1050);
      nbTimersRef.current.push(id);
      return;
    }

    if (nextSeq.length === gsSeq.length) {
      const nextCorrect = gsCorrectCount + 1;
      setGsCorrectCount(nextCorrect);
      setGsLastOk(true);
      setGsPhase('feedback');
      const id = window.setTimeout(() => {
        if (gsTrial + 1 >= gsTotalTrials) {
          const pct = Math.round((nextCorrect / gsTotalTrials) * 100);
          recordResult(
            'grid_span',
            pct,
            tr(
              `${nextCorrect}/${gsTotalTrials} верно (длина ${state.tracks.grid_span.level})`,
              `${nextCorrect}/${gsTotalTrials} зөв (урт ${state.tracks.grid_span.level})`,
              `${nextCorrect}/${gsTotalTrials} correct (len ${state.tracks.grid_span.level})`
            )
          );
        } else {
          setGsTrial((t) => t + 1);
          launchGridTrial(state.tracks.grid_span.level);
        }
      }, 950);
      nbTimersRef.current.push(id);
    }
  };

  // ---- Completion Summary Screen ----
  if (summary) {
    const meta = trackMeta(summary.track);
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                {meta.targetArea}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {meta.title}: {tr('сессия завершена', 'дасгал дууслаа', 'session complete')}
              </h3>
            </div>
            <div className="font-mono text-3xl font-bold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
              {summary.accuracyPct}%
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
              <div className="text-xs text-[#64748B] dark:text-[#848077]">
                {tr('Результат', 'Үр дүн', 'Result')}
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {summary.detail}
              </div>
            </div>
            <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
              <div className="text-xs text-[#64748B] dark:text-[#848077]">
                {tr('Адаптация сложности', 'Хүндрэлийн тохируулга', 'Difficulty adaptation')}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                {summary.direction === 'up' && <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                {summary.direction === 'down' && <TrendingDown className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                {summary.direction === 'hold' && <Minus className="w-4 h-4 text-[#64748B]" />}
                <span>
                  {meta.unitLabel}: {summary.levelBefore} → {summary.levelAfter}
                </span>
              </div>
            </div>
            <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
              <div className="text-xs text-[#64748B] dark:text-[#848077]">
                {tr('Следующий фокус', 'Дараагийн анхаарах сэдэв', 'Next focus')}
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {trackMeta(recommendedTrack).shortLabel}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => launchTrack(summary.track)}
              className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              <span>{tr('Пройти ещё раунд', 'Дахин нэг үе тоглох', 'Play another round')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSummary(null);
                setView('overview');
              }}
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-sm font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D24] cursor-pointer"
            >
              {tr('К списку тренажёров', 'Дасгалжуулагчийн жагсаалт руу', 'Back to trainers')}
            </button>
            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  summary.mistakesNote
                    ? tr(
                        `Я прошёл адаптивную тренировку «${meta.title}» (${summary.accuracyPct}%). Ошибки в категориях: ${summary.mistakesNote}. Разбери кратко, на чём именно я споткнулся, и дай 2 жёстких тренировочных примера без подсказок.`,
                        `Би «${meta.title}» дасан зохицох дасгалыг (${summary.accuracyPct}%) хийж дуусгалаа. Алдаа гарсан ангилал: ${summary.mistakesNote}. Юун дээр алдсаныг товч тайлбарлаж, сэжүүргүй 2 хүнд дасгал өгөөч.`,
                        `I completed the adaptive drill "${meta.title}" (${summary.accuracyPct}%). Mistakes in categories: ${summary.mistakesNote}. Briefly explain where I slipped and give 2 tough practice problems without hints.`
                      )
                    : tr(
                        `Я прошёл тренировку «${meta.title}» с точностью ${summary.accuracyPct}% (новый уровень: ${summary.levelAfter}). Подскажи, как безопасно усложнить тренировку дальше.`,
                        `Би «${meta.title}» дасгалыг ${summary.accuracyPct}% нарийвчлалтай дуусгалаа (шинэ түвшин: ${summary.levelAfter}). Цааш хүндрэлийг хэрхэн зөв нэмэхийг зөвлөөч.`,
                        `I completed the "${meta.title}" drill with ${summary.accuracyPct}% accuracy (new level: ${summary.levelAfter}). Advise how to safely step up the difficulty next.`
                      )
                )
              }
              className="px-4 py-2.5 rounded-lg border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 text-sm font-medium text-[#1D4ED8] dark:text-[#3B82F6] flex items-center gap-1.5 hover:bg-[#1D4ED8]/5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{tr('Разобрать с Архи', 'Архитай хамт шинжлэх', 'Review with Archi')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---- Overview Hub ----
  if (view === 'overview') {
    const recMeta = trackMeta(recommendedTrack);
    return (
      <div className="space-y-8 animate-fadeIn">
        {/* Adaptive recommendation banner */}
        <div className="p-6 rounded-xl border border-[#1D4ED8]/30 dark:border-[#3B82F6]/30 bg-[#1D4ED8]/[0.03] dark:bg-[#3B82F6]/[0.05] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-mono text-[#1D4ED8] dark:text-[#3B82F6]">
              {tr('Адаптивный режим · приоритет слабых зон', 'Дасан зохицох горим · сул бүсийн тэргүүлэл', 'Adaptive mode · weak-zone priority')}
            </p>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Рекомендуемый шаг', 'Санал болгож буй алхам', 'Recommended step')}: {recMeta.title}
            </h3>
            <p className="text-sm text-[#475569] dark:text-[#B8B3A8] max-w-2xl">
              {tr(
                'Система автоматически отслеживает точность в 4 тренажёрах вербальной логики и рабочей памяти (целевые зоны — пункты 14 и 16) и повышает или снижает сложность после каждого раунда.',
                'Систем хэл зүйн логик болон ажлын санах ойн 4 дасгалжуулагчийн нарийвчлалыг (зорилтот бүс — 14 ба 16-р зүйл) автоматаар хянаж, үе бүрийн дараа хүндрэлийг өсгөж эсвэл бууруулна.',
                'The system automatically tracks accuracy across 4 verbal-logic and working-memory trainers (target areas: items 14 & 16) and adapts difficulty after every round.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => launchTrack(recommendedTrack)}
            className="self-start lg:self-auto px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            <span>{tr('Запустить', 'Эхлүүлэх', 'Start')}</span>
          </button>
        </div>

        {/* 4 Drills grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['verbal_logic', 'digit_span', 'grid_span', 'n_back'] as AdaptiveDrillTrack[]).map(
            (track) => {
              const meta = trackMeta(track);
              const m = state.tracks[track];
              const lim = TRACK_LIMITS[track];
              const isRec = track === recommendedTrack;
              return (
                <div
                  key={track}
                  className={`p-5 rounded-xl border bg-white dark:bg-[#121418] flex flex-col justify-between gap-4 ${
                    isRec
                      ? 'border-[#1D4ED8]/60 dark:border-[#3B82F6]/60'
                      : 'border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                        {meta.targetArea}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums shrink-0">
                        {meta.unitLabel} {m.level}/{lim.max}
                      </span>
                    </div>
                    <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {meta.title}
                    </h4>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {meta.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
                      {tr('Сессий', 'Оролт', 'Sessions')}: {m.sessionsCount} · {tr('Точность', 'Нарийвчлал', 'Accuracy')}:{' '}
                      {m.lastAccuracyPct !== null ? `${m.lastAccuracyPct}%` : '—'}
                    </div>
                    <button
                      type="button"
                      onClick={() => launchTrack(track)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{tr('Начать', 'Эхлэх', 'Begin')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            }
          )}
        </div>

        {/* History table */}
        <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('История адаптивных сессий (локально)', 'Дасан зохицох дасгалын түүх (дотоод)', 'Adaptive session history (local)')}
            </h4>
            {state.history.length > 0 && (
              <button
                type="button"
                onClick={resetProgress}
                className="text-xs text-[#64748B] hover:text-red-600 dark:hover:text-red-400 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr('Сбросить прогресс', 'Ахицыг цэвэрлэх', 'Reset progress')}</span>
              </button>
            )}
          </div>

          {state.history.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#848077]">
              {tr(
                'Пока нет завершённых сессий. Выберите любой тренажёр выше — прогресс сохраняется в браузере и отправляется в когнитивный профиль.',
                'Одоогоор дууссан дасгал алга. Дээрээс аль ч дасгалжуулагчийг сонгоно уу — ахиц хөтөч болон когнитив профайлд хадгалагдана.',
                'No completed sessions yet. Choose any trainer above — progress saves in your browser and syncs to your cognitive profile.'
              )}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077]">
                    <th className="py-2 pr-4 font-medium">{tr('Тренажёр', 'Дасгалжуулагч', 'Trainer')}</th>
                    <th className="py-2 pr-4 font-medium">{tr('Результат', 'Үр дүн', 'Result')}</th>
                    <th className="py-2 pr-4 font-medium">{tr('Точность', 'Нарийвчлал', 'Accuracy')}</th>
                    <th className="py-2 font-medium">{tr('Уровень', 'Түвшин', 'Level')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#262A33]/70">
                  {state.history.slice(0, 8).map((rec) => (
                    <tr key={rec.id}>
                      <td className="py-2 pr-4 font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                        {trackMeta(rec.track).shortLabel}
                      </td>
                      <td className="py-2 pr-4 text-[#475569] dark:text-[#B8B3A8]">{rec.detail}</td>
                      <td className="py-2 pr-4 font-mono tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                        {rec.accuracyPct}%
                      </td>
                      <td className="py-2 font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                        {rec.levelBefore} → {rec.levelAfter}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---- Back button header for active drills ----
  const activeMeta = trackMeta(view);
  const headerBar = (
    <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
      <button
        type="button"
        onClick={() => {
          clearTimers();
          setNbRunning(false);
          setView('overview');
        }}
        className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{tr('Все тренажёры', 'Бүх дасгалжуулагчид', 'All trainers')}</span>
      </button>
      <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
        {activeMeta.shortLabel} · {activeMeta.unitLabel} {state.tracks[view].level}/{TRACK_LIMITS[view].max}
      </div>
    </div>
  );

  // ---- Verbal-Logic Drill View ----
  if (view === 'verbal_logic') {
    const q = vlItems[vlIndex];
    if (!q) return null;
    const locQ = getLocalizedVerbalLogicItem(q, lang);
    const isAnswered = vlSelected !== null;
    return (
      <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6 animate-fadeIn">
        {headerBar}
        <div className="flex items-center justify-between gap-3 text-xs font-mono text-[#64748B] dark:text-[#848077]">
          <span>
            {tr('Вопрос', 'Асуулт', 'Question')} {vlIndex + 1} / {vlItems.length} · {locQ.categoryLabel}
          </span>
          <span>{tr('Сложность', 'Хүндрэл', 'Difficulty')} {q.difficulty}/3</span>
        </div>

        <p className="font-serif text-xl sm:text-2xl font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
          {locQ.prompt}
        </p>

        <div className="space-y-2.5">
          {locQ.options.map((opt, idx) => {
            const isCorrect = idx === q.correctIndex;
            const isPicked = idx === vlSelected;
            let cls =
              'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0B0C0E]/60 text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8]/60';
            if (isAnswered) {
              if (isCorrect) {
                cls =
                  'border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200';
              } else if (isPicked) {
                cls = 'border-red-500 bg-red-500/10 text-red-900 dark:text-red-200';
              } else {
                cls =
                  'border-[#E2E8F0] dark:border-[#262A33] opacity-60 text-[#475569] dark:text-[#848077]';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleVerbalSelect(idx)}
                className={`w-full text-left p-4 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span className="font-mono text-xs font-bold mt-0.5 shrink-0">{idx + 1}.</span>
                <span className="flex-1">{opt}</span>
                {isAnswered && isCorrect && <Check className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />}
                {isAnswered && isPicked && !isCorrect && <X className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-3">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {vlSelected === q.correctIndex
                ? tr('Верно.', 'Зөв.', 'Correct.')
                : tr('Неверно.', 'Буруу.', 'Incorrect.')}{' '}
              <span className="font-normal text-[#475569] dark:text-[#B8B3A8]">{locQ.explanation}</span>
            </div>
            <button
              type="button"
              onClick={handleVerbalNext}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <span>
                {vlIndex + 1 >= vlItems.length
                  ? tr('Завершить раунд', 'Үеийг дуусгах', 'Finish round')
                  : tr('Следующий вопрос', 'Дараагийн асуулт', 'Next question')}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // ---- Backward Digit Span View ----
  if (view === 'digit_span') {
    return (
      <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6 animate-fadeIn">
        {headerBar}
        <div className="flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
          <span>
            {tr('Попытка', 'Оролдлого', 'Trial')} {dsTrial + 1} / {dsTotalTrials}
          </span>
          <span>
            {tr('Введите цифры в обратном порядке', 'Цифрүүдийг урвуу дарааллаар оруулна уу', 'Enter digits in reverse order')}
          </span>
        </div>

        <div className="min-h-[180px] flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] p-6">
          {dsPhase === 'showing' && (
            <div className="font-mono text-6xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
              {dsDisplayIdx >= 0 ? dsSeq[dsDisplayIdx] : '·'}
            </div>
          )}

          {dsPhase === 'input' && (
            <form onSubmit={handleDigitSubmit} className="w-full max-w-xs space-y-4 text-center">
              <label className="block text-xs text-[#64748B] dark:text-[#848077]">
                {tr(
                  `Запишите ${dsSeq.length} цифр в обратном порядке`,
                  `${dsSeq.length} цифрийг урвуу дарааллаар бичнэ үү`,
                  `Type the ${dsSeq.length} digits in reverse order`
                )}
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={dsInput}
                onChange={(e) => setDsInput(e.target.value.replace(/\D/g, '').slice(0, dsSeq.length + 2))}
                placeholder={tr('Например: 7315', 'Жишээ нь: 7315', 'Example: 7315')}
                className="w-full px-4 py-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center font-mono text-2xl tracking-[0.2em] text-[#0F172A] dark:text-[#F4F1EA] outline-none focus:border-[#1D4ED8]"
              />
              <button
                type="submit"
                disabled={dsInput.length === 0}
                className="w-full py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
              >
                {tr('Проверить', 'Шалгах', 'Check')}
              </button>
            </form>
          )}

          {dsPhase === 'feedback' && (
            <div className="text-center space-y-1.5">
              <div
                className={`text-lg font-semibold ${
                  dsLastOk
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {dsLastOk ? tr('Точно!', 'Яг зөв!', 'Exact match!') : tr('Есть ошибка', 'Алдаа гарлаа', 'Mismatch')}
              </div>
              <div className="font-mono text-xs text-[#64748B] dark:text-[#848077]">
                {tr('Было', 'Өгөгдсөн', 'Shown')}: {dsSeq} · {tr('Обратно', 'Урвуу', 'Reversed')}: {dsSeq.split('').reverse().join('')}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---- Spatial Grid Span View ----
  if (view === 'grid_span') {
    const cells = Array.from({ length: gsGridSize * gsGridSize }, (_, i) => i);
    return (
      <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6 animate-fadeIn">
        {headerBar}
        <div className="flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
          <span>
            {tr('Попытка', 'Оролдлого', 'Trial')} {gsTrial + 1} / {gsTotalTrials}
          </span>
          <span>
            {gsPhase === 'showing'
              ? tr('Запомните порядок…', 'Дарааллыг цээжилнэ үү…', 'Watch the sequence…')
              : gsPhase === 'input'
                ? tr(
                    `Нажмите ${gsSeq.length} ячеек (${gsUserSeq.length}/${gsSeq.length})`,
                    `${gsSeq.length} нүдийг дарна уу (${gsUserSeq.length}/${gsSeq.length})`,
                    `Tap ${gsSeq.length} cells (${gsUserSeq.length}/${gsSeq.length})`
                  )
                : gsLastOk
                  ? tr('Верно!', 'Зөв!', 'Correct!')
                  : tr('Неверный порядок', 'Буруу дараалал', 'Wrong order')}
          </span>
        </div>

        <div className="flex justify-center">
          <div
            className={`grid gap-2.5 w-full max-w-[300px] ${
              gsGridSize === 4 ? 'grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {cells.map((cell) => {
              const isFlashing = gsPhase === 'showing' && gsActiveCell === cell;
              const isPicked = gsPhase === 'input' && gsUserSeq.includes(cell);
              return (
                <button
                  key={cell}
                  type="button"
                  disabled={gsPhase !== 'input'}
                  onClick={() => handleGridCellClick(cell)}
                  className={`aspect-square rounded-lg border transition-colors cursor-pointer disabled:cursor-default ${
                    isFlashing
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] border-[#1D4ED8] dark:border-[#3B82F6]'
                      : isPicked
                        ? 'bg-[#1D4ED8]/20 dark:bg-[#3B82F6]/25 border-[#1D4ED8]/60'
                        : 'bg-[#F8FAFC] dark:bg-[#0B0C0E] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]/50'
                  }`}
                  aria-label={`${tr('Ячейка', 'Нүд', 'Cell')} ${cell + 1}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ---- N-Back Stream View ----
  return (
    <div className="p-6 sm:p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6 animate-fadeIn">
      {headerBar}
      <div className="flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
        <span>
          {tr('Символ', 'Тэмдэгт', 'Symbol')} {Math.max(0, nbIdx + 1)} / {nbLetters.length} · {tr('правило', 'дүрэм', 'rule')} {nbN}-Back
        </span>
        <span>
          {tr('Попаданий', 'Таарсан', 'Hits')}: {nbStats.hits} · {tr('Ложных', 'Хуурамч', 'False')}: {nbStats.falseAlarms}
        </span>
      </div>

      <div className="min-h-[190px] flex flex-col items-center justify-center gap-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] p-6">
        <div className="font-mono text-7xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          {nbIdx >= 0 ? nbLetters[nbIdx] : '·'}
        </div>
        <button
          type="button"
          disabled={!nbRunning || nbIdx < nbN || nbPressedThisTurn}
          onClick={triggerNBackMatch}
          className={`px-6 py-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-default ${
            nbPressedThisTurn
              ? 'bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#3B82F6] border border-[#1D4ED8]/40'
              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
          }`}
        >
          {tr(
            `Совпадение (${nbN} назад) · Пробел`,
            `Таарлаа (${nbN} өмнөх) · Зай авах`,
            `Match (${nbN} back) · Space`
          )}
        </button>
      </div>
    </div>
  );
};
