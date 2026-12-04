// A gentle consistency check between the moves entered and the result: a
// game that ends in checkmate or stalemate can only have one result.
// Only a warning — the user may still save (e.g. a scoresheet error).

import { Chess } from 'chess.js';

import { formatResult } from './gameOutcome';
import type { GameResult } from './gameTypes';

export function checkResultAgainstMoves(moves: readonly string[], result: GameResult): string | null {
  if (moves.length === 0) return null;
  const chess = new Chess();
  try {
    moves.forEach((move) => chess.move(move));
  } catch {
    return null;
  }
  if (chess.isCheckmate()) {
    const winner = chess.turn() === 'w' ? 'Black' : 'White';
    const expected: GameResult = winner === 'White' ? '1-0' : '0-1';
    if (result !== expected) {
      return `These moves end in checkmate for ${winner}, but the result is ${formatResult(result)}.`;
    }
  } else if (chess.isStalemate() && result !== '1/2-1/2') {
    return `These moves end in stalemate, but the result is ${formatResult(result)}.`;
  }
  return null;
}
