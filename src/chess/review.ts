import type {
  GameReviewCounts,
  GameReviewSummary,
  MoveClassification,
  MoveRecord,
  MoveReviewData,
  PieceColor,
} from './types';

export interface ClassificationMeta {
  id: MoveClassification;
  symbol: string;
  label: string;
  bgHex: string;
  textHex: string;
}

export const CLASSIFICATION_META: Record<MoveClassification, ClassificationMeta> = {
  brilliant: {
    id: 'brilliant',
    symbol: '!!',
    label: 'Brilliant',
    bgHex: '#06B6D4',
    textHex: '#FFFFFF',
  },
  great: {
    id: 'great',
    symbol: '!',
    label: 'Great',
    bgHex: '#3B82F6',
    textHex: '#FFFFFF',
  },
  best: {
    id: 'best',
    symbol: '★',
    label: 'Best',
    bgHex: '#16A34A',
    textHex: '#FFFFFF',
  },
  excellent: {
    id: 'excellent',
    symbol: '✓',
    label: 'Excellent',
    bgHex: '#22C55E',
    textHex: '#FFFFFF',
  },
  good: {
    id: 'good',
    symbol: '•',
    label: 'Good',
    bgHex: '#65A30D',
    textHex: '#FFFFFF',
  },
  inaccuracy: {
    id: 'inaccuracy',
    symbol: '?!',
    label: 'Inaccuracy',
    bgHex: '#F59E0B',
    textHex: '#111111',
  },
  mistake: {
    id: 'mistake',
    symbol: '?',
    label: 'Mistake',
    bgHex: '#F97316',
    textHex: '#111111',
  },
  blunder: {
    id: 'blunder',
    symbol: '??',
    label: 'Blunder',
    bgHex: '#EF4444',
    textHex: '#FFFFFF',
  },
};

export function getClassificationMeta(classification: MoveClassification): ClassificationMeta {
  return CLASSIFICATION_META[classification];
}

export function engineScoreToWhiteCp(
  scoreCp: number | null,
  mate: number | null,
  sideToMove: PieceColor,
): number {
  const sign = sideToMove === 'w' ? 1 : -1;
  if (mate !== null) {
    const whiteMate = mate * sign;
    const mag = Math.max(1500, 10000 - Math.abs(whiteMate) * 120);
    return whiteMate > 0 ? mag : -mag;
  }
  return Math.max(-10000, Math.min(10000, (scoreCp ?? 0) * sign));
}

export function computeWinProbability(whiteCp: number, moverColor: PieceColor): number {
  const moverCp = moverColor === 'w' ? whiteCp : -whiteCp;
  const clamped = Math.max(-3000, Math.min(3000, moverCp));
  return 1 / (1 + Math.exp(-0.00368 * clamped));
}

export function computeMoveAccuracy(epLoss: number): number {
  const loss = Math.max(0, epLoss);
  const raw = 103.1668 * Math.exp(-4.354 * loss) - 3.1669;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function generateCoachFeedback(params: {
  classification: MoveClassification;
  playedSan: string;
  bestMoveSan: string;
  evalAfterCp: number;
  moverColor: PieceColor;
}): string {
  const { classification, playedSan, bestMoveSan, evalAfterCp, moverColor } = params;
  const moverAhead = (moverColor === 'w' ? evalAfterCp : -evalAfterCp) > 80;
  const altHint =
    bestMoveSan && bestMoveSan !== playedSan ? ` Best was ${bestMoveSan}.` : '';

  switch (classification) {
    case 'brilliant':
      return `${playedSan} is brilliant! A bold sacrifice that gives your position some serious main-character energy.`;
    case 'great':
      return `${playedSan} is a great move! You spotted an important turning point. The board approves.`;
    case 'best':
      return `${playedSan} is the engine's best move. Maximum control, minimum drama.`;
    case 'excellent':
      return `${playedSan} is excellent—almost exactly what Stockfish had in mind. Great minds think alike.`;
    case 'good':
      return moverAhead
        ? `${playedSan} is a good, solid move that keeps your position in the game.`
        : `${playedSan} is a steady move. Best was ${bestMoveSan}, but this keeps things playable.`;
    case 'inaccuracy':
      return `${playedSan} is an Inaccuracy—lets a bit of tension slip.${altHint}`;
    case 'mistake':
      return `${playedSan} is a Mistake—gives up key ground or misses a cleaner continuation.${altHint}`;
    case 'blunder':
      return `${playedSan} is a Blunder—drops major material or opens a decisive tactic.${altHint}`;
  }
}

export function classifyChessMove(params: {
  playedUci: string;
  playedSan: string;
  moverColor: PieceColor;
  evalBeforeCp: number;
  evalAfterCp: number;
  bestMoveUci: string;
  bestMoveSan: string;
  isSacrifice?: boolean;
}): MoveReviewData {
  const {
    playedUci,
    playedSan,
    moverColor,
    evalBeforeCp,
    evalAfterCp,
    bestMoveUci,
    bestMoveSan,
    isSacrifice = false,
  } = params;

  const wpBefore = computeWinProbability(evalBeforeCp, moverColor);
  const wpAfter = computeWinProbability(evalAfterCp, moverColor);
  const epLoss = Math.max(0, wpBefore - wpAfter);
  const accuracy = computeMoveAccuracy(epLoss);

  const isTopMove =
    Boolean(bestMoveUci) &&
    playedUci.slice(0, 4).toLowerCase() === bestMoveUci.slice(0, 4).toLowerCase();

  const moverCpAfter = moverColor === 'w' ? evalAfterCp : -evalAfterCp;
  const moverCpBefore = moverColor === 'w' ? evalBeforeCp : -evalBeforeCp;

  let classification: MoveClassification;
  if (isSacrifice && epLoss <= 0.03 && moverCpAfter >= -40) {
    classification = 'brilliant';
  } else if (isTopMove && moverCpBefore <= 40 && moverCpAfter >= 150) {
    classification = 'great';
  } else if (isTopMove || epLoss <= 0.015) {
    classification = 'best';
  } else if (epLoss <= 0.035) {
    classification = 'excellent';
  } else if (epLoss <= 0.075) {
    classification = 'good';
  } else if (epLoss <= 0.14) {
    classification = 'inaccuracy';
  } else if (epLoss <= 0.25) {
    classification = 'mistake';
  } else {
    classification = 'blunder';
  }

  return {
    classification,
    accuracy,
    evalBeforeCp,
    evalAfterCp,
    wpBefore,
    wpAfter,
    bestMoveUci,
    bestMoveSan,
    coachNote: generateCoachFeedback({
      classification,
      playedSan,
      bestMoveSan,
      evalAfterCp,
      moverColor,
    }),
  };
}

function emptyCounts(): GameReviewCounts {
  return {
    brilliant: 0,
    great: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

export function computeReviewSummary(moves: MoveRecord[]): GameReviewSummary {
  const whiteCounts = emptyCounts();
  const blackCounts = emptyCounts();
  let whiteAccSum = 0;
  let whiteAccN = 0;
  let blackAccSum = 0;
  let blackAccN = 0;
  const evalSeriesCp: number[] = [20];

  for (const m of moves) {
    if (!m.review) continue;
    evalSeriesCp.push(m.review.evalAfterCp);
    if (m.color === 'w') {
      whiteCounts[m.review.classification] += 1;
      whiteAccSum += m.review.accuracy;
      whiteAccN += 1;
    } else {
      blackCounts[m.review.classification] += 1;
      blackAccSum += m.review.accuracy;
      blackAccN += 1;
    }
  }

  return {
    whiteAccuracy: whiteAccN > 0 ? Math.round(whiteAccSum / whiteAccN) : 0,
    blackAccuracy: blackAccN > 0 ? Math.round(blackAccSum / blackAccN) : 0,
    whiteCounts,
    blackCounts,
    evalSeriesCp,
  };
}
