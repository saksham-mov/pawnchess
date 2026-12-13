import { normalizeScoreForWhite } from '../chess/engine';
import type { PieceColor } from '../chess/types';

interface EvalBarProps {
  scoreCp: number | null;
  mate: number | null;
  sideToMove: PieceColor;
  flipped: boolean;
  active: boolean;
}

export function EvalBar({ scoreCp, mate, sideToMove, flipped, active }: EvalBarProps) {
  const { display, whiteWinPercent, advantageSide } = active
    ? normalizeScoreForWhite(scoreCp, mate, sideToMove)
    : { display: '0.0', whiteWinPercent: 50, advantageSide: 'equal' as const };

  // When unflipped, White is at bottom so white bar grows upward from bottom.
  // When flipped, Black is at bottom so white bar is at top.
  const whiteHeight = `${whiteWinPercent}%`;
  const showAtTop = flipped
    ? advantageSide === 'w' || advantageSide === 'equal'
    : advantageSide === 'b';

  return (
    <div
      className="relative w-7 sm:w-8 h-full rounded-md overflow-hidden border border-zinc-300 dark:border-[#26262E] bg-[#18181E] flex flex-col justify-between select-none shrink-0"
      aria-label={`Engine evaluation ${display}`}
      data-testid="eval-bar"
    >
      {flipped ? (
        <>
          <div
            className="w-full bg-[#EFEAE2] transition-[height] duration-300 ease-out"
            style={{ height: whiteHeight }}
          />
          <div className="w-full flex-1 bg-[#18181E]" />
        </>
      ) : (
        <>
          <div className="w-full flex-1 bg-[#18181E]" />
          <div
            className="w-full bg-[#EFEAE2] transition-[height] duration-300 ease-out"
            style={{ height: whiteHeight }}
          />
        </>
      )}

      {/* Advantage Accent Divider */}
      <div
        className="pointer-events-none absolute left-0 right-0 h-[2px] bg-[#F97316] transition-all duration-300"
        style={{
          top: flipped ? `${whiteWinPercent}%` : `${100 - whiteWinPercent}%`,
        }}
      />

      <span
        className={`pointer-events-none absolute left-0 right-0 text-center font-mono text-[10px] font-bold leading-none py-1.5 ${
          showAtTop ? 'top-0' : 'bottom-0'
        } ${
          (flipped && showAtTop) || (!flipped && !showAtTop)
            ? 'text-[#121216]'
            : 'text-[#F5F5F7]'
        }`}
      >
        {active ? display : '—'}
      </span>
    </div>
  );
}
