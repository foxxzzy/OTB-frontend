import { STARTING_FEN, type BoardSquare } from '@/features/chessboard/chessBoardTypes';

import type { GamePly } from './gameTypes';

export interface BoardPosition {
  fen: string;
  lastMove?: [BoardSquare, BoardSquare];
}

/**
 * Position after `ply` half-moves from precomputed plies; ply 0 is the
 * starting position. Only for the mocked scan-review screens: real games
 * derive their positions from SAN with gameReplay.ts.
 */
export function getPositionAtPly(plies: GamePly[], ply: number): BoardPosition {
  if (ply <= 0 || plies.length === 0) return { fen: STARTING_FEN };
  const entry = plies[Math.min(ply, plies.length) - 1];
  return { fen: entry.fen, lastMove: entry.lastMove };
}
