// Reading a pasted PGN into moves for a game that was entered by hand.
// chess.js checks every move is legal; comments, NAGs and side variations are
// dropped, leaving the mainline in SAN as `games.moves` stores it. The PGN's
// own ECO header is ignored: the opening is derived from the moves
// (finalMoves.ts), so every game is classified the same way.

import { Chess } from 'chess.js';

import { describeResult, formatResult } from './gameOutcome';
import type { GameResult } from './gameTypes';

export type PgnReadResult =
  | { ok: true; moves: string[] }
  | { ok: false; message: string };

const RESULTS: readonly string[] = ['1-0', '0-1', '1/2-1/2'];

/**
 * Parses `pgn` for the given game. Refuses a PGN whose recorded result
 * contradicts the game's, since that usually means the wrong game was pasted.
 */
export function readPgnForGame(pgn: string, game: { result: GameResult }): PgnReadResult {
  if (!pgn.trim()) return { ok: false, message: 'Paste a PGN first.' };

  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}.` : '';
    return { ok: false, message: `We couldn’t read this PGN.${detail}` };
  }

  const headers = chess.getHeaders();
  if (headers.FEN || headers.SetUp === '1') {
    return { ok: false, message: 'Games that start from a set-up position can’t be added.' };
  }

  const moves = chess.history();
  if (moves.length === 0) return { ok: false, message: 'This PGN has no moves.' };

  const pgnResult = headers.Result;
  if (pgnResult && RESULTS.includes(pgnResult) && pgnResult !== game.result) {
    const pasted = pgnResult as GameResult;
    return {
      ok: false,
      message: `This PGN is ${formatResult(pasted)} (${describeResult(pasted)}), but the game is recorded as ${formatResult(game.result)}. Check it’s the right game, or correct the result first.`,
    };
  }

  return { ok: true, moves };
}
