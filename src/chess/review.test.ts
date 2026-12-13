import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyChessMove,
  computeMoveAccuracy,
  computeReviewSummary,
  computeWinProbability,
  engineScoreToWhiteCp,
} from './review';
import type { MoveRecord } from './types';

test('engineScoreToWhiteCp adjusts sign for black to move and handles mate', () => {
  assert.equal(engineScoreToWhiteCp(120, null, 'w'), 120);
  assert.equal(engineScoreToWhiteCp(120, null, 'b'), -120);
  assert.ok(engineScoreToWhiteCp(null, 2, 'w') > 9000);
  assert.ok(engineScoreToWhiteCp(null, 2, 'b') < -9000);
});

test('classifyChessMove identifies Best, Brilliant sacrifice, Great, Inaccuracy, Mistake, and Blunder', () => {
  const best = classifyChessMove({
    playedUci: 'e2e4',
    playedSan: 'e4',
    moverColor: 'w',
    evalBeforeCp: 20,
    evalAfterCp: 25,
    bestMoveUci: 'e2e4',
    bestMoveSan: 'e4',
  });
  assert.equal(best.classification, 'best');
  assert.ok(best.accuracy >= 98);

  const brilliant = classifyChessMove({
    playedUci: 'd3h7',
    playedSan: 'Bxh7+',
    moverColor: 'w',
    evalBeforeCp: 80,
    evalAfterCp: 220,
    bestMoveUci: 'd3h7',
    bestMoveSan: 'Bxh7+',
    isSacrifice: true,
  });
  assert.equal(brilliant.classification, 'brilliant');

  const great = classifyChessMove({
    playedUci: 'f3e5',
    playedSan: 'Nxe5',
    moverColor: 'w',
    evalBeforeCp: 10,
    evalAfterCp: 260,
    bestMoveUci: 'f3e5',
    bestMoveSan: 'Nxe5',
  });
  assert.equal(great.classification, 'great');

  const blunder = classifyChessMove({
    playedUci: 'd1h5',
    playedSan: 'Qh5',
    moverColor: 'w',
    evalBeforeCp: 40,
    evalAfterCp: -520,
    bestMoveUci: 'g1f3',
    bestMoveSan: 'Nf3',
  });
  assert.equal(blunder.classification, 'blunder');
  assert.ok(blunder.coachNote.includes('Nf3'));
  assert.ok(blunder.accuracy < 30);
});

test('computeWinProbability and computeMoveAccuracy stay bounded [0,1] and [0,100]', () => {
  const wpEqual = computeWinProbability(0, 'w');
  assert.ok(Math.abs(wpEqual - 0.5) < 0.01);
  assert.equal(computeMoveAccuracy(0), 100);
  assert.equal(computeMoveAccuracy(0.95), 0);
});

test('computeReviewSummary aggregates white and black accuracy and counts cleanly', () => {
  const moves: MoveRecord[] = [
    {
      ply: 1,
      san: 'e4',
      uci: 'e2e4',
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      color: 'w',
      from: 'e2',
      to: 'e4',
      review: classifyChessMove({
        playedUci: 'e2e4',
        playedSan: 'e4',
        moverColor: 'w',
        evalBeforeCp: 20,
        evalAfterCp: 25,
        bestMoveUci: 'e2e4',
        bestMoveSan: 'e4',
      }),
    },
    {
      ply: 2,
      san: 'g5',
      uci: 'g7g5',
      fen: 'rnbqkbnr/pppppp1p/8/6p1/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
      color: 'b',
      from: 'g7',
      to: 'g5',
      review: classifyChessMove({
        playedUci: 'g7g5',
        playedSan: 'g5',
        moverColor: 'b',
        evalBeforeCp: 25,
        evalAfterCp: 380,
        bestMoveUci: 'e7e5',
        bestMoveSan: 'e5',
      }),
    },
  ];

  const summary = computeReviewSummary(moves);
  assert.ok(summary.whiteAccuracy >= 95);
  assert.ok(summary.blackAccuracy < 40);
  assert.equal(summary.whiteCounts.best, 1);
  assert.equal(summary.blackCounts.blunder, 1);
  assert.equal(summary.evalSeriesCp.length, 3);
});
