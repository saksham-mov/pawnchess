import { Cpu, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import type { GameMode, GameReviewSummary } from '../chess/types';

interface GameOverModalProps {
  open: boolean;
  winner: 'w' | 'b' | 'draw' | '';
  reason: string;
  moveCount: number;
  mode: GameMode;
  whiteName: string;
  blackName: string;
  reviewRunning: boolean;
  reviewSummary: GameReviewSummary | null;
  onPlayAgain: () => void;
  onReviewGame: () => void;
  onAnalyzeGame: () => void;
  onDismiss: () => void;
}

export function GameOverModal({
  open,
  winner,
  reason,
  moveCount,
  mode,
  whiteName,
  blackName,
  reviewRunning,
  reviewSummary,
  onPlayAgain,
  onReviewGame,
  onAnalyzeGame,
  onDismiss,
}: GameOverModalProps) {
  if (!open) return null;

  const title =
    winner === 'draw'
      ? "It's a Draw!"
      : winner === 'w'
        ? `${whiteName} Wins!`
        : `${blackName} Wins!`;
  const reasonLabel: Record<string, string> = {
    checkmate: 'Checkmate',
    stalemate: 'Stalemate',
    'threefold repetition': 'Threefold repetition',
    'insufficient material': 'Insufficient material',
    '50-move rule': '50-move rule',
    resignation: 'Resignation',
    'draw by agreement': 'Draw by agreement',
    'time expired': 'Time expired',
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-sm bg-white dark:bg-[#141419] border border-zinc-200 dark:border-[#2C2C36] rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F97316]/15 border border-[#F97316]/40 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-[#F97316]" />
            </div>
            <div>
              <h2
                id="gameover-title"
                className="font-display text-xl font-bold text-zinc-900 dark:text-white"
              >
                {title}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#A1A1AA] capitalize">
                {reason ? reasonLabel[reason.toLowerCase()] || reason : 'Game complete'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close match summary"
            onClick={onDismiss}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 dark:text-[#8E8E98] dark:hover:text-white dark:hover:bg-[#1E1E26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-[#101014] dark:border-[#22222A]">
            <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
              Moves Played
            </div>
            <div className="font-mono text-lg font-bold text-zinc-900 dark:text-white tabular-nums">
              {Math.ceil(moveCount / 2)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-[#101014] dark:border-[#22222A]">
            <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
              Mode
            </div>
            <div className="font-display text-sm font-semibold text-[#EA580C] dark:text-[#FB923C] mt-1 capitalize">
              {mode === 'coach'
                ? 'Play Coach'
                : mode === 'ai'
                  ? 'Stockfish AI'
                  : mode === 'friend'
                    ? 'Friend Match'
                    : 'Pass & Play'}
            </div>
          </div>
        </div>

        {/* Instant Post-Game Accuracy Preview */}
        {reviewSummary && (
          <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-[#101014] dark:border-[#24242C] grid grid-cols-2 gap-2">
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                White Accuracy
              </div>
              <div className="font-mono text-base font-bold text-zinc-900 dark:text-white tabular-nums">
                {reviewSummary.whiteAccuracy}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                Black Accuracy
              </div>
              <div className="font-mono text-base font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                {reviewSummary.blackAccuracy}%
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={onReviewGame}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] text-black text-sm font-bold hover:bg-[#FB923C] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {reviewRunning
              ? 'Reviewing the game...'
              : reviewSummary
                ? 'Open Game Review'
                : 'Review Game with Stockfish'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1C1C24] dark:border-[#2C2C36] dark:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onAnalyzeGame}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-900 hover:border-[#F97316]/60 dark:bg-[#1C1C24] dark:border-[#2C2C36] dark:text-white transition-colors cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5 text-[#F97316]" />
              Open Analysis Lab
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
