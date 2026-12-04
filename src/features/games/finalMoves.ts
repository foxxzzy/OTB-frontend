// The single point where a game's final, confirmed moves become storable.
//
// `games.eco` is derived from the final moves by the local opening lookup
// every time they are written, so it can never go stale after a correction.
// Use this for every final-moves write: a pasted PGN today, and the confirmed
// result of a reviewed scan (sent with the confirmation) once that exists.
// Never classify raw, unreviewed transcription.

import { classifyOpening } from '@/features/openings/openingLookup';

export interface FinalMoves {
  /** Mainline in SAN. */
  moves: string[];
  /** ECO of the deepest named opening; null when none is identified. */
  eco: string | null;
}

export function toFinalMoves(moves: string[]): FinalMoves {
  return { moves, eco: classifyOpening(moves)?.eco ?? null };
}
