import type { StyleProp, ViewStyle } from 'react-native';

export type BoardFile = 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h';
export type BoardRank = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';
export type BoardSquare = `${BoardFile}${BoardRank}`;
export type BoardOrientation = 'white' | 'black';

/** FEN of the initial position (piece placement only is also accepted). */
export const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

/**
 * Lets the user move pieces. The board has no chess rules: the caller passes
 * the side to move and its legal destinations, and handles `onMove`.
 */
export interface BoardMoveInput {
  turn: BoardOrientation;
  /** Legal destination squares for each origin square of the side to move. */
  dests: Partial<Record<BoardSquare, BoardSquare[]>>;
}

export interface ChessBoardProps {
  /** Position to display, as a FEN string (piece placement field is enough). */
  fen: string;
  orientation?: BoardOrientation;
  /** Highlights the from/to squares of the move that produced this position. */
  lastMove?: [BoardSquare, BoardSquare];
  showCoordinates?: boolean;
  /** Highlights the king of the side to move. */
  check?: boolean;
  /** Omit for a view-only board (the default). */
  moveInput?: BoardMoveInput;
  /** Called after the user taps a piece and then a legal destination. */
  onMove?: (from: BoardSquare, to: BoardSquare) => void;
  /**
   * Change this to put the board back to `fen` when a move the user made on it
   * isn't applied (e.g. a cancelled promotion), since `fen` itself is unchanged.
   */
  syncKey?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * The subset of board state that is sent to Chessground. Kept separate from
 * the component props so it can be serialised into the WebView.
 */
export interface BoardRenderState {
  fen: string;
  orientation: BoardOrientation;
  lastMove?: [BoardSquare, BoardSquare];
  showCoordinates: boolean;
  check: boolean;
  moveInput?: BoardMoveInput;
}

export interface BoardColours {
  light: string;
  dark: string;
  lastMove: string;
  coordinateOnLight: string;
  coordinateOnDark: string;
}
