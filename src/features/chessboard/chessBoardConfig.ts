// Translates our board state into Chessground configuration and theme CSS.
//
// This file is shared by both board implementations: the web component
// imports it directly, and the WebView page bundles it (see
// scripts/build-chessboard-html.mjs). It must therefore stay free of React
// Native runtime imports.

import type { Config } from '@lichess-org/chessground/config';
import type { Key } from '@lichess-org/chessground/types';

import type { BoardColours, BoardRenderState, BoardSquare, ChessBoardProps } from './chessBoardTypes';

export function toBoardRenderState(props: ChessBoardProps): BoardRenderState {
  return {
    fen: props.fen,
    orientation: props.orientation ?? 'white',
    lastMove: props.lastMove,
    showCoordinates: props.showCoordinates ?? true,
    check: props.check ?? false,
    moveInput: props.moveInput,
  };
}

// View-only unless `moveInput` is given. Chessground binds its input
// handlers only when a board is created, so both board implementations
// recreate the board when `moveInput` comes or goes rather than `set` it. Moves are made by tapping a piece,
// then its destination; dragging is off, so the board never fights the
// surrounding scroll view. Chessground enforces only the destinations we
// pass; legality comes from the caller. The move callback is attached
// separately (withMoveHandler) so this config stays serialisable.
export function toChessgroundConfig(state: BoardRenderState): Config {
  const { moveInput } = state;
  return {
    fen: state.fen,
    orientation: state.orientation,
    // Chessground keeps the previous highlight when `lastMove` is undefined,
    // so clear it explicitly (e.g. when returning to the starting position).
    lastMove: state.lastMove ?? [],
    coordinates: state.showCoordinates,
    viewOnly: !moveInput,
    turnColor: moveInput?.turn,
    check: state.check,
    movable: {
      free: false,
      color: moveInput?.turn,
      dests: new Map(Object.entries(moveInput?.dests ?? {}) as [Key, Key[]][]),
      showDests: true,
    },
    draggable: { enabled: false },
    selectable: { enabled: true },
    // Premoves make no sense when nobody is playing the other side.
    premovable: { enabled: false },
    disableContextMenu: true,
    animation: { enabled: true, duration: 180 },
    highlight: { lastMove: true, check: true },
    drawable: { enabled: false, visible: false },
  };
}

/** Adds the move callback to a config built by toChessgroundConfig. */
export function withMoveHandler(config: Config, onMove: (from: BoardSquare, to: BoardSquare) => void): Config {
  return {
    ...config,
    movable: { ...config.movable, events: { after: (from, to) => onMove(from as BoardSquare, to as BoardSquare) } },
  };
}

// Replaces Chessground's stock "brown" board theme with the approved design
// colours. Pieces keep Lichess's cburnett set.
export function buildBoardThemeCss(colours: BoardColours): string {
  return `
cg-board {
  background-color: ${colours.light};
  background-image: conic-gradient(${colours.dark} 0 25%, ${colours.light} 0 50%, ${colours.dark} 0 75%, ${colours.light} 0);
  background-size: 25% 25%;
}
cg-board square.last-move { background-color: ${colours.lastMove}; }
.cg-wrap coords { font-family: 'IBM Plex Mono', ui-monospace, monospace; font-size: 9px; font-weight: 500; opacity: 1; }
/* Chessground's defaults assume labels outside the board; keep them inside the corner squares instead. */
.cg-wrap coords.ranks { top: 0; left: 0; width: 12.5%; }
.cg-wrap coords.ranks coord { transform: none; padding: 2px 0 0 3px; }
.cg-wrap coords.files { left: 0; bottom: 0; height: auto; text-transform: none; text-align: right; }
.cg-wrap coords.files coord { padding: 0 3px 1px 0; }
/* Labels sit on the a-file and first rank. With White at the bottom the odd
   labels (a, c, e, g / 1, 3, 5, 7) land on dark squares; flipped, the even ones do. */
.orientation-white coords :nth-child(odd),
.orientation-black coords :nth-child(even) { color: ${colours.coordinateOnDark}; }
.orientation-white coords :nth-child(even),
.orientation-black coords :nth-child(odd) { color: ${colours.coordinateOnLight}; }
`;
}
