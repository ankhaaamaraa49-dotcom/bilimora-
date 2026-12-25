import { Chess, type Square } from 'chess.js';
import { getBookCandidateSan } from '../data/chessOpenings.ts';

export type EngineLevel = 800 | 1200 | 1600 | 2000;

export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface EngineLine {
  uci: string;
  san: string;
  scoreCp: number; // Always from White's perspective
  mateIn: number | null; // Positive = White mates in N, Negative = Black mates in N
  pvUci: string[];
  pvSan: string[];
}

export interface EngineAnalysisResult {
  bestMoveUci: string | null;
  bestMoveSan: string | null;
  scoreCp: number; // White's perspective
  mateIn: number | null; // White's perspective
  depth: number;
  nodes: number;
  nps: number;
  elapsedMs: number;
  pvSan: string[];
  topLines: EngineLine[];
}

export interface MoveBadgeMeta {
  code: string;
  labelRu: string;
  labelMn: string;
  labelEn: string;
  bgClass: string;
  textClass: string;
}

export const MOVE_BADGE_META: Record<MoveClassification, MoveBadgeMeta> = {
  brilliant: {
    code: '!!',
    labelRu: 'Блестяще',
    labelMn: 'Гайхалтай',
    labelEn: 'Brilliant',
    bgClass: 'bg-[#1BADA6]',
    textClass: 'text-white',
  },
  great: {
    code: '!',
    labelRu: 'Отлично',
    labelMn: 'Онцгой',
    labelEn: 'Great',
    bgClass: 'bg-[#5C8BB0]',
    textClass: 'text-white',
  },
  best: {
    code: '★',
    labelRu: 'Лучший',
    labelMn: 'Шилдэг',
    labelEn: 'Best',
    bgClass: 'bg-[#81B64C]',
    textClass: 'text-white',
  },
  excellent: {
    code: '✓',
    labelRu: 'Очень хорошо',
    labelMn: 'Маш сайн',
    labelEn: 'Excellent',
    bgClass: 'bg-[#96BC4B]',
    textClass: 'text-white',
  },
  good: {
    code: '○',
    labelRu: 'Хорошо',
    labelMn: 'Сайн',
    labelEn: 'Good',
    bgClass: 'bg-[#7A9C6B]',
    textClass: 'text-white',
  },
  book: {
    code: 'B',
    labelRu: 'Дебют',
    labelMn: 'Онол',
    labelEn: 'Book',
    bgClass: 'bg-[#A88865]',
    textClass: 'text-white',
  },
  inaccuracy: {
    code: '?!',
    labelRu: 'Неточность',
    labelMn: 'Алдаатай',
    labelEn: 'Inaccuracy',
    bgClass: 'bg-[#E5B82E]',
    textClass: 'text-[#1F2937]',
  },
  mistake: {
    code: '?',
    labelRu: 'Ошибка',
    labelMn: 'Алдаа',
    labelEn: 'Mistake',
    bgClass: 'bg-[#E58F2A]',
    textClass: 'text-white',
  },
  blunder: {
    code: '??',
    labelRu: 'Зевок',
    labelMn: 'Том алдаа',
    labelEn: 'Blunder',
    bgClass: 'bg-[#CA3431]',
    textClass: 'text-white',
  },
};

export const MATE_SCORE = 30000;
const INF = 32000;
const MAX_PLY = 64;

// Piece encoding: low 3 bits = type (1..6), bit 3 (8) = black
const EMPTY = 0;
const PAWN = 1;
const KNIGHT = 2;
const BISHOP = 3;
const ROOK = 4;
const QUEEN = 5;
const KING = 6;
const WHITE = 0;
const BLACK = 8;

// Castling rights bits
const WK_CASTLE = 1;
const WQ_CASTLE = 2;
const BK_CASTLE = 4;
const BQ_CASTLE = 8;

// PeSTO Tapered Evaluation tables (White perspective, index 0 = a8, 63 = h1)
const MG_VALUE = [0, 82, 337, 365, 477, 1025, 0];
const EG_VALUE = [0, 94, 281, 297, 512, 936, 0];
const PHASE_INC = [0, 0, 1, 1, 2, 4, 0];

const MG_PAWN = [
   0,   0,   0,   0,   0,   0,  0,   0,
  98, 134,  61,  95,  68, 126, 34, -11,
  -6,   7,  26,  31,  65,  56, 25, -20,
 -14,  13,   6,  21,  23,  12, 17, -23,
 -27,  -2,  -5,  12,  17,   6, 10, -25,
 -26,  -4,  -4, -10,   3,   3, 33, -12,
 -35,  -1, -20, -23, -15,  24, 38, -22,
   0,   0,   0,   0,   0,   0,  0,   0,
];
const EG_PAWN = [
   0,   0,   0,   0,   0,   0,   0,   0,
 178, 173, 158, 134, 147, 132, 165, 187,
  94, 100,  85,  67,  56,  53,  82,  84,
  32,  24,  13,   5,  -2,   4,  17,  17,
  13,   9,  -3,  -7,  -7,  -8,   3,  -1,
   4,   7,  -6,   1,   0,  -5,  -1,  -8,
  13,   8,   8,  10,  13,   0,   2,  -7,
   0,   0,   0,   0,   0,   0,   0,   0,
];
const MG_KNIGHT = [
 -167, -89, -34, -49,  61, -97, -15, -107,
  -73, -41,  72,  36,  23,  62,   7,  -17,
  -47,  60,  37,  65,  84, 129,  73,   44,
   -9,  17,  19,  53,  37,  69,  18,   22,
  -13,   4,  16,  13,  28,  19,  21,   -8,
  -23,  -9,  12,  10,  19,  17,  25,  -16,
  -29, -53, -12,  -3,  -1,  18, -14,  -19,
 -105, -21, -58, -33, -17, -28, -19,  -23,
];
const EG_KNIGHT = [
 -58, -38, -13, -28, -31, -27, -63, -99,
 -25,  -8, -25,  -2,  -9, -25, -24, -52,
 -24, -20,  10,   9,  -1,  -9, -19, -41,
 -17,   3,  22,  22,  22,  11,   8, -18,
 -18,  -6,  16,  25,  16,  17,   4, -18,
 -23,  -3,  -1,  15,  10,  -3, -20, -22,
 -42, -20, -10,  -5,  -2, -20, -23, -44,
 -29, -51, -23, -15, -22, -18, -50, -64,
];
const MG_BISHOP = [
 -29,   4, -82, -37, -25, -42,   7,  -8,
 -26,  16, -18, -13,  30,  59,  18, -47,
 -16,  37,  43,  40,  35,  50,  37,  -2,
  -4,   5,  19,  50,  37,  37,   7,  -2,
  -6,  13,  13,  26,  34,  12,  10,   4,
   0,  15,  15,  15,  14,  27,  18,  10,
   4,  15,  16,   0,   7,  21,  33,   1,
 -33,  -3, -14, -21, -13, -12, -39, -21,
];
const EG_BISHOP = [
 -14, -21, -11,  -8, -7,  -9, -17, -24,
  -8,  -4,   7, -12, -3, -13,  -4, -14,
   2,  -8,   0,  -1, -2,   6,   0,   4,
  -3,   9,  12,   9, 14,  10,   3,   2,
  -6,   3,  13,  19,  7,  10,  -3,  -9,
 -12,  -3,   8,  10, 13,   3,  -7, -15,
 -14, -18,  -7,  -1,  4,  -9, -15, -27,
 -23,  -9, -23,  -5, -9, -16,  -5, -17,
];
const MG_ROOK = [
  32,  42,  32,  51, 63,  9,  31,  43,
  27,  32,  58,  62, 80, 67,  26,  44,
  -5,  19,  26,  36, 17, 45,  61,  16,
 -24, -11,   7,  26, 24, 35,  -8, -20,
 -36, -26, -12,  -1,  9, -7,   6, -23,
 -45, -25, -16, -17,  3,  0,  -5, -33,
 -44, -16, -20,  -9, -1, 11,  -6, -71,
 -19, -13,   1,  17, 16,  7, -37, -26,
];
const EG_ROOK = [
 13, 10, 18, 15, 12,  12,   8,   5,
 11, 13, 13, 11, -3,   3,   8,   3,
  7,  7,  7,  5,  4,  -3,  -5,  -3,
  4,  3, 13,  1,  2,   1,  -1,   2,
  3,  5,  8,  4, -5,  -6,  -8, -11,
 -4,  0, -5, -1, -7, -12,  -8, -16,
 -6, -6,  0,  2, -9,  -9, -11,  -3,
 -9,  2,  3, -1, -5, -13,   4, -20,
];
const MG_QUEEN = [
 -28,   0,  29,  12,  59,  44,  43,  45,
 -24, -39,  -5,   1, -16,  57,  28,  54,
 -13, -17,   7,   8,  29,  56,  47,  57,
 -27, -27, -16, -16,  -1,  17,  -2,   1,
  -9, -26,  -9, -10,  -2,  -4,   3,  -3,
 -14,   2, -11,  -2,  -5,   2,  14,   5,
 -35,  -8,  11,   2,   8,  15,  -3,   1,
  -1, -18,  -9,  10, -15, -25, -31, -50,
];
const EG_QUEEN = [
  -9,  22,  22,  27,  27,  19,  10,  20,
 -17,  20,  32,  41,  58,  25,  30,   0,
 -20,   6,   9,  49,  47,  35,  19,   9,
   3,  22,  24,  45,  57,  40,  57,  36,
 -18,  28,  19,  47,  31,  34,  39,  23,
 -16, -27,  15,   6,   9,  17,  10,   5,
 -22, -23, -30, -16, -16, -23, -36, -32,
 -33, -28, -22, -43,  -5, -32, -20, -41,
];
const MG_KING = [
 -65,  23,  16, -15, -56, -34,   2,  13,
  29,  -1, -20,  -7,  -8,  -4, -38, -29,
  -9,  24,   2, -16, -20,   6,  22, -22,
 -17, -20, -12, -27, -30, -25, -14, -36,
 -49,  -1, -27, -39, -46, -44, -33, -51,
 -14, -14, -22, -46, -44, -30, -15, -27,
   1,   7,  -8, -64, -43, -16,   9,   8,
 -15,  36,  12, -54,   8, -28,  24,  14,
];
const EG_KING = [
 -74, -35, -18, -18, -11,  15,   4, -17,
 -12,  17,  14,  17,  17,  38,  23,  11,
  10,  17,  23,  15,  20,  45,  44,  13,
  -8,  22,  24,  27,  26,  33,  26,   3,
 -18,  -4,  21,  24,  27,  23,   9, -11,
 -19,  -3,  11,  21,  23,  16,   7,  -9,
 -27, -11,   4,  13,  14,   4,  -5, -17,
 -53, -34, -21, -11, -28, -14, -24, -43,
];

const MG_TABLES = [null, MG_PAWN, MG_KNIGHT, MG_BISHOP, MG_ROOK, MG_QUEEN, MG_KING];
const EG_TABLES = [null, EG_PAWN, EG_KNIGHT, EG_BISHOP, EG_ROOK, EG_QUEEN, EG_KING];

// Precompute full PST tables indexed by [piece][sq]
const MG_PST: number[][] = Array.from({ length: 16 }, () => new Array<number>(64).fill(0));
const EG_PST: number[][] = Array.from({ length: 16 }, () => new Array<number>(64).fill(0));
for (let pt = 1; pt <= 6; pt++) {
  const mgt = MG_TABLES[pt]!;
  const egt = EG_TABLES[pt]!;
  for (let sq = 0; sq < 64; sq++) {
    MG_PST[WHITE | pt][sq] = MG_VALUE[pt] + mgt[sq];
    EG_PST[WHITE | pt][sq] = EG_VALUE[pt] + egt[sq];
    MG_PST[BLACK | pt][sq] = MG_VALUE[pt] + mgt[sq ^ 56];
    EG_PST[BLACK | pt][sq] = EG_VALUE[pt] + egt[sq ^ 56];
  }
}

// Deterministic PRNG for Zobrist hashing
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
}
const rng = mulberry32(0xc4e55a1);
const Z_PIECE = new Uint32Array(16 * 64);
for (let i = 0; i < Z_PIECE.length; i++) Z_PIECE[i] = rng();
const Z_SIDE = rng();
const Z_CASTLE = new Uint32Array(16);
for (let i = 0; i < 16; i++) Z_CASTLE[i] = rng();
const Z_EP = new Uint32Array(65);
for (let i = 0; i < 65; i++) Z_EP[i] = rng();

const FILES = 'abcdefgh';
function sqToAlg(sq: number): string {
  return FILES[sq & 7] + (8 - (sq >> 3));
}
function algToSq(alg: string): number {
  const f = alg.charCodeAt(0) - 97;
  const r = 8 - (alg.charCodeAt(1) - 48);
  return r * 8 + f;
}

// Compact move encoding:
// from (6 bits) | to (6 bits) << 6 | promo (3 bits) << 12 | flags (4 bits) << 15
// flags: 1=capture, 2=ep, 4=castle, 8=pawnDouble
const FLAG_CAP = 1;
const FLAG_EP = 2;
const FLAG_CASTLE = 4;
const FLAG_DOUBLE = 8;

const encodeMove = (from: number, to: number, promo = 0, flags = 0): number =>
  from | (to << 6) | (promo << 12) | (flags << 15);
const mvFrom = (m: number): number => m & 63;
const mvTo = (m: number): number => (m >> 6) & 63;
const mvPromo = (m: number): number => (m >> 12) & 7;
const mvFlags = (m: number): number => (m >> 15) & 15;

const PROMO_CHARS = ['', '', 'n', 'b', 'r', 'q', ''];
function moveToUci(m: number): string {
  const promo = mvPromo(m);
  return sqToAlg(mvFrom(m)) + sqToAlg(mvTo(m)) + (promo ? PROMO_CHARS[promo] : '');
}

const KNIGHT_DIRS = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];
const KING_DIRS = [
  [-1, -1], [-1, 0], [-1, 1], [0, -1],
  [0, 1], [1, -1], [1, 0], [1, 1],
];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

interface UndoInfo {
  captured: number;
  castle: number;
  ep: number;
  halfmove: number;
  hash: number;
  wkSq: number;
  bkSq: number;
}

class FastBoard {
  squares = new Int8Array(64);
  turn: number = WHITE;
  castle = 0;
  ep = -1;
  halfmove = 0;
  hash = 0;
  wkSq = 60;
  bkSq = 4;

  loadFen(fen: string): void {
    this.squares.fill(EMPTY);
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) {
      let f = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          f += ch.charCodeAt(0) - 48;
        } else {
          const isLower = ch >= 'a' && ch <= 'z';
          const color = isLower ? BLACK : WHITE;
          const lower = isLower ? ch : ch.toLowerCase();
          let pt = EMPTY;
          if (lower === 'p') pt = PAWN;
          else if (lower === 'n') pt = KNIGHT;
          else if (lower === 'b') pt = BISHOP;
          else if (lower === 'r') pt = ROOK;
          else if (lower === 'q') pt = QUEEN;
          else if (lower === 'k') pt = KING;
          const sq = r * 8 + f;
          this.squares[sq] = color | pt;
          if (pt === KING) {
            if (color === WHITE) this.wkSq = sq;
            else this.bkSq = sq;
          }
          f += 1;
        }
      }
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    this.castle = 0;
    const c = parts[2] || '-';
    if (c.includes('K')) this.castle |= WK_CASTLE;
    if (c.includes('Q')) this.castle |= WQ_CASTLE;
    if (c.includes('k')) this.castle |= BK_CASTLE;
    if (c.includes('q')) this.castle |= BQ_CASTLE;
    this.ep = parts[3] && parts[3] !== '-' ? algToSq(parts[3]) : -1;
    this.halfmove = parts[4] ? parseInt(parts[4], 10) || 0 : 0;
    this.recomputeHash();
  }

  recomputeHash(): void {
    let h = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = this.squares[sq];
      if (p) h ^= Z_PIECE[p * 64 + sq];
    }
    if (this.turn === BLACK) h ^= Z_SIDE;
    h ^= Z_CASTLE[this.castle];
    h ^= Z_EP[this.ep >= 0 ? this.ep : 64];
    this.hash = h >>> 0;
  }

  isSquareAttacked(sq: number, byColor: number): boolean {
    const r = sq >> 3;
    const f = sq & 7;
    const sqs = this.squares;

    // Pawns
    if (byColor === WHITE) {
      const pr = r + 1;
      if (pr < 8) {
        if (f > 0 && sqs[pr * 8 + f - 1] === (WHITE | PAWN)) return true;
        if (f < 7 && sqs[pr * 8 + f + 1] === (WHITE | PAWN)) return true;
      }
    } else {
      const pr = r - 1;
      if (pr >= 0) {
        if (f > 0 && sqs[pr * 8 + f - 1] === (BLACK | PAWN)) return true;
        if (f < 7 && sqs[pr * 8 + f + 1] === (BLACK | PAWN)) return true;
      }
    }

    // Knights
    const nPiece = byColor | KNIGHT;
    for (let i = 0; i < 8; i++) {
      const nr = r + KNIGHT_DIRS[i][0];
      const nf = f + KNIGHT_DIRS[i][1];
      if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && sqs[nr * 8 + nf] === nPiece) return true;
    }

    // King
    const kPiece = byColor | KING;
    for (let i = 0; i < 8; i++) {
      const kr = r + KING_DIRS[i][0];
      const kf = f + KING_DIRS[i][1];
      if (kr >= 0 && kr < 8 && kf >= 0 && kf < 8 && sqs[kr * 8 + kf] === kPiece) return true;
    }

    // Bishops / Queens
    const bPiece = byColor | BISHOP;
    const qPiece = byColor | QUEEN;
    for (let i = 0; i < 4; i++) {
      const dr = BISHOP_DIRS[i][0];
      const df = BISHOP_DIRS[i][1];
      let cr = r + dr;
      let cf = f + df;
      while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
        const p = sqs[cr * 8 + cf];
        if (p) {
          if (p === bPiece || p === qPiece) return true;
          break;
        }
        cr += dr;
        cf += df;
      }
    }

    // Rooks / Queens
    const rPiece = byColor | ROOK;
    for (let i = 0; i < 4; i++) {
      const dr = ROOK_DIRS[i][0];
      const df = ROOK_DIRS[i][1];
      let cr = r + dr;
      let cf = f + df;
      while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
        const p = sqs[cr * 8 + cf];
        if (p) {
          if (p === rPiece || p === qPiece) return true;
          break;
        }
        cr += dr;
        cf += df;
      }
    }
    return false;
  }

  inCheck(color: number): boolean {
    const kSq = color === WHITE ? this.wkSq : this.bkSq;
    return this.isSquareAttacked(kSq, color ^ BLACK);
  }

  generatePseudoMoves(capturesOnly: boolean): number[] {
    const moves: number[] = [];
    const us = this.turn;
    const them = us ^ BLACK;
    const sqs = this.squares;

    for (let sq = 0; sq < 64; sq++) {
      const p = sqs[sq];
      if (!p || (p & BLACK) !== us) continue;
      const pt = p & 7;
      const r = sq >> 3;
      const f = sq & 7;

      if (pt === PAWN) {
        const dir = us === WHITE ? -1 : 1;
        const startRank = us === WHITE ? 6 : 1;
        const promoRank = us === WHITE ? 0 : 7;
        const nr = r + dir;
        if (nr >= 0 && nr < 8) {
          // Captures
          for (const df of [-1, 1]) {
            const nf = f + df;
            if (nf < 0 || nf >= 8) continue;
            const to = nr * 8 + nf;
            const target = sqs[to];
            if (target && (target & BLACK) === them) {
              if (nr === promoRank) {
                moves.push(encodeMove(sq, to, QUEEN, FLAG_CAP));
                moves.push(encodeMove(sq, to, ROOK, FLAG_CAP));
                moves.push(encodeMove(sq, to, BISHOP, FLAG_CAP));
                moves.push(encodeMove(sq, to, KNIGHT, FLAG_CAP));
              } else {
                moves.push(encodeMove(sq, to, 0, FLAG_CAP));
              }
            } else if (to === this.ep) {
              moves.push(encodeMove(sq, to, 0, FLAG_CAP | FLAG_EP));
            }
          }
          // Pushes
          const one = nr * 8 + f;
          if (!sqs[one]) {
            if (nr === promoRank) {
              moves.push(encodeMove(sq, one, QUEEN, 0));
              if (!capturesOnly) {
                moves.push(encodeMove(sq, one, ROOK, 0));
                moves.push(encodeMove(sq, one, BISHOP, 0));
                moves.push(encodeMove(sq, one, KNIGHT, 0));
              }
            } else if (!capturesOnly) {
              moves.push(encodeMove(sq, one, 0, 0));
              if (r === startRank) {
                const two = (r + dir * 2) * 8 + f;
                if (!sqs[two]) moves.push(encodeMove(sq, two, 0, FLAG_DOUBLE));
              }
            }
          }
        }
      } else if (pt === KNIGHT) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KNIGHT_DIRS[i][0];
          const nf = f + KNIGHT_DIRS[i][1];
          if (nr < 0 || nr >= 8 || nf < 0 || nf >= 8) continue;
          const to = nr * 8 + nf;
          const target = sqs[to];
          if (!target) {
            if (!capturesOnly) moves.push(encodeMove(sq, to));
          } else if ((target & BLACK) === them) {
            moves.push(encodeMove(sq, to, 0, FLAG_CAP));
          }
        }
      } else if (pt === BISHOP || pt === ROOK || pt === QUEEN) {
        const dirs =
          pt === BISHOP
            ? BISHOP_DIRS
            : pt === ROOK
            ? ROOK_DIRS
            : BISHOP_DIRS.concat(ROOK_DIRS);
        for (let i = 0; i < dirs.length; i++) {
          const dr = dirs[i][0];
          const df = dirs[i][1];
          let cr = r + dr;
          let cf = f + df;
          while (cr >= 0 && cr < 8 && cf >= 0 && cf < 8) {
            const to = cr * 8 + cf;
            const target = sqs[to];
            if (!target) {
              if (!capturesOnly) moves.push(encodeMove(sq, to));
            } else {
              if ((target & BLACK) === them) {
                moves.push(encodeMove(sq, to, 0, FLAG_CAP));
              }
              break;
            }
            cr += dr;
            cf += df;
          }
        }
      } else if (pt === KING) {
        for (let i = 0; i < 8; i++) {
          const nr = r + KING_DIRS[i][0];
          const nf = f + KING_DIRS[i][1];
          if (nr < 0 || nr >= 8 || nf < 0 || nf >= 8) continue;
          const to = nr * 8 + nf;
          const target = sqs[to];
          if (!target) {
            if (!capturesOnly) moves.push(encodeMove(sq, to));
          } else if ((target & BLACK) === them) {
            moves.push(encodeMove(sq, to, 0, FLAG_CAP));
          }
        }
        // Castling
        if (!capturesOnly) {
          if (us === WHITE && sq === 60) {
            if (
              (this.castle & WK_CASTLE) &&
              !sqs[61] &&
              !sqs[62] &&
              sqs[63] === (WHITE | ROOK) &&
              !this.isSquareAttacked(60, BLACK) &&
              !this.isSquareAttacked(61, BLACK) &&
              !this.isSquareAttacked(62, BLACK)
            ) {
              moves.push(encodeMove(60, 62, 0, FLAG_CASTLE));
            }
            if (
              (this.castle & WQ_CASTLE) &&
              !sqs[59] &&
              !sqs[58] &&
              !sqs[57] &&
              sqs[56] === (WHITE | ROOK) &&
              !this.isSquareAttacked(60, BLACK) &&
              !this.isSquareAttacked(59, BLACK) &&
              !this.isSquareAttacked(58, BLACK)
            ) {
              moves.push(encodeMove(60, 58, 0, FLAG_CASTLE));
            }
          } else if (us === BLACK && sq === 4) {
            if (
              (this.castle & BK_CASTLE) &&
              !sqs[5] &&
              !sqs[6] &&
              sqs[7] === (BLACK | ROOK) &&
              !this.isSquareAttacked(4, WHITE) &&
              !this.isSquareAttacked(5, WHITE) &&
              !this.isSquareAttacked(6, WHITE)
            ) {
              moves.push(encodeMove(4, 6, 0, FLAG_CASTLE));
            }
            if (
              (this.castle & BQ_CASTLE) &&
              !sqs[3] &&
              !sqs[2] &&
              !sqs[1] &&
              sqs[0] === (BLACK | ROOK) &&
              !this.isSquareAttacked(4, WHITE) &&
              !this.isSquareAttacked(3, WHITE) &&
              !this.isSquareAttacked(2, WHITE)
            ) {
              moves.push(encodeMove(4, 2, 0, FLAG_CASTLE));
            }
          }
        }
      }
    }
    return moves;
  }

  makeMove(move: number): UndoInfo | null {
    const from = mvFrom(move);
    const to = mvTo(move);
    const promo = mvPromo(move);
    const flags = mvFlags(move);
    const us = this.turn;
    const them = us ^ BLACK;
    const sqs = this.squares;
    const piece = sqs[from];
    const captured = flags & FLAG_EP ? sqs[us === WHITE ? to + 8 : to - 8] : sqs[to];

    const undo: UndoInfo = {
      captured,
      castle: this.castle,
      ep: this.ep,
      halfmove: this.halfmove,
      hash: this.hash,
      wkSq: this.wkSq,
      bkSq: this.bkSq,
    };

    let h = this.hash;
    h ^= Z_CASTLE[this.castle];
    h ^= Z_EP[this.ep >= 0 ? this.ep : 64];

    // Remove piece from origin
    h ^= Z_PIECE[piece * 64 + from];
    sqs[from] = EMPTY;

    if (flags & FLAG_EP) {
      const capSq = us === WHITE ? to + 8 : to - 8;
      h ^= Z_PIECE[captured * 64 + capSq];
      sqs[capSq] = EMPTY;
    } else if (captured) {
      h ^= Z_PIECE[captured * 64 + to];
    }

    const placed = promo ? us | promo : piece;
    sqs[to] = placed;
    h ^= Z_PIECE[placed * 64 + to];

    if ((piece & 7) === KING) {
      if (us === WHITE) this.wkSq = to;
      else this.bkSq = to;
    }

    if (flags & FLAG_CASTLE) {
      if (to === 62) {
        h ^= Z_PIECE[(WHITE | ROOK) * 64 + 63] ^ Z_PIECE[(WHITE | ROOK) * 64 + 61];
        sqs[61] = WHITE | ROOK;
        sqs[63] = EMPTY;
      } else if (to === 58) {
        h ^= Z_PIECE[(WHITE | ROOK) * 64 + 56] ^ Z_PIECE[(WHITE | ROOK) * 64 + 59];
        sqs[59] = WHITE | ROOK;
        sqs[56] = EMPTY;
      } else if (to === 6) {
        h ^= Z_PIECE[(BLACK | ROOK) * 64 + 7] ^ Z_PIECE[(BLACK | ROOK) * 64 + 5];
        sqs[5] = BLACK | ROOK;
        sqs[7] = EMPTY;
      } else if (to === 2) {
        h ^= Z_PIECE[(BLACK | ROOK) * 64 + 0] ^ Z_PIECE[(BLACK | ROOK) * 64 + 3];
        sqs[3] = BLACK | ROOK;
        sqs[0] = EMPTY;
      }
    }

    // Update castling rights
    if (from === 60 || to === 60) this.castle &= ~(WK_CASTLE | WQ_CASTLE);
    if (from === 4 || to === 4) this.castle &= ~(BK_CASTLE | BQ_CASTLE);
    if (from === 63 || to === 63) this.castle &= ~WK_CASTLE;
    if (from === 56 || to === 56) this.castle &= ~WQ_CASTLE;
    if (from === 7 || to === 7) this.castle &= ~BK_CASTLE;
    if (from === 0 || to === 0) this.castle &= ~BQ_CASTLE;

    this.ep = flags & FLAG_DOUBLE ? (us === WHITE ? to + 8 : to - 8) : -1;
    this.halfmove = (piece & 7) === PAWN || captured ? 0 : this.halfmove + 1;
    this.turn = them;

    h ^= Z_CASTLE[this.castle];
    h ^= Z_EP[this.ep >= 0 ? this.ep : 64];
    h ^= Z_SIDE;
    this.hash = h >>> 0;

    // Verify legality
    if (this.inCheck(us)) {
      this.unmakeMove(move, undo);
      return null;
    }
    return undo;
  }

  unmakeMove(move: number, undo: UndoInfo): void {
    const from = mvFrom(move);
    const to = mvTo(move);
    const promo = mvPromo(move);
    const flags = mvFlags(move);
    const us = this.turn ^ BLACK;
    const sqs = this.squares;

    this.turn = us;
    this.castle = undo.castle;
    this.ep = undo.ep;
    this.halfmove = undo.halfmove;
    this.hash = undo.hash;
    this.wkSq = undo.wkSq;
    this.bkSq = undo.bkSq;

    const movingPiece = promo ? us | PAWN : sqs[to];
    sqs[from] = movingPiece;

    if (flags & FLAG_EP) {
      sqs[to] = EMPTY;
      const capSq = us === WHITE ? to + 8 : to - 8;
      sqs[capSq] = undo.captured;
    } else {
      sqs[to] = undo.captured;
    }

    if (flags & FLAG_CASTLE) {
      if (to === 62) {
        sqs[63] = WHITE | ROOK;
        sqs[61] = EMPTY;
      } else if (to === 58) {
        sqs[56] = WHITE | ROOK;
        sqs[59] = EMPTY;
      } else if (to === 6) {
        sqs[7] = BLACK | ROOK;
        sqs[5] = EMPTY;
      } else if (to === 2) {
        sqs[0] = BLACK | ROOK;
        sqs[3] = EMPTY;
      }
    }
  }

  // Returns score from the side-to-move's perspective
  evaluate(): number {
    let mgW = 0;
    let mgB = 0;
    let egW = 0;
    let egB = 0;
    let phase = 0;
    let wBishops = 0;
    let bBishops = 0;
    const wPawnFiles = new Int8Array(8);
    const bPawnFiles = new Int8Array(8);
    const sqs = this.squares;

    for (let sq = 0; sq < 64; sq++) {
      const p = sqs[sq];
      if (!p) continue;
      const pt = p & 7;
      const isBlack = (p & BLACK) !== 0;
      phase += PHASE_INC[pt];
      if (isBlack) {
        mgB += MG_PST[p][sq];
        egB += EG_PST[p][sq];
        if (pt === BISHOP) bBishops += 1;
        else if (pt === PAWN) bPawnFiles[sq & 7] += 1;
      } else {
        mgW += MG_PST[p][sq];
        egW += EG_PST[p][sq];
        if (pt === BISHOP) wBishops += 1;
        else if (pt === PAWN) wPawnFiles[sq & 7] += 1;
      }
    }

    // Bishop pair bonus
    if (wBishops >= 2) {
      mgW += 28;
      egW += 42;
    }
    if (bBishops >= 2) {
      mgB += 28;
      egB += 42;
    }

    // Doubled & isolated pawn penalties
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] > 1) {
        const pen = 12 * (wPawnFiles[f] - 1);
        mgW -= pen;
        egW -= pen + 6;
      }
      if (bPawnFiles[f] > 1) {
        const pen = 12 * (bPawnFiles[f] - 1);
        mgB -= pen;
        egB -= pen + 6;
      }
      const wLeft = f > 0 ? wPawnFiles[f - 1] : 0;
      const wRight = f < 7 ? wPawnFiles[f + 1] : 0;
      if (wPawnFiles[f] > 0 && wLeft === 0 && wRight === 0) {
        mgW -= 14;
        egW -= 18;
      }
      const bLeft = f > 0 ? bPawnFiles[f - 1] : 0;
      const bRight = f < 7 ? bPawnFiles[f + 1] : 0;
      if (bPawnFiles[f] > 0 && bLeft === 0 && bRight === 0) {
        mgB -= 14;
        egB -= 18;
      }
    }

    // Tempo bonus
    const mgScore = mgW - mgB + (this.turn === WHITE ? 10 : -10);
    const egScore = egW - egB + (this.turn === WHITE ? 6 : -6);

    const mgPhase = Math.min(phase, 24);
    const egPhase = 24 - mgPhase;
    const whiteScore = Math.round((mgScore * mgPhase + egScore * egPhase) / 24);
    return this.turn === WHITE ? whiteScore : -whiteScore;
  }
}

// Transposition Table entry
interface TTEntry {
  key: number;
  depth: number;
  score: number;
  flag: number; // 0=EXACT, 1=LOWER, 2=UPPER
  move: number;
}
const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

const MVV_VAL = [0, 100, 320, 330, 500, 900, 20000];

class SearchContext {
  board: FastBoard;
  tt = new Map<number, TTEntry>();
  killers = Array.from({ length: MAX_PLY }, () => [0, 0]);
  history = new Int32Array(16 * 64);
  nodes = 0;
  deadline = 0;
  aborted = false;

  constructor(board: FastBoard) {
    this.board = board;
  }

  scoreMove(move: number, ttMove: number, ply: number): number {
    if (move === ttMove) return 2_000_000;
    const flags = mvFlags(move);
    const promo = mvPromo(move);
    const to = mvTo(move);
    const from = mvFrom(move);
    if (flags & FLAG_CAP) {
      const attacker = this.board.squares[from] & 7;
      const victim = flags & FLAG_EP ? PAWN : this.board.squares[to] & 7;
      return 1_000_000 + MVV_VAL[victim] * 16 - MVV_VAL[attacker];
    }
    if (promo) return 900_000 + MVV_VAL[promo];
    if (ply < MAX_PLY) {
      if (move === this.killers[ply][0]) return 800_000;
      if (move === this.killers[ply][1]) return 750_000;
    }
    return this.history[this.board.squares[from] * 64 + to];
  }

  qsearch(alpha: number, beta: number, ply: number): number {
    this.nodes += 1;
    if ((this.nodes & 2047) === 0 && performance.now() > this.deadline) {
      this.aborted = true;
      return 0;
    }
    if (ply >= MAX_PLY - 1) return this.board.evaluate();

    const inChk = this.board.inCheck(this.board.turn);
    if (!inChk) {
      const standPat = this.board.evaluate();
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
    }

    const moves = this.board.generatePseudoMoves(!inChk);
    const scores = moves.map((m) => this.scoreMove(m, 0, ply));
    let legalCount = 0;

    for (let i = 0; i < moves.length; i++) {
      // Partial selection sort
      let bestIdx = i;
      for (let j = i + 1; j < moves.length; j++) {
        if (scores[j] > scores[bestIdx]) bestIdx = j;
      }
      const m = moves[bestIdx];
      moves[bestIdx] = moves[i];
      scores[bestIdx] = scores[i];

      const undo = this.board.makeMove(m);
      if (!undo) continue;
      legalCount += 1;
      const score = -this.qsearch(-beta, -alpha, ply + 1);
      this.board.unmakeMove(m, undo);

      if (this.aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }

    if (inChk && legalCount === 0) {
      return -MATE_SCORE + ply;
    }
    return alpha;
  }

  negamax(depth: number, alpha: number, beta: number, ply: number): number {
    if (this.board.halfmove >= 100) return 0;
    const inChk = this.board.inCheck(this.board.turn);
    if (inChk && depth < 1 && ply < MAX_PLY - 4) {
      depth = 1;
    }
    if (depth <= 0) return this.qsearch(alpha, beta, ply);

    this.nodes += 1;
    if ((this.nodes & 2047) === 0 && performance.now() > this.deadline) {
      this.aborted = true;
      return 0;
    }

    const origAlpha = alpha;
    const ttEntry = this.tt.get(this.board.hash);
    let ttMove = 0;
    if (ttEntry) {
      ttMove = ttEntry.move;
      if (ttEntry.depth >= depth && ply > 0) {
        let ttScore = ttEntry.score;
        if (ttScore > MATE_SCORE - 100) ttScore -= ply;
        else if (ttScore < -MATE_SCORE + 100) ttScore += ply;
        if (ttEntry.flag === TT_EXACT) return ttScore;
        if (ttEntry.flag === TT_LOWER && ttScore >= beta) return ttScore;
        if (ttEntry.flag === TT_UPPER && ttScore <= alpha) return ttScore;
      }
    }

    const moves = this.board.generatePseudoMoves(false);
    const scores = moves.map((m) => this.scoreMove(m, ttMove, ply));
    let bestMove = 0;
    let bestScore = -INF;
    let legalCount = 0;

    for (let i = 0; i < moves.length; i++) {
      let bestIdx = i;
      for (let j = i + 1; j < moves.length; j++) {
        if (scores[j] > scores[bestIdx]) bestIdx = j;
      }
      const m = moves[bestIdx];
      moves[bestIdx] = moves[i];
      scores[bestIdx] = scores[i];

      const undo = this.board.makeMove(m);
      if (!undo) continue;
      legalCount += 1;

      let score: number;
      if (legalCount === 1) {
        score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      } else {
        // Late move reduction for quiet late moves
        const isQuiet = (mvFlags(m) & FLAG_CAP) === 0 && mvPromo(m) === 0 && !inChk;
        const reduce = isQuiet && depth >= 3 && legalCount >= 4 ? 1 : 0;
        score = -this.negamax(depth - 1 - reduce, -alpha - 1, -alpha, ply + 1);
        if (!this.aborted && score > alpha && (reduce > 0 || score < beta)) {
          score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
        }
      }

      this.board.unmakeMove(m, undo);
      if (this.aborted) return 0;

      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
      }
      if (score > alpha) {
        alpha = score;
        if (alpha >= beta) {
          if ((mvFlags(m) & FLAG_CAP) === 0 && mvPromo(m) === 0 && ply < MAX_PLY) {
            this.killers[ply][1] = this.killers[ply][0];
            this.killers[ply][0] = m;
            const piece = this.board.squares[mvFrom(m)];
            this.history[piece * 64 + mvTo(m)] += depth * depth;
          }
          break;
        }
      }
    }

    if (legalCount === 0) {
      return inChk ? -MATE_SCORE + ply : 0;
    }

    // Store in TT
    if (this.tt.size < 120_000) {
      let storeScore = bestScore;
      if (storeScore > MATE_SCORE - 100) storeScore += ply;
      else if (storeScore < -MATE_SCORE + 100) storeScore -= ply;
      const flag = bestScore <= origAlpha ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;
      this.tt.set(this.board.hash, {
        key: this.board.hash,
        depth,
        score: storeScore,
        flag,
        move: bestMove,
      });
    }

    return bestScore;
  }

  extractPv(firstMove: number, maxLen = 8): number[] {
    const pv: number[] = [];
    const undos: Array<{ move: number; undo: UndoInfo }> = [];
    const seen = new Set<number>();
    let cur = firstMove;

    while (cur && pv.length < maxLen) {
      if (seen.has(this.board.hash)) break;
      seen.add(this.board.hash);
      const legal = this.board.generatePseudoMoves(false);
      if (!legal.includes(cur)) break;
      const undo = this.board.makeMove(cur);
      if (!undo) break;
      pv.push(cur);
      undos.push({ move: cur, undo });
      const entry = this.tt.get(this.board.hash);
      cur = entry ? entry.move : 0;
    }

    for (let i = undos.length - 1; i >= 0; i--) {
      this.board.unmakeMove(undos[i].move, undos[i].undo);
    }
    return pv;
  }
}

function pvUciToSan(fen: string, pvUci: string[]): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of pvUci) {
    if (uci.length < 4) break;
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promotion = uci.length > 4 ? (uci[4] as 'n' | 'b' | 'r' | 'q') : undefined;
    try {
      const moved = chess.move({ from, to, promotion });
      if (!moved) break;
      sans.push(moved.san);
    } catch {
      break;
    }
  }
  return sans;
}

function scoreToMateIn(scoreSide: number): number | null {
  if (Math.abs(scoreSide) < MATE_SCORE - 100) return null;
  const plies = MATE_SCORE - Math.abs(scoreSide);
  const moves = Math.max(1, Math.ceil(plies / 2));
  return scoreSide > 0 ? moves : -moves;
}

export function analyzePosition(
  fen: string,
  options?: { maxDepth?: number; multiPv?: number; timeBudgetMs?: number }
): EngineAnalysisResult {
  const startedAt = performance.now();
  const maxDepth = Math.max(1, Math.min(options?.maxDepth ?? 4, 6));
  const multiPv = Math.max(1, Math.min(options?.multiPv ?? 3, 5));
  const timeBudgetMs = options?.timeBudgetMs ?? 380;

  const chess = new Chess(fen);
  const whiteTurn = chess.turn() === 'w';
  if (chess.isGameOver()) {
    let scoreCp = 0;
    let mateIn: number | null = null;
    if (chess.isCheckmate()) {
      scoreCp = whiteTurn ? -MATE_SCORE : MATE_SCORE;
      mateIn = whiteTurn ? -0 : 0;
    }
    return {
      bestMoveUci: null,
      bestMoveSan: null,
      scoreCp,
      mateIn,
      depth: 0,
      nodes: 0,
      nps: 0,
      elapsedMs: Math.round(performance.now() - startedAt),
      pvSan: [],
      topLines: [],
    };
  }

  const board = new FastBoard();
  board.loadFen(fen);
  const ctx = new SearchContext(board);
  ctx.deadline = startedAt + timeBudgetMs;

  const pseudo = board.generatePseudoMoves(false);
  const rootMoves: number[] = [];
  for (const m of pseudo) {
    const u = board.makeMove(m);
    if (u) {
      rootMoves.push(m);
      board.unmakeMove(m, u);
    }
  }

  let completedDepth = 0;
  let lastLines: Array<{ move: number; scoreSide: number; pvUci: string[] }> = [];

  for (let depth = 1; depth <= maxDepth; depth++) {
    const candidates: Array<{ move: number; scoreSide: number; pvUci: string[] }> = [];
    // Order root moves using previous iteration results
    const ordered =
      lastLines.length > 0
        ? [
            ...lastLines.map((l) => l.move),
            ...rootMoves.filter((m) => !lastLines.some((l) => l.move === m)),
          ]
        : rootMoves;

    for (const m of ordered) {
      const undo = board.makeMove(m);
      if (!undo) continue;
      const score = -ctx.negamax(depth - 1, -INF, INF, 1);
      board.unmakeMove(m, undo);
      if (ctx.aborted) break;

      const tail = ctx.extractPv(m, 7);
      candidates.push({
        move: m,
        scoreSide: score,
        pvUci: tail.map(moveToUci),
      });
    }

    if (ctx.aborted && depth > 1) break;
    if (candidates.length > 0) {
      candidates.sort((a, b) => b.scoreSide - a.scoreSide);
      lastLines = candidates;
      completedDepth = depth;
    }
    if (candidates.length > 0 && Math.abs(candidates[0].scoreSide) >= MATE_SCORE - 4) {
      break;
    }
    if (performance.now() > ctx.deadline * 1) break;
  }

  const elapsedMs = Math.max(1, Math.round(performance.now() - startedAt));
  const nps = Math.round((ctx.nodes * 1000) / elapsedMs);

  const topLines: EngineLine[] = lastLines.slice(0, multiPv).map((l) => {
    const pvSan = pvUciToSan(fen, l.pvUci);
    const whiteCp = whiteTurn ? l.scoreSide : -l.scoreSide;
    const whiteMate = scoreToMateIn(whiteCp);
    return {
      uci: moveToUci(l.move),
      san: pvSan[0] || moveToUci(l.move),
      scoreCp: whiteCp,
      mateIn: whiteMate,
      pvUci: l.pvUci,
      pvSan,
    };
  });

  const best = topLines[0];
  return {
    bestMoveUci: best?.uci ?? null,
    bestMoveSan: best?.san ?? null,
    scoreCp: best?.scoreCp ?? 0,
    mateIn: best?.mateIn ?? null,
    depth: completedDepth,
    nodes: ctx.nodes,
    nps,
    elapsedMs,
    pvSan: best?.pvSan ?? [],
    topLines,
  };
}

export function pickEngineMove(
  fen: string,
  sanHistory: string[],
  level: EngineLevel
): { uci: string; san: string; fromBook: boolean } | null {
  const chess = new Chess(fen);
  if (chess.isGameOver()) return null;

  // Use opening book for authentic play in early moves
  if (sanHistory.length < 10) {
    const bookSans = getBookCandidateSan(sanHistory);
    if (bookSans.length > 0) {
      const legalSans = new Set(chess.moves());
      const valid = bookSans.filter((s) => legalSans.has(s));
      if (valid.length > 0) {
        const picked = valid[Math.floor(Math.random() * valid.length)];
        const mv = chess.move(picked);
        if (mv) {
          return {
            uci: mv.from + mv.to + (mv.promotion || ''),
            san: mv.san,
            fromBook: true,
          };
        }
      }
    }
  }

  const config: Record<EngineLevel, { depth: number; timeMs: number; noiseCp: number; multiPv: number }> = {
    800: { depth: 1, timeMs: 80, noiseCp: 260, multiPv: 5 },
    1200: { depth: 2, timeMs: 140, noiseCp: 130, multiPv: 4 },
    1600: { depth: 3, timeMs: 240, noiseCp: 45, multiPv: 3 },
    2000: { depth: 4, timeMs: 420, noiseCp: 8, multiPv: 2 },
  };
  const cfg = config[level];
  const analysis = analyzePosition(fen, {
    maxDepth: cfg.depth,
    multiPv: cfg.multiPv,
    timeBudgetMs: cfg.timeMs,
  });
  if (analysis.topLines.length === 0) return null;

  const isWhite = chess.turn() === 'w';
  if (level === 2000 || analysis.topLines.length === 1) {
    return { uci: analysis.topLines[0].uci, san: analysis.topLines[0].san, fromBook: false };
  }

  const scored = analysis.topLines.map((line) => {
    const sideCp = isWhite ? line.scoreCp : -line.scoreCp;
    const jitter = (Math.random() - 0.5) * 2 * cfg.noiseCp;
    return { line, weight: sideCp + jitter };
  });
  scored.sort((a, b) => b.weight - a.weight);
  const chosen = scored[0].line;
  return { uci: chosen.uci, san: chosen.san, fromBook: false };
}

// Convert centipawn score to win probability (0..100%) using Lichess/Chess.com logistic model
export function cpToWinPercent(cp: number): number {
  const clamped = Math.max(-1500, Math.min(1500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function evalToWhiteBarPercent(scoreCp: number, mateIn: number | null): number {
  if (mateIn !== null) {
    return mateIn > 0 ? 100 : mateIn < 0 ? 0 : scoreCp >= 0 ? 100 : 0;
  }
  return Math.max(4, Math.min(96, Math.round(cpToWinPercent(scoreCp) * 10) / 10));
}

export function formatEval(scoreCp: number, mateIn: number | null): string {
  if (mateIn !== null) {
    if (mateIn === 0) return scoreCp >= 0 ? '1-0' : '0-1';
    return mateIn > 0 ? `M${mateIn}` : `-M${Math.abs(mateIn)}`;
  }
  const pawns = Math.round(scoreCp / 10) / 10;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}

export function classifyMove(params: {
  prevScoreWhiteCp: number;
  nextScoreWhiteCp: number;
  prevMateWhite: number | null;
  nextMateWhite: number | null;
  isWhiteMove: boolean;
  isBookMove: boolean;
  playedBest: boolean;
  isSacrifice: boolean;
}): { classification: MoveClassification; cpLoss: number } {
  const {
    prevScoreWhiteCp,
    nextScoreWhiteCp,
    prevMateWhite,
    nextMateWhite,
    isWhiteMove,
    isBookMove,
    playedBest,
    isSacrifice,
  } = params;

  if (isBookMove) {
    return { classification: 'book', cpLoss: 0 };
  }

  const normalize = (cp: number, mate: number | null) => {
    if (mate !== null) {
      if (mate > 0) return 1200;
      if (mate < 0) return -1200;
    }
    return Math.max(-1200, Math.min(1200, cp));
  };

  const prevSide = (isWhiteMove ? 1 : -1) * normalize(prevScoreWhiteCp, prevMateWhite);
  const nextSide = (isWhiteMove ? 1 : -1) * normalize(nextScoreWhiteCp, nextMateWhite);
  const cpLoss = Math.max(0, Math.round(prevSide - nextSide));

  // Win% drop matching Chess.com accuracy intuition
  const winBefore = cpToWinPercent(prevSide);
  const winAfter = cpToWinPercent(nextSide);
  const winDrop = Math.max(0, winBefore - winAfter);

  if (playedBest && isSacrifice && nextSide >= -30) {
    return { classification: 'brilliant', cpLoss: 0 };
  }
  if (playedBest) {
    if (winBefore < 55 && winAfter > 70) {
      return { classification: 'great', cpLoss: 0 };
    }
    return { classification: 'best', cpLoss: 0 };
  }
  if (winDrop <= 2.5 && cpLoss <= 25) return { classification: 'excellent', cpLoss };
  if (winDrop <= 6 && cpLoss <= 65) return { classification: 'good', cpLoss };
  if (winDrop <= 12 && cpLoss <= 135) return { classification: 'inaccuracy', cpLoss };
  if (winDrop <= 22 && cpLoss <= 260) return { classification: 'mistake', cpLoss };
  return { classification: 'blunder', cpLoss };
}

export function computeAccuracyPercent(cpLosses: number[]): number {
  if (cpLosses.length === 0) return 100;
  const acpl = cpLosses.reduce((sum, v) => sum + Math.min(v, 600), 0) / cpLosses.length;
  const raw = 103.1668 * Math.exp(-0.04354 * Math.max(0, acpl / 10)) - 3.1669;
  // Slightly tighter scaling matching Chess.com per-centipawn loss
  const acc = Math.min(100, Math.max(5, raw - acpl * 0.085));
  return Math.round(acc * 10) / 10;
}

// Procedural Web Audio sound effects (zero external MP3 assets)
let audioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playChessSound(
  kind: 'move' | 'capture' | 'castle' | 'check' | 'promote' | 'gameover' | 'illegal' | 'good',
  enabled = true
): void {
  if (!enabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq: number, dur: number, type: OscillatorType, vol: number, offset = 0, endFreq?: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + offset);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + dur);
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.linearRampToValueAtTime(vol, now + offset + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + dur + 0.02);
  };

  if (kind === 'move') {
    tone(290, 0.06, 'triangle', 0.14, 0, 140);
  } else if (kind === 'capture') {
    tone(420, 0.055, 'sawtooth', 0.09, 0, 110);
    tone(180, 0.08, 'triangle', 0.15, 0.015, 90);
  } else if (kind === 'castle') {
    tone(260, 0.055, 'triangle', 0.12, 0, 140);
    tone(310, 0.06, 'triangle', 0.12, 0.085, 160);
  } else if (kind === 'check') {
    tone(660, 0.08, 'sine', 0.12, 0, 520);
    tone(880, 0.09, 'triangle', 0.09, 0.055, 660);
  } else if (kind === 'promote') {
    tone(523, 0.09, 'triangle', 0.12, 0);
    tone(659, 0.09, 'triangle', 0.12, 0.07);
    tone(784, 0.14, 'triangle', 0.13, 0.14);
  } else if (kind === 'good') {
    tone(587, 0.08, 'sine', 0.1, 0);
    tone(880, 0.14, 'sine', 0.11, 0.075);
  } else if (kind === 'gameover') {
    tone(440, 0.18, 'triangle', 0.11, 0);
    tone(330, 0.22, 'triangle', 0.11, 0.14);
    tone(262, 0.3, 'triangle', 0.12, 0.3);
  } else if (kind === 'illegal') {
    tone(160, 0.1, 'sawtooth', 0.07, 0, 120);
  }
}

export function getPieceMaterialValue(type: string): number {
  switch (type) {
    case 'p': return 1;
    case 'n': return 3;
    case 'b': return 3;
    case 'r': return 5;
    case 'q': return 9;
    default: return 0;
  }
}

export const BOARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
