import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import {
  CHESS_OPENINGS,
  detectOpeningByMoves,
  getBookCandidateSan,
} from '../src/data/chessOpenings.ts';
import {
  BOARD_START_FEN,
  analyzePosition,
  classifyMove,
  computeAccuracyPercent,
  evalToWhiteBarPercent,
  formatEval,
  pickEngineMove,
} from '../src/utils/chessEngine.ts';

test('all 12 chess openings contain strictly FIDE-legal SAN moves', () => {
  assert.ok(CHESS_OPENINGS.length >= 12);
  for (const opening of CHESS_OPENINGS) {
    const chess = new Chess();
    for (let i = 0; i < opening.moves.length; i++) {
      const san = opening.moves[i].san;
      const moved = chess.move(san);
      assert.ok(moved, `Illegal move ${san} at index ${i} in opening ${opening.id}`);
    }
  }
});

test('detectOpeningByMoves identifies Italian Game and Sicilian Defense', () => {
  const italian = detectOpeningByMoves(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
  assert.ok(italian);
  assert.equal(italian.opening.id, 'italian-game');
  assert.equal(italian.opening.eco, 'C50');

  const sicilian = detectOpeningByMoves(['e4', 'c5']);
  assert.ok(sicilian);
  assert.equal(sicilian.opening.id, 'sicilian-defense');

  const candidates = getBookCandidateSan(['e4']);
  assert.ok(candidates.includes('e5'));
  assert.ok(candidates.includes('c5'));
  assert.ok(candidates.includes('e6'));
});

test('engine detects mate-in-1 (Qxf7#) and back-rank mate cleanly', () => {
  const scholarsFen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
  const res = analyzePosition(scholarsFen, { maxDepth: 2, multiPv: 2, timeBudgetMs: 300 });
  assert.equal(res.bestMoveSan, 'Qxf7#');
  assert.equal(res.mateIn, 1);

  const backRankFen = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
  const res2 = analyzePosition(backRankFen, { maxDepth: 2, multiPv: 1, timeBudgetMs: 300 });
  assert.equal(res2.bestMoveSan, 'Ra8#');
  assert.equal(res2.mateIn, 1);
});

test('engine produces valid MultiPV lines from start position and calibrated bot move', () => {
  const res = analyzePosition(BOARD_START_FEN, { maxDepth: 2, multiPv: 3, timeBudgetMs: 300 });
  assert.ok(res.topLines.length >= 2);
  assert.ok(res.nodes > 0);
  assert.ok(Math.abs(res.scoreCp) < 150);

  const uniqueMoves = new Set(res.topLines.map((l) => l.uci));
  assert.equal(uniqueMoves.size, res.topLines.length);

  const chess = new Chess();
  const botPick = pickEngineMove(BOARD_START_FEN, [], 1600);
  assert.ok(botPick);
  const mv = chess.move(botPick.san);
  assert.ok(mv);
});

test('classifyMove and computeAccuracyPercent match expected Chess.com semantics', () => {
  const book = classifyMove({
    prevScoreWhiteCp: 20,
    nextScoreWhiteCp: 15,
    prevMateWhite: null,
    nextMateWhite: null,
    isWhiteMove: true,
    isBookMove: true,
    playedBest: false,
    isSacrifice: false,
  });
  assert.equal(book.classification, 'book');

  const best = classifyMove({
    prevScoreWhiteCp: 40,
    nextScoreWhiteCp: 40,
    prevMateWhite: null,
    nextMateWhite: null,
    isWhiteMove: true,
    isBookMove: false,
    playedBest: true,
    isSacrifice: false,
  });
  assert.equal(best.classification, 'best');

  const blunder = classifyMove({
    prevScoreWhiteCp: 250,
    nextScoreWhiteCp: -320,
    prevMateWhite: null,
    nextMateWhite: null,
    isWhiteMove: true,
    isBookMove: false,
    playedBest: false,
    isSacrifice: false,
  });
  assert.equal(blunder.classification, 'blunder');
  assert.ok(blunder.cpLoss >= 500);

  const brilliant = classifyMove({
    prevScoreWhiteCp: 120,
    nextScoreWhiteCp: 320,
    prevMateWhite: null,
    nextMateWhite: null,
    isWhiteMove: true,
    isBookMove: false,
    playedBest: true,
    isSacrifice: true,
  });
  assert.equal(brilliant.classification, 'brilliant');

  const accHigh = computeAccuracyPercent([0, 5, 10, 0]);
  const accLow = computeAccuracyPercent([200, 350, 180, 400]);
  assert.ok(accHigh > 90 && accHigh <= 100);
  assert.ok(accLow >= 5 && accLow < accHigh);
});

test('formatEval and evalToWhiteBarPercent handle centipawns and mates', () => {
  assert.equal(formatEval(0, null), '0.0');
  assert.equal(formatEval(145, null), '+1.5');
  assert.equal(formatEval(-82, null), '-0.8');
  assert.equal(formatEval(30000, 3), 'M3');
  assert.equal(formatEval(-30000, -2), '-M2');

  assert.equal(evalToWhiteBarPercent(0, null), 50);
  assert.equal(evalToWhiteBarPercent(30000, 1), 100);
  assert.equal(evalToWhiteBarPercent(-30000, -1), 0);
});

test('all 12 tactical puzzles have valid FENs, legal solution moves, and accurate checkmate flags', async () => {
  const { CHESS_PUZZLES } = await import('../src/data/chessPuzzles.ts');
  assert.ok(CHESS_PUZZLES.length >= 12);
  for (const puzzle of CHESS_PUZZLES) {
    const chess = new Chess(puzzle.fen);
    assert.equal(chess.isGameOver(), false, `Puzzle ${puzzle.id} starts in game-over state`);
    assert.ok(puzzle.solutionSan.length >= 1, `Puzzle ${puzzle.id} missing solution moves`);

    for (let i = 0; i < puzzle.solutionSan.length; i++) {
      const san = puzzle.solutionSan[i];
      const moved = chess.move(san);
      assert.ok(moved, `Illegal move ${san} at index ${i} in puzzle ${puzzle.id}`);
      assert.equal(moved.san, san, `Non-canonical SAN in puzzle ${puzzle.id}: got ${moved.san}, expected ${san}`);
    }

    if (puzzle.expectCheckmate) {
      assert.equal(chess.isCheckmate(), true, `Puzzle ${puzzle.id} expected checkmate after ${puzzle.solutionSan.join(' ')}`);
    }
  }
});
