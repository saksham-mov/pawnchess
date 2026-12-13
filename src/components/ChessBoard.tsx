import { useState, type DragEvent } from 'react';
import type { Square } from 'chess.js';
import {
  getBoardMatrix,
  getKingSquareInCheck,
  getLegalTargetsForSquare,
  isPromotionMove,
} from '../chess/engine';
import { ChessPieceSvg } from '../chess/pieces';
import { CLASSIFICATION_META } from '../chess/review';
import type { BoardTheme, MoveClassification, PieceColor } from '../chess/types';

interface ChessBoardProps {
  fen: string;
  flipped: boolean;
  theme: BoardTheme;
  interactive: boolean;
  allowedColor?: PieceColor | 'both';
  lastMove?: string;
  moveBadge?: MoveClassification | null;
  hintArrowUci?: string | null;
  onMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => void;
}

function squareToCoords(square: string, flipped: boolean): { x: number; y: number } {
  const fileIndex = square.charCodeAt(0) - 97; // a=0..h=7
  const rankIndex = 8 - parseInt(square[1], 10); // 8=0..1=7
  const col = flipped ? 7 - fileIndex : fileIndex;
  const row = flipped ? 7 - rankIndex : rankIndex;
  return {
    x: col * 100 + 50,
    y: row * 100 + 50,
  };
}

export function ChessBoard({
  fen,
  flipped,
  theme,
  interactive,
  allowedColor = 'both',
  lastMove = '',
  moveBadge = null,
  hintArrowUci = null,
  onMove,
}: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: PieceColor;
  } | null>(null);

  const matrix = getBoardMatrix(fen, flipped);
  const checkSquare = getKingSquareInCheck(fen);
  const legalTargets = selectedSquare ? getLegalTargetsForSquare(fen, selectedSquare) : [];
  const targetMap = new Map(legalTargets.map((t) => [t.to, t]));

  const lastFrom = lastMove.length >= 4 ? lastMove.slice(0, 2) : '';
  const lastTo = lastMove.length >= 4 ? lastMove.slice(2, 4) : '';

  const turnColor: PieceColor = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const canMoveNow =
    interactive && (allowedColor === 'both' || allowedColor === turnColor);

  const attemptMove = (from: string, to: string) => {
    if (!canMoveNow) return;
    if (isPromotionMove(fen, from, to)) {
      setPendingPromotion({ from, to, color: turnColor });
      setSelectedSquare(null);
      return;
    }
    setSelectedSquare(null);
    onMove(from, to);
  };

  const handleSquareClick = (
    square: Square,
    piece: { type: string; color: PieceColor } | null,
  ) => {
    if (!canMoveNow) return;

    if (selectedSquare && targetMap.has(square)) {
      attemptMove(selectedSquare, square);
      return;
    }

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (piece && piece.color === turnColor) {
      setSelectedSquare(square);
    } else {
      setSelectedSquare(null);
    }
  };

  const handleDragStart = (
    e: DragEvent<HTMLButtonElement>,
    square: Square,
    piece: { type: string; color: PieceColor } | null,
  ) => {
    if (!canMoveNow || !piece || piece.color !== turnColor) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData('text/plain', square);
    e.dataTransfer.effectAllowed = 'move';
    setSelectedSquare(square);
  };

  const handleDrop = (e: DragEvent<HTMLButtonElement>, targetSquare: Square) => {
    e.preventDefault();
    if (!canMoveNow) return;
    const fromSquare = e.dataTransfer.getData('text/plain');
    if (!fromSquare || fromSquare === targetSquare) return;
    const targets = getLegalTargetsForSquare(fen, fromSquare);
    if (targets.some((t) => t.to === targetSquare)) {
      attemptMove(fromSquare, targetSquare);
    } else {
      setSelectedSquare(null);
    }
  };

  const arrowCoords =
    hintArrowUci && hintArrowUci.length >= 4
      ? {
          from: squareToCoords(hintArrowUci.slice(0, 2), flipped),
          to: squareToCoords(hintArrowUci.slice(2, 4), flipped),
        }
      : null;

  return (
    <div className="relative w-full aspect-square select-none rounded-lg overflow-hidden border border-zinc-300 dark:border-[#282830] shadow-2xl">
      <div
        className="grid grid-cols-8 grid-rows-8 w-full h-full"
        role="grid"
        aria-label="Chessboard"
        data-testid="chessboard"
      >
        {matrix.map((row, rIdx) =>
          row.map((cell, cIdx) => {
            const isSelected = selectedSquare === cell.square;
            const isLastMove = cell.square === lastFrom || cell.square === lastTo;
            const legalTarget = targetMap.get(cell.square);
            const isCheck = checkSquare === cell.square;

            let bgColor = cell.isLight ? theme.lightSquare : theme.darkSquare;
            if (isSelected || isLastMove) {
              bgColor = cell.isLight ? theme.highlightLight : theme.highlightDark;
            }

            const coordColor = cell.isLight ? theme.coordOnLight : theme.coordOnDark;
            const showRank = cIdx === 0;
            const showFile = rIdx === 7;

            return (
              <button
                key={cell.square}
                type="button"
                aria-label={`Square ${cell.square}${cell.piece ? ` ${cell.piece.color === 'w' ? 'white' : 'black'} ${cell.piece.type}` : ''}`}
                data-square={cell.square}
                draggable={Boolean(canMoveNow && cell.piece && cell.piece.color === turnColor)}
                onClick={() => handleSquareClick(cell.square, cell.piece)}
                onDragStart={(e) => handleDragStart(e, cell.square, cell.piece)}
                onDragOver={(e) => {
                  if (canMoveNow) e.preventDefault();
                }}
                onDrop={(e) => handleDrop(e, cell.square)}
                style={{ backgroundColor: bgColor }}
                className="relative flex items-center justify-center p-[6%] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F97316] cursor-pointer"
              >
                {isCheck && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0.28) 58%, transparent 78%)',
                    }}
                  />
                )}

                {showRank && (
                  <span
                    className="pointer-events-none absolute top-0.5 left-1 font-mono text-[10px] font-bold leading-none"
                    style={{ color: coordColor }}
                  >
                    {cell.rank}
                  </span>
                )}

                {showFile && (
                  <span
                    className="pointer-events-none absolute bottom-0.5 right-1 font-mono text-[10px] font-bold leading-none"
                    style={{ color: coordColor }}
                  >
                    {cell.file}
                  </span>
                )}

                {cell.piece && (
                  <div
                    className={`relative z-10 w-full h-full transition-transform duration-150 ${
                      isSelected ? 'scale-105' : ''
                    }`}
                  >
                    <ChessPieceSvg type={cell.piece.type} color={cell.piece.color} />
                  </div>
                )}

                {moveBadge && cell.square === lastTo && (
                  <span
                    aria-label={`Move rated ${CLASSIFICATION_META[moveBadge].label}`}
                    className="pointer-events-none absolute -top-1 -right-1 z-30 w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[10px] sm:text-[11px] font-extrabold shadow-md border border-black/25"
                    style={{
                      backgroundColor: CLASSIFICATION_META[moveBadge].bgHex,
                      color: CLASSIFICATION_META[moveBadge].textHex,
                    }}
                  >
                    {CLASSIFICATION_META[moveBadge].symbol}
                  </span>
                )}

                {legalTarget && !legalTarget.isCapture && (
                  <span
                    className="pointer-events-none absolute z-20 w-[28%] h-[28%] rounded-full"
                    style={{
                      backgroundColor: 'rgba(15, 15, 18, 0.28)',
                      boxShadow: '0 0 0 1px rgba(249, 115, 22, 0.35)',
                    }}
                  />
                )}

                {legalTarget && legalTarget.isCapture && (
                  <span
                    className="pointer-events-none absolute inset-[6%] z-20 rounded-full border-[4px]"
                    style={{
                      borderColor: 'rgba(249, 115, 22, 0.68)',
                    }}
                  />
                )}
              </button>
            );
          }),
        )}
      </div>

      {/* Stockfish Best-Move SVG Arrow Overlay */}
      {arrowCoords && (
        <svg
          viewBox="0 0 800 800"
          className="pointer-events-none absolute inset-0 w-full h-full z-20"
          aria-hidden="true"
        >
          <defs>
            <marker
              id="sf-arrowhead"
              markerWidth="4.5"
              markerHeight="4.5"
              refX="2.7"
              refY="2.25"
              orient="auto"
            >
              <polygon points="0 0, 4.5 2.25, 0 4.5" fill="#F97316" />
            </marker>
          </defs>
          <line
            x1={arrowCoords.from.x}
            y1={arrowCoords.from.y}
            x2={arrowCoords.to.x}
            y2={arrowCoords.to.y}
            stroke="#F97316"
            strokeWidth="15"
            strokeLinecap="round"
            opacity="0.82"
            markerEnd="url(#sf-arrowhead)"
          />
        </svg>
      )}

      {/* Pawn Promotion Picker Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#15151A] border border-[#2C2C35] rounded-xl p-4 space-y-3 shadow-2xl">
            <p className="text-xs font-medium text-[#A1A1AA] text-center">
              Choose promotion piece
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(['q', 'r', 'b', 'n'] as const).map((pieceType) => (
                <button
                  key={pieceType}
                  type="button"
                  aria-label={`Promote to ${pieceType}`}
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, pieceType);
                    setPendingPromotion(null);
                  }}
                  className="w-14 h-14 p-2 rounded-lg bg-[#1F1F26] border border-[#32323D] hover:border-[#F97316] hover:bg-[#262630] transition-colors cursor-pointer"
                >
                  <ChessPieceSvg type={pieceType} color={pendingPromotion.color} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPendingPromotion(null)}
              className="w-full py-1.5 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
