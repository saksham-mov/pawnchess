import { AlertTriangle, Sparkles } from 'lucide-react';
import { CLASSIFICATION_META, computeReviewSummary } from '../chess/review';
import type { MoveClassification, MoveRecord } from '../chess/types';

interface GameReviewPanelProps {
  moves: MoveRecord[];
  viewPly: number;
  reviewRunning: boolean;
  reviewProgress: { done: number; total: number };
  onJumpToPly: (ply: number) => void;
  onStartReview: () => void;
  onPlayBestMove?: (uci: string) => void;
}

const DISPLAY_BADGE_TYPES: MoveClassification[] = [
  'brilliant',
  'great',
  'best',
  'inaccuracy',
  'mistake',
  'blunder',
];

export function GameReviewPanel({
  moves,
  viewPly,
  reviewRunning,
  reviewProgress,
  onJumpToPly,
  onStartReview,
  onPlayBestMove,
}: GameReviewPanelProps) {
  const reviewedCount = moves.filter((m) => Boolean(m.review)).length;
  const hasReviewData = reviewedCount > 0;
  const summary = hasReviewData ? computeReviewSummary(moves) : null;
  const currentMove = viewPly > 0 ? moves[viewPly - 1] : null;
  const currentReview = currentMove?.review;

  const findNextMistakePly = () => {
    const startIdx = Math.max(0, viewPly);
    const after = moves.find(
      (m, idx) =>
        idx >= startIdx &&
        (m.review?.classification === 'mistake' ||
          m.review?.classification === 'blunder' ||
          m.review?.classification === 'inaccuracy'),
    );
    if (after) {
      onJumpToPly(after.ply);
      return;
    }
    const wrapped = moves.find(
      (m) =>
        m.review?.classification === 'mistake' ||
        m.review?.classification === 'blunder' ||
        m.review?.classification === 'inaccuracy',
    );
    if (wrapped) onJumpToPly(wrapped.ply);
  };

  if (moves.length === 0) return null;

  return (
    <div
      className="px-4 py-3 border-b border-zinc-200 dark:border-[#22222A] bg-zinc-50 dark:bg-[#101014] space-y-3"
      data-testid="game-review-panel"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-[#F97316]" />
          <span className="text-xs font-bold text-zinc-900 dark:text-white">
            Game Replay &amp; Review
          </span>
          {reviewRunning && (
            <span className="text-[11px] font-mono text-[#F97316] tabular-nums">
              {reviewProgress.done}/{reviewProgress.total}
            </span>
          )}
        </div>

        {!reviewRunning && (
          <button
            type="button"
            onClick={onStartReview}
            className="px-2.5 py-1 rounded-md bg-[#F97316] text-black text-[11px] font-bold hover:bg-[#FB923C] transition-colors cursor-pointer"
          >
            {hasReviewData && reviewedCount === moves.length
              ? 'Review Again'
              : 'Review This Game'}
          </button>
        )}
      </div>

      {reviewRunning && (
        <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-[#22222C] overflow-hidden">
          <div
            className="h-full bg-[#F97316] transition-all duration-200"
            style={{
              width: `${
                reviewProgress.total > 0
                  ? Math.round((reviewProgress.done / reviewProgress.total) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
      )}

      {summary && (
        <>
          {/* White vs Black Accuracy Scores */}
          <div className="grid grid-cols-2 gap-2">
            <div className="px-3 py-2 rounded-lg bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#26262F] flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
                White Accuracy
              </span>
              <span className="font-mono text-sm font-bold text-zinc-900 dark:text-white tabular-nums">
                {summary.whiteAccuracy}%
              </span>
            </div>
            <div className="px-3 py-2 rounded-lg bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#26262F] flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-[#A1A1AA]">
                Black Accuracy
              </span>
              <span className="font-mono text-sm font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                {summary.blackAccuracy}%
              </span>
            </div>
          </div>

          {/* Interactive Eval Advantage Sparkline */}
          {summary.evalSeriesCp.length > 2 && (
            <div className="p-2 rounded-lg bg-white border border-zinc-200 dark:bg-[#141419] dark:border-[#24242C]">
              <svg
                viewBox="0 0 240 44"
                className="w-full h-11 overflow-visible"
                aria-label="Evaluation advantage chart"
              >
                <line
                  x1="0"
                  y1="22"
                  x2="240"
                  y2="22"
                  stroke="currentColor"
                  className="text-zinc-300 dark:text-[#2E2E38]"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <polyline
                  fill="none"
                  stroke="#F97316"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  points={summary.evalSeriesCp
                    .map((cp, idx) => {
                      const x =
                        (idx / Math.max(1, summary.evalSeriesCp.length - 1)) * 240;
                      const clamped = Math.max(-700, Math.min(700, cp));
                      const y = 22 - (clamped / 700) * 18;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
                {viewPly > 0 && viewPly < summary.evalSeriesCp.length && (
                  <circle
                    cx={
                      (viewPly / Math.max(1, summary.evalSeriesCp.length - 1)) *
                      240
                    }
                    cy={
                      22 -
                      (Math.max(
                        -700,
                        Math.min(700, summary.evalSeriesCp[viewPly]),
                      ) /
                        700) *
                        18
                    }
                    r="3.5"
                    fill="#F97316"
                  />
                )}
              </svg>
            </div>
          )}

          {/* Classification Counts */}
          <div className="grid grid-cols-3 gap-1.5">
            {DISPLAY_BADGE_TYPES.map((type) => {
              const meta = CLASSIFICATION_META[type];
              const total =
                summary.whiteCounts[type] + summary.blackCounts[type];
              return (
                <div
                  key={type}
                  className="px-2 py-1 rounded-md bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#25252E] flex items-center justify-between gap-1 text-[11px]"
                >
                  <span className="inline-flex items-center gap-1 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[9px] font-bold shrink-0"
                      style={{
                        backgroundColor: meta.bgHex,
                        color: meta.textHex,
                      }}
                    >
                      {meta.symbol}
                    </span>
                    <span className="truncate text-zinc-600 dark:text-[#A1A1AA]">
                      {meta.label}
                    </span>
                  </span>
                  <span className="font-mono font-bold text-zinc-900 dark:text-white tabular-nums">
                    {total}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Selected Move Review Feedback */}
      {currentMove && currentReview && (
        <div className="p-2.5 rounded-xl bg-white border border-zinc-200 dark:bg-[#17171D] dark:border-[#2B2B36] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] font-bold shrink-0"
                style={{
                  backgroundColor:
                    CLASSIFICATION_META[currentReview.classification].bgHex,
                  color: CLASSIFICATION_META[currentReview.classification].textHex,
                }}
              >
                {CLASSIFICATION_META[currentReview.classification].symbol}
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                {currentMove.san} is{' '}
                {CLASSIFICATION_META[currentReview.classification].label}
              </span>
            </div>

            {currentReview.bestMoveUci &&
              currentReview.bestMoveSan &&
              currentReview.bestMoveSan !== currentMove.san &&
              onPlayBestMove && (
                <button
                  type="button"
                  onClick={() => onPlayBestMove(currentReview.bestMoveUci)}
                  className="text-[11px] font-semibold text-[#EA580C] dark:text-[#FB923C] hover:underline shrink-0 cursor-pointer"
                >
                  Best move: {currentReview.bestMoveSan}
                </button>
              )}
          </div>

          <p className="text-xs text-zinc-600 dark:text-[#B4B4BE] leading-snug">
            {currentReview.coachNote}
          </p>

          {(summary?.whiteCounts.mistake || 0) +
            (summary?.whiteCounts.blunder || 0) +
            (summary?.blackCounts.mistake || 0) +
            (summary?.blackCounts.blunder || 0) >
            0 && (
            <button
              type="button"
              onClick={findNextMistakePly}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-[#8E8E98] dark:hover:text-white cursor-pointer"
            >
              <AlertTriangle className="w-3 h-3 text-[#F97316]" />
              Next key moment →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
