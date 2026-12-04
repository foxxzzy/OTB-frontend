// Board positions for a stored game, derived from its SAN moves with chess.js.
// Used by the board / replay; no engine involved.

import { Chess, type Square } from 'chess.js';

import type { BoardSquare } from '@/features/chessboard/chessBoardTypes';

export interface ReplayPosition {
  /** Half-moves played; 0 is the starting position. */
  ply: number;
  fen: string;
  /** The move that led here; null for the starting position. */
  san: string | null;
  lastMove?: [BoardSquare, BoardSquare];
}

/**
 * Every position in the game, starting position first. Replay stops at the
 * first move that isn't legal, so a damaged move list still shows the
 * positions before it (compare the length with `moves.length + 1`).
 */
export function replayGame(moves: readonly string[], startingFen?:string): ReplayPosition[] {
  const chess = new Chess(startingFen);
  // Full FENs (not just piece placement): the engine needs side to move etc.
  const positions: ReplayPosition[] = [{ ply: 0, fen: chess.fen(), san: null }];
  for (const [index, san] of moves.entries()) {
    try {
      const move = chess.move(san);
      positions.push({ ply: index + 1, fen: chess.fen(), san: move.san, lastMove: [move.from as Square, move.to as Square] });
    } catch {
      break;
    }
  }
  return positions;
}

/** "24. Rdg1" for White's moves, "24… Rh8" for Black's. */
export function formatPlyLabel(position: ReplayPosition, firstPly=1): string {
  if (position.ply === 0 || !position.san) return 'Starting position';
  const absolutePly=position.ply+firstPly-1;
  const moveNumber = Math.ceil(absolutePly / 2);
  return `${moveNumber}${absolutePly % 2 === 1 ? '. ' : '… '}${position.san}`;
}
