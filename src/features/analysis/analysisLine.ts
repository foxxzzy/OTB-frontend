// Where the analysis board is: somewhere in the game, or in a line of the
// user's own moves that branched off it. Pure functions over plain state so
// the rules are easy to test; the screen keeps the state in React.

import { Chess, type Square } from 'chess.js';

import type { BoardMoveInput, BoardSquare } from '@/features/chessboard';
import type { ReplayPosition } from '@/features/games/gameReplay';

/** A line of the user's own moves, branching from the game after `fromPly`. */
export interface Variation {
  fromPly: number;
  /** Positions after each of the user's moves; `ply` continues the game's numbering. */
  positions: ReplayPosition[];
  /** Position shown: -1 is the branch point itself, otherwise an index into `positions`. */
  index: number;
}

export interface AnalysisLineState {
  /** Ply shown in the game when not in a variation. */
  gamePly: number;
  variation: Variation | null;
}

export const initialLineState: AnalysisLineState = { gamePly: 0, variation: null };

/** The position on the board. `game` is the replayed game (starting position first). */
export function getCurrentPosition(game: ReplayPosition[], state: AnalysisLineState): ReplayPosition {
  const { variation } = state;
  if (!variation) return game[state.gamePly];
  return variation.index === -1 ? game[variation.fromPly] : variation.positions[variation.index];
}

/** The side to move and its legal destinations, for the board's move input. */
export function getMoveInput(fen: string): BoardMoveInput {
  const chess = new Chess(fen);
  const dests: BoardMoveInput['dests'] = {};
  for (const move of chess.moves({ verbose: true })) {
    const from = move.from as BoardSquare;
    (dests[from] ??= []).push(move.to as BoardSquare);
  }
  return { turn: chess.turn() === 'w' ? 'white' : 'black', dests };
}

/** The piece a pawn promotes to: queen, rook, bishop or knight. */
export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

/** Whether from → to is a pawn reaching the last rank, so the user must choose a piece. */
export function isPromotion(fen: string, from: BoardSquare, to: BoardSquare): boolean {
  return new Chess(fen).moves({ square: from, verbose: true }).some((move) => move.to === to && Boolean(move.promotion));
}

/**
 * Plays from → to on `position`. Null if the move isn't legal, including a
 * promotion without its piece.
 */
export function playFrom(
  position: ReplayPosition,
  from: BoardSquare,
  to: BoardSquare,
  promotion?: PromotionPiece,
): ReplayPosition | null {
  if (!promotion && isPromotion(position.fen, from, to)) return null;
  const chess = new Chess(position.fen);
  try {
    const move = chess.move({ from, to, promotion });
    return { ply: position.ply + 1, fen: chess.fen(), san: move.san, lastMove: [move.from as Square, move.to as Square] };
  } catch {
    return null;
  }
}

/**
 * Applies a move the user made on the board. Playing the game's own next move
 * stays in (or returns to) the game; any other move starts or extends a
 * variation, replacing whatever followed the current position in it.
 */
export function playMove(
  game: ReplayPosition[],
  state: AnalysisLineState,
  from: BoardSquare,
  to: BoardSquare,
  promotion?: PromotionPiece,
): AnalysisLineState {
  const next = playFrom(getCurrentPosition(game, state), from, to, promotion);
  if (!next) return state;
  const { variation } = state;

  // On the game itself (or at the branch point): the game's move keeps us in the game.
  const branchPly = variation ? (variation.index === -1 ? variation.fromPly : null) : state.gamePly;
  if (branchPly !== null) {
    if (game[branchPly + 1]?.san === next.san) return { gamePly: branchPly + 1, variation: null };
    if (variation && variation.positions[0]?.san === next.san) return { ...state, variation: { ...variation, index: 0 } };
    return { gamePly: branchPly, variation: { fromPly: branchPly, positions: [next], index: 0 } };
  }

  // Inside the variation: follow it if the move matches, otherwise replace what came after.
  const current = variation!;
  if (current.positions[current.index + 1]?.san === next.san) {
    return { ...state, variation: { ...current, index: current.index + 1 } };
  }
  return {
    ...state,
    variation: { ...current, positions: [...current.positions.slice(0, current.index + 1), next], index: current.index + 1 },
  };
}

export function stepForward(game: ReplayPosition[], state: AnalysisLineState): AnalysisLineState {
  const { variation } = state;
  if (!variation) return { ...state, gamePly: Math.min(state.gamePly + 1, game.length - 1) };
  return { ...state, variation: { ...variation, index: Math.min(variation.index + 1, variation.positions.length - 1) } };
}

/** Stepping back past the branch point leaves the variation and carries on back through the game. */
export function stepBack(state: AnalysisLineState): AnalysisLineState {
  const { variation } = state;
  if (!variation) return { ...state, gamePly: Math.max(state.gamePly - 1, 0) };
  if (variation.index > -1) return { ...state, variation: { ...variation, index: variation.index - 1 } };
  return { gamePly: Math.max(variation.fromPly - 1, 0), variation: null };
}

export function goToStart(state: AnalysisLineState): AnalysisLineState {
  return state.variation ? { ...state, variation: { ...state.variation, index: -1 } } : { ...state, gamePly: 0 };
}

export function goToEnd(game: ReplayPosition[], state: AnalysisLineState): AnalysisLineState {
  const { variation } = state;
  if (!variation) return { ...state, gamePly: game.length - 1 };
  return { ...state, variation: { ...variation, index: variation.positions.length - 1 } };
}

/** Jumps to a position in the game, leaving any variation. */
export function goToGamePly(game: ReplayPosition[], ply: number): AnalysisLineState {
  return { gamePly: Math.max(0, Math.min(ply, game.length - 1)), variation: null };
}

/** Back to the game position the user was on when they left the game's moves. */
export function backToGame(state: AnalysisLineState): AnalysisLineState {
  return state.variation ? { gamePly: state.variation.fromPly, variation: null } : state;
}

/** Whether the side to move is in check, for the board's king highlight. */
export function isInCheck(fen: string): boolean {
  return new Chess(fen).inCheck();
}
