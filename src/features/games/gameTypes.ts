import type { BoardSquare } from '@/features/chessboard/chessBoardTypes';
import type { OpponentChoice } from '@/features/players/opponentChoice';
import type { Player, RatingSystem } from '@/features/players/playerTypes';

export type PieceColour = 'white' | 'black';

/** PGN result tag. */
export type GameResult = '1-0' | '0-1' | '1/2-1/2';

/** The result from the owner's point of view, derived from colour + result. */
export type GameOutcome = 'win' | 'draw' | 'loss';

/**
 * A game as the app uses it: one `games` row, stored from the owner's point
 * of view, with its opponent joined in.
 */
export interface Game {
  ecfResultId?: string | null;
  id: string;
  /**
   * For an app user, `name` is their current display name (falling back to
   * the player row's name when their profile can't be read).
   */
  opponent: Player;
  /** The opponent's username when they are an app user, otherwise null. */
  opponentUsername: string | null;
  /** The owner's colour. */
  colour: PieceColour;
  result: GameResult;
  /** ISO calendar date. */
  playedOn: string;
  /** Link to an imported event; null for manually entered games. */
  eventId: string | null;
  /** Free-text event name when the game isn't linked to a known event. */
  eventName: string | null;
  round: string | null;
  timeControl: string | null;
  /** Null means the game was not rated. */
  ratingSystem: RatingSystem | null;
  /** Rating snapshots at the time of the game. */
  playerRating: number | null;
  opponentRating: number | null;
  eco: string | null;
  /** Mainline in SAN. Empty when no moves were recorded. */
  moves: string[];
  scanId: string | null;
  /** Pages of the source scoresheet, when the game came from a scan. */
  scoresheetPageCount: number;
}

/** The fields a user enters when creating or editing a game by hand. */
export interface GameInput {
  ecfResultId?:string;
  confirmEcfConflict?:boolean;
  opponent: OpponentChoice;
  colour: PieceColour;
  result: GameResult;
  playedOn: string;
  eventName: string | null;
  round: string | null;
  timeControl: string | null;
  ratingSystem: RatingSystem | null;
  playerRating: number | null;
  opponentRating: number | null;
  /**
   * Hand-entered ECO, only for games without moves. Omitted when the game has
   * (or will get, from a scan) moves: then the ECO is derived from them.
   */
  eco?: string | null;
}

/**
 * One half-move with its resulting position. Only used by mocked screens
 * (scan review); real games derive positions from SAN with gameReplay.ts.
 */
export interface GamePly {
  san: string;
  fen: string;
  lastMove: [BoardSquare, BoardSquare];
}
