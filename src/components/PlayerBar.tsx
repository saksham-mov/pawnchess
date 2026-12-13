import { Bot, GraduationCap } from 'lucide-react';
import { PlayerAvatar } from '../chess/avatars';
import { formatClockMs } from '../chess/engine';
import { ChessPieceSvg } from '../chess/pieces';
import type { PieceColor, PieceType } from '../chess/types';

interface PlayerBarProps {
  name: string;
  subtitle?: string;
  color: PieceColor;
  isActiveTurn: boolean;
  isBot?: boolean;
  isCoach?: boolean;
  isThinking?: boolean;
  timeMs: number | null;
  isUntimed: boolean;
  capturedPieces: PieceType[];
  materialAdvantage: number;
  photoURL?: string;
}

export function PlayerBar({
  name,
  subtitle,
  color,
  isActiveTurn,
  isBot = false,
  isCoach = false,
  isThinking = false,
  timeMs,
  isUntimed,
  capturedPieces,
  materialAdvantage,
  photoURL,
}: PlayerBarProps) {
  const isLowTime = timeMs !== null && !isUntimed && timeMs <= 20000;
  const capturedPieceColor: PieceColor = color === 'w' ? 'b' : 'w';

  return (
    <div
      className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border transition-colors ${
        isActiveTurn
          ? 'bg-orange-50/70 border-[#F97316]/80 dark:bg-[#17171C] dark:border-[#F97316]/70'
          : 'bg-white border-zinc-200 dark:bg-[#121216] dark:border-[#24242C]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isCoach ? (
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-[#F97316]/15 border border-[#F97316]/40 text-[#F97316]">
            <GraduationCap className="w-4 h-4" />
          </div>
        ) : isBot ? (
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              color === 'w'
                ? 'bg-[#EAE2D6] text-[#141418] border-[#D4C8B8]'
                : 'bg-zinc-900 text-white border-zinc-700 dark:bg-[#202028] dark:border-[#32323D]'
            }`}
          >
            <Bot className="w-4 h-4" />
          </div>
        ) : (
          <PlayerAvatar avatarValue={photoURL} displayName={name} size="sm" />
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
              {name}
            </span>
            {subtitle && (
              <span className="text-xs text-zinc-500 dark:text-[#8E8E98] truncate hidden sm:inline">
                · {subtitle}
              </span>
            )}
            {isActiveTurn && (
              <span className="text-[11px] font-medium text-[#EA580C] dark:text-[#FB923C] whitespace-nowrap shrink-0">
                {isThinking ? 'Thinking...' : 'Your move'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 min-h-[16px]">
            {capturedPieces.slice(0, 12).map((piece, idx) => (
              <div key={`${piece}-${idx}`} className="w-3.5 h-3.5 -ml-0.5 first:ml-0">
                <ChessPieceSvg type={piece} color={capturedPieceColor} />
              </div>
            ))}
            {materialAdvantage > 0 && (
              <span className="text-[11px] font-mono font-semibold text-zinc-600 dark:text-[#A1A1AA] ml-1 tabular-nums">
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {!isUntimed && timeMs !== null ? (
        <div
          className={`px-2.5 py-1 rounded-md font-mono text-base font-bold tabular-nums shrink-0 border ${
            isActiveTurn
              ? isLowTime
                ? 'bg-red-100 text-red-700 border-red-300 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5] dark:border-[#EF4444]/50'
                : 'bg-orange-100 text-[#EA580C] border-orange-300 dark:bg-[#F97316]/15 dark:text-[#FB923C] dark:border-[#F97316]/40'
              : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-[#191920] dark:text-[#9A9AA6] dark:border-[#282832]'
          }`}
        >
          {formatClockMs(timeMs)}
        </div>
      ) : (
        <span className="text-xs font-mono text-zinc-500 dark:text-[#71717A] shrink-0">
          {color === 'w' ? 'White' : 'Black'}
        </span>
      )}
    </div>
  );
}
