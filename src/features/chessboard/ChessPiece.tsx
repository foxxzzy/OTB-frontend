// A single chess piece drawn with the board's own (cburnett) piece set, for
// UI outside the board such as the promotion picker. The images are read
// from the Chessground CSS bundled for the board, so they always match it.

import { SvgXml } from 'react-native-svg';

import type { BoardOrientation } from './chessBoardTypes';
import { CHESSGROUND_CSS } from './webview/boardHtml.generated';

export type PieceRole = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn';

const cache = new Map<string, string | null>();

function getPieceSvg(colour: BoardOrientation, role: PieceRole): string | null {
  const key = `${role}.${colour}`;
  if (!cache.has(key)) {
    const match = CHESSGROUND_CSS.match(new RegExp(`piece\\.${role}\\.${colour}\\s*\\{[^}]*?base64,([A-Za-z0-9+/=]+)`));
    cache.set(key, match ? atob(match[1]) : null);
  }
  return cache.get(key) ?? null;
}

export function ChessPiece({ colour, role, size }: { colour: BoardOrientation; role: PieceRole; size: number }) {
  const xml = getPieceSvg(colour, role);
  // The bundled cburnett SVGs have a 45-unit canvas but no viewBox. Supplying
  // one scales the full drawing into small keypad/promotion icons.
  return xml ? <SvgXml xml={xml} width={size} height={size} viewBox="0 0 45 45" preserveAspectRatio="xMidYMid meet" /> : null;
}
