import { uciLineToSan } from './engine';
import type { StockfishLine } from './types';

export function parseUciInfoLine(line: string, fen: string): StockfishLine | null {
  if (!line.startsWith('info ')) return null;
  if (!line.includes(' pv ')) return null;

  const depthMatch = line.match(/\bdepth\s+(\d+)/);
  const multipvMatch = line.match(/\bmultipv\s+(\d+)/);
  const cpMatch = line.match(/\bscore\s+cp\s+(-?\d+)/);
  const mateMatch = line.match(/\bscore\s+mate\s+(-?\d+)/);
  const pvMatch = line.match(/\bpv\s+(.+)$/);

  if (!depthMatch || !pvMatch) return null;

  const depth = parseInt(depthMatch[1], 10);
  const multipv = multipvMatch ? parseInt(multipvMatch[1], 10) : 1;
  const scoreCp = cpMatch ? parseInt(cpMatch[1], 10) : null;
  const mate = mateMatch ? parseInt(mateMatch[1], 10) : null;
  const pv = pvMatch[1].trim().split(/\s+/).filter(Boolean);
  if (pv.length === 0) return null;

  const sanLine = uciLineToSan(fen, pv, 6);
  return {
    multipv,
    depth,
    scoreCp,
    mate,
    pv,
    sanLine,
    bestMoveUci: pv[0],
  };
}

export function parseBestMoveLine(line: string): string | null {
  if (!line.startsWith('bestmove ')) return null;
  const parts = line.trim().split(/\s+/);
  const move = parts[1];
  if (!move || move === '(none)') return null;
  return move;
}
