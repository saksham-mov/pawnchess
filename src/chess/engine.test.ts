import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_FEN,
  applyChessMove,
  calibrationRatingForExperience,
  computeCapturedAndMaterial,
  createCustomBot,
  eloFromSkillLevel,
  formatClockMs,
  getKingSquareInCheck,
  getLegalTargetsForSquare,
  isPromotionMove,
  isValidRoomCode,
  loadGameFromPgnOrFen,
  normalizeRoomCode,
  normalizeScoreForWhite,
  parseMovesTextToHistory,
  uciLineToSan,
} from './engine';
import { parseBestMoveLine, parseUciInfoLine } from './stockfishParser';

test('opening move e2->e4 updates FEN, SAN, turn, and legal targets', () => {
  const targets = getLegalTargetsForSquare(INITIAL_FEN, 'e2');
  assert.equal(targets.some((t) => t.to === 'e4'), true);

  const res = applyChessMove(INITIAL_FEN, 'e2', 'e4');
  assert.ok(res);
  assert.equal(res.san, 'e4');
  assert.equal(res.uci, 'e2e4');
  assert.equal(res.turn, 'b');
  assert.equal(res.isGameOver, false);
});

test('fools mate triggers checkmate with black winner', () => {
  let fen = INITIAL_FEN;
  const moves: [string, string][] = [
    ['f2', 'f3'],
    ['e7', 'e5'],
    ['g2', 'g4'],
    ['d8', 'h4'],
  ];
  let lastResult = null;
  for (const [from, to] of moves) {
    lastResult = applyChessMove(fen, from, to);
    assert.ok(lastResult);
    fen = lastResult.nextFen;
  }
  assert.ok(lastResult);
  assert.equal(lastResult.isGameOver, true);
  assert.equal(lastResult.winner, 'b');
  assert.equal(lastResult.resultReason, 'checkmate');
  assert.equal(getKingSquareInCheck(fen), 'e1');
});

test('promotion detection and custom knight promotion with check work', () => {
  const promoFen = '8/P1k5/8/8/8/8/8/4K3 w - - 0 1';
  assert.equal(isPromotionMove(promoFen, 'a7', 'a8'), true);
  const res = applyChessMove(promoFen, 'a7', 'a8', 'n');
  assert.ok(res);
  assert.equal(res.san, 'a8=N+');
  assert.equal(res.uci, 'a7a8n');
  assert.equal(res.isCheck, true);
});

test('captured material calculation tracks advantage accurately', () => {
  const fen = 'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/R1BQKBNR w KQkq - 0 1';
  const summary = computeCapturedAndMaterial(fen);
  assert.deepEqual(summary.capturedByWhite, ['q']);
  assert.deepEqual(summary.capturedByBlack, ['n']);
  assert.equal(summary.whiteAdvantage, 6);
  assert.equal(summary.blackAdvantage, 0);
});

test('Stockfish UCI PV converts cleanly to SAN notation', () => {
  const san = uciLineToSan(INITIAL_FEN, ['e2e4', 'e7e5', 'g1f3', 'b8c6']);
  assert.deepEqual(san, ['1. e4', 'e5', '2. Nf3', 'Nc6']);
});

test('Stockfish UCI info and bestmove lines parse accurately', () => {
  const info = parseUciInfoLine(
    'info depth 14 seldepth 19 multipv 1 score cp 34 nodes 12450 pv e2e4 e7e5 g1f3',
    INITIAL_FEN,
  );
  assert.ok(info);
  assert.equal(info.depth, 14);
  assert.equal(info.multipv, 1);
  assert.equal(info.scoreCp, 34);
  assert.equal(info.bestMoveUci, 'e2e4');
  assert.deepEqual(info.sanLine, ['1. e4', 'e5', '2. Nf3']);

  assert.equal(parseBestMoveLine('bestmove e2e4 ponder e7e5'), 'e2e4');
  assert.equal(parseBestMoveLine('bestmove (none)'), null);
});

test('score normalization adjusts sign for Black to move and handles mate', () => {
  const blackAhead = normalizeScoreForWhite(150, null, 'b');
  assert.equal(blackAhead.display, '-1.5');
  assert.equal(blackAhead.advantageSide, 'b');

  const whiteMate = normalizeScoreForWhite(null, 3, 'w');
  assert.equal(whiteMate.display, '+M3');
  assert.equal(whiteMate.whiteWinPercent, 96);
});

test('clock formatting renders minutes and tenths below 10s', () => {
  assert.equal(formatClockMs(180000), '3:00');
  assert.equal(formatClockMs(9400), '0:09.4');
  assert.equal(formatClockMs(0), '0:00.0');
});

test('PGN/FEN loader and movesText parser reconstruct move history', () => {
  const loaded = loadGameFromPgnOrFen('1. e4 e5 2. Nf3 Nc6');
  assert.equal(loaded.ok, true);
  assert.equal(loaded.moves.length, 4);
  assert.equal(loaded.moves[2].san, 'Nf3');

  const parsed = parseMovesTextToHistory('e4 c5 Nf3 d6');
  assert.equal(parsed.length, 4);
  assert.equal(parsed[1].uci, 'c7c5');
});

test('room code normalization and validation enforce blueprint pattern', () => {
  assert.equal(normalizeRoomCode(' pawn-7k2m '), 'PAWN-7K2M');
  assert.equal(isValidRoomCode('PAWN-7K2M'), true);
  assert.equal(isValidRoomCode('ab'), false);
  assert.equal(isValidRoomCode('PAWN_123'), false);
});

test('onboarding calibration ratings and custom Stockfish bots clamp cleanly', () => {
  assert.equal(calibrationRatingForExperience('beginner'), 800);
  assert.equal(calibrationRatingForExperience('casual'), 1100);
  assert.equal(calibrationRatingForExperience('tactician'), 1450);
  assert.equal(calibrationRatingForExperience('master'), 1800);

  assert.equal(eloFromSkillLevel(-5), 450);
  assert.equal(eloFromSkillLevel(0), 450);
  assert.equal(eloFromSkillLevel(20), 2950);
  assert.equal(eloFromSkillLevel(99), 2950);

  const customBot = createCustomBot(12, 10);
  assert.equal(customBot.id, 'custom-stockfish');
  assert.equal(customBot.skillLevel, 12);
  assert.equal(customBot.depth, 10);
  assert.equal(customBot.rating, eloFromSkillLevel(12));
  assert.equal(customBot.isCustom, true);

  const clampedBot = createCustomBot(35, 0);
  assert.equal(clampedBot.skillLevel, 20);
  assert.equal(clampedBot.depth, 1);
});

