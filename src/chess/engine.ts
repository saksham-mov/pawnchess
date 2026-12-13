import { Chess, type Square, type PieceSymbol } from 'chess.js';
import {
  BLUEPRINT_LIMITS,
  type CapturedSummary,
  type MoveRecord,
  type PieceColor,
  type PieceType,
} from './types';

export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const START_COUNTS: Record<Exclude<PieceType, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const PIECE_ORDER: Exclude<PieceType, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];

export interface LegalTarget {
  to: Square;
  isCapture: boolean;
  isPromotion: boolean;
}

export interface AppliedMoveResult {
  valid: boolean;
  nextFen: string;
  pgn: string;
  san: string;
  uci: string;
  from: string;
  to: string;
  color: PieceColor;
  isCapture: boolean;
  isCheck: boolean;
  isCastle: boolean;
  isGameOver: boolean;
  winner: 'w' | 'b' | 'draw' | '';
  resultReason: string;
  turn: PieceColor;
}

export function getLegalTargetsForSquare(fen: string, square: string): LegalTarget[] {
  const chess = new Chess(fen);
  const moves = chess.moves({ square: square as Square, verbose: true });
  const map = new Map<Square, LegalTarget>();

  for (const m of moves) {
    const existing = map.get(m.to);
    const isCapture = Boolean(m.captured) || m.isEnPassant();
    const isPromotion = Boolean(m.promotion);
    if (!existing) {
      map.set(m.to, { to: m.to, isCapture, isPromotion });
    }
  }
  return Array.from(map.values());
}

export function applyChessMove(
  fen: string,
  from: string,
  to: string,
  promotion: 'q' | 'r' | 'b' | 'n' = 'q',
): AppliedMoveResult | null {
  const chess = new Chess(fen);
  try {
    const move = chess.move({
      from: from as Square,
      to: to as Square,
      promotion,
    });
    if (!move) return null;

    const { isGameOver, winner, resultReason } = inspectGameOutcome(chess);
    return {
      valid: true,
      nextFen: chess.fen(),
      pgn: chess.pgn(),
      san: move.san,
      uci: `${move.from}${move.to}${move.promotion ?? ''}`,
      from: move.from,
      to: move.to,
      color: move.color as PieceColor,
      isCapture: Boolean(move.captured) || move.isEnPassant(),
      isCheck: chess.inCheck(),
      isCastle: move.isKingsideCastle() || move.isQueensideCastle(),
      isGameOver,
      winner,
      resultReason,
      turn: chess.turn() as PieceColor,
    };
  } catch {
    return null;
  }
}

export function inspectGameOutcome(chess: Chess): {
  isGameOver: boolean;
  winner: 'w' | 'b' | 'draw' | '';
  resultReason: string;
} {
  if (!chess.isGameOver()) {
    return { isGameOver: false, winner: '', resultReason: '' };
  }
  if (chess.isCheckmate()) {
    // Side to move is checkmated, so previous mover won
    const winner = chess.turn() === 'w' ? 'b' : 'w';
    return { isGameOver: true, winner, resultReason: 'checkmate' };
  }
  if (chess.isStalemate()) {
    return { isGameOver: true, winner: 'draw', resultReason: 'stalemate' };
  }
  if (chess.isThreefoldRepetition()) {
    return { isGameOver: true, winner: 'draw', resultReason: 'threefold repetition' };
  }
  if (chess.isInsufficientMaterial()) {
    return { isGameOver: true, winner: 'draw', resultReason: 'insufficient material' };
  }
  return { isGameOver: true, winner: 'draw', resultReason: '50-move rule' };
}

export function parseMovesTextToHistory(movesText: string): MoveRecord[] {
  const tokens = movesText
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const chess = new Chess();
  const records: MoveRecord[] = [];
  for (let i = 0; i < tokens.length; i++) {
    try {
      const m = chess.move(tokens[i]);
      if (!m) break;
      records.push({
        ply: i + 1,
        san: m.san,
        uci: `${m.from}${m.to}${m.promotion ?? ''}`,
        fen: chess.fen(),
        color: m.color as PieceColor,
        from: m.from,
        to: m.to,
      });
    } catch {
      break;
    }
  }
  return records;
}

export function loadGameFromPgnOrFen(input: string): {
  ok: boolean;
  fen: string;
  moves: MoveRecord[];
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, fen: INITIAL_FEN, moves: [], error: 'Paste a FEN position or PGN game first.' };
  }

  // Try FEN first if it looks like 6 space-separated FEN fields or has '/'
  if (trimmed.includes('/') && !trimmed.includes('[')) {
    try {
      const chess = new Chess(trimmed);
      return { ok: true, fen: chess.fen(), moves: [] };
    } catch {
      // Fall through to PGN parse
    }
  }

  try {
    const chess = new Chess();
    chess.loadPgn(trimmed);
    const history = chess.history({ verbose: true });
    const replay = new Chess();
    const moves: MoveRecord[] = [];
    for (let i = 0; i < history.length; i++) {
      const m = replay.move(history[i].san);
      moves.push({
        ply: i + 1,
        san: m.san,
        uci: `${m.from}${m.to}${m.promotion ?? ''}`,
        fen: replay.fen(),
        color: m.color as PieceColor,
        from: m.from,
        to: m.to,
      });
    }
    return { ok: true, fen: replay.fen(), moves };
  } catch {
    return { ok: false, fen: INITIAL_FEN, moves: [], error: "That notation doesn't look valid. Check it and try again." };
  }
}

export function computeCapturedAndMaterial(fen: string): CapturedSummary {
  const chess = new Chess(fen);
  const board = chess.board();
  const current: Record<PieceColor, Record<Exclude<PieceType, 'k'>, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (const row of board) {
    for (const cell of row) {
      if (!cell || cell.type === 'k') continue;
      const t = cell.type as Exclude<PieceType, 'k'>;
      current[cell.color][t] += 1;
      if (cell.color === 'w') whiteMaterial += PIECE_VALUES[t];
      else blackMaterial += PIECE_VALUES[t];
    }
  }

  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

  for (const piece of PIECE_ORDER) {
    const missingBlack = Math.max(0, START_COUNTS[piece] - current.b[piece]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(piece);

    const missingWhite = Math.max(0, START_COUNTS[piece] - current.w[piece]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(piece);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: Math.max(0, whiteMaterial - blackMaterial),
    blackAdvantage: Math.max(0, blackMaterial - whiteMaterial),
  };
}

export function didMoveSacrificePiece(
  afterFen: string,
  toSquare: string,
  moverColor: PieceColor,
): boolean {
  try {
    const chess = new Chess(afterFen);
    const piece = chess.get(toSquare as Square);
    if (!piece || piece.color !== moverColor || piece.type === 'p' || piece.type === 'k') {
      return false;
    }
    const oppColor = moverColor === 'w' ? 'b' : 'w';
    const attackedByOpponent = chess.isAttacked(toSquare as Square, oppColor);
    const defendedByFriendly = chess.isAttacked(toSquare as Square, moverColor);
    // Piece placed on an attacked square without equal/sufficient defense
    return attackedByOpponent && (!defendedByFriendly || PIECE_VALUES[piece.type] >= 5);
  } catch {
    return false;
  }
}

export function uciLineToSan(fen: string, pv: string[], maxPlies = 6): string[] {
  const chess = new Chess(fen);
  const result: string[] = [];
  const limit = Math.min(pv.length, maxPlies);

  for (let i = 0; i < limit; i++) {
    const uci = pv[i];
    if (!uci || uci.length < 4) break;
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promotion = (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? undefined;
    try {
      const moveNumber = chess.moveNumber();
      const turn = chess.turn();
      const m = chess.move({ from, to, promotion });
      if (!m) break;
      if (turn === 'w') {
        result.push(`${moveNumber}. ${m.san}`);
      } else if (i === 0) {
        result.push(`${moveNumber}... ${m.san}`);
      } else {
        result.push(m.san);
      }
    } catch {
      break;
    }
  }
  return result;
}

export function uciMoveToSan(fen: string, uci: string): string {
  if (!uci || uci.length < 4) return '';
  try {
    const chess = new Chess(fen);
    const move = chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? undefined,
    });
    return move ? move.san : '';
  } catch {
    return '';
  }
}

export function normalizeScoreForWhite(
  scoreCp: number | null,
  mate: number | null,
  sideToMove: PieceColor,
): {
  display: string;
  whiteWinPercent: number;
  advantageSide: 'w' | 'b' | 'equal';
} {
  const sign = sideToMove === 'w' ? 1 : -1;

  if (mate !== null) {
    const whiteMate = mate * sign;
    const absMate = Math.abs(whiteMate);
    const display = whiteMate > 0 ? `+M${absMate}` : `-M${absMate}`;
    return {
      display,
      whiteWinPercent: whiteMate > 0 ? 96 : 4,
      advantageSide: whiteMate > 0 ? 'w' : 'b',
    };
  }

  const cp = (scoreCp ?? 0) * sign;
  const pawns = cp / 100;
  const display =
    Math.abs(pawns) < 0.05 ? '0.0' : `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
  // Logistic curve tuned for crisp visual bar representation
  const logistic = 1 / (1 + Math.exp(-0.0038 * cp));
  const whiteWinPercent = Math.max(5, Math.min(95, Math.round(logistic * 100)));

  return {
    display,
    whiteWinPercent,
    advantageSide: cp > 25 ? 'w' : cp < -25 ? 'b' : 'equal',
  };
}

export function formatClockMs(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10000) {
    const secs = clamped / 1000;
    return `0:${secs < 10 ? '0' : ''}${secs.toFixed(1)}`;
  }
  const totalSeconds = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}:${remMins < 10 ? '0' : ''}${remMins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `PAWN-${suffix}`;
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ');
  return cleaned.slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Player';
}

export function calibrationRatingForExperience(
  level: 'beginner' | 'casual' | 'tactician' | 'master',
): number {
  switch (level) {
    case 'beginner':
      return 800;
    case 'casual':
      return 1100;
    case 'tactician':
      return 1450;
    case 'master':
      return 1800;
  }
}

export function eloFromSkillLevel(skillLevel: number): number {
  const clamped = Math.max(0, Math.min(20, Math.round(skillLevel)));
  return Math.round(450 + clamped * 125);
}

export function createCustomBot(skillLevel: number, depth?: number): {
  id: string;
  name: string;
  title: string;
  rating: number;
  skillLevel: number;
  depth: number;
  moveTimeMs: number;
  styleNote: string;
  isCustom: boolean;
} {
  const clampedSkill = Math.max(0, Math.min(20, Math.round(skillLevel)));
  const clampedDepth = Math.max(
    1,
    Math.min(18, Math.round(depth ?? Math.max(2, Math.round(clampedSkill * 0.8)))),
  );
  const rating = eloFromSkillLevel(clampedSkill);
  return {
    id: 'custom-stockfish',
    name: `Stockfish (${rating})`,
    title: `Your Custom Opponent · Lvl ${clampedSkill}`,
    rating,
    skillLevel: clampedSkill,
    depth: clampedDepth,
    moveTimeMs: Math.min(1200, 260 + clampedDepth * 55),
    styleNote: `Set the engine to Skill ${clampedSkill}/20 and depth ${clampedDepth}. You choose the chaos level.`,
    isCustom: true,
  };
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, BLUEPRINT_LIMITS.CODE_MAX);
}

export function isValidRoomCode(code: string): boolean {
  return (
    code.length >= BLUEPRINT_LIMITS.CODE_MIN &&
    code.length <= BLUEPRINT_LIMITS.CODE_MAX &&
    BLUEPRINT_LIMITS.CODE_REGEX.test(code)
  );
}

export function getKingSquareInCheck(fen: string): Square | null {
  const chess = new Chess(fen);
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece && piece.type === ('k' as PieceSymbol) && piece.color === turn) {
        return piece.square;
      }
    }
  }
  return null;
}

export function isPromotionMove(fen: string, from: string, to: string): boolean {
  const targets = getLegalTargetsForSquare(fen, from);
  return targets.some((t) => t.to === to && t.isPromotion);
}

export function getBoardMatrix(fen: string, flipped: boolean) {
  const chess = new Chess(fen);
  const board = chess.board();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const rows: {
    square: Square;
    file: string;
    rank: number;
    isLight: boolean;
    piece: { type: PieceType; color: PieceColor } | null;
  }[][] = [];

  for (let visualRow = 0; visualRow < 8; visualRow++) {
    const r = flipped ? 7 - visualRow : visualRow;
    const rank = 8 - r;
    const rowItems: (typeof rows)[number] = [];
    for (let visualCol = 0; visualCol < 8; visualCol++) {
      const c = flipped ? 7 - visualCol : visualCol;
      const file = files[c];
      const square = `${file}${rank}` as Square;
      const cell = board[r][c];
      rowItems.push({
        square,
        file,
        rank,
        isLight: (r + c) % 2 === 0,
        piece: cell ? { type: cell.type as PieceType, color: cell.color as PieceColor } : null,
      });
    }
    rows.push(rowItems);
  }
  return rows;
}
