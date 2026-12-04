// Message contract between the React Native `ChessBoard` and the Chessground
// page running inside its WebView. Both sides import these types so the
// bridge cannot drift.

import type { BoardRenderState, BoardSquare } from '../chessBoardTypes';

/** Global installed by the WebView page; React Native calls it via injectJavaScript. */
export const BOARD_PAGE_GLOBAL = '__otbBoard';

/** React Native → WebView */
export interface BoardRenderCommand {
  state: BoardRenderState;
  themeCss: string;
}

/** WebView → React Native. */
export type BoardPageEvent =
  | { type: 'ready' }
  | { type: 'move'; from: BoardSquare; to: BoardSquare }
  | { type: 'error'; message: string };

/** The WebView boundary is runtime data, regardless of the TypeScript contract. */
export function parseBoardPageEvent(raw: string): BoardPageEvent | null {
  if (raw.length > 4096) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('type' in value)) return null;
    if (value.type === 'ready') return {type:'ready'};
    if (value.type === 'error' && 'message' in value && typeof value.message === 'string' && value.message.length <= 1024) return {type:'error',message:value.message};
    if (value.type === 'move' && 'from' in value && 'to' in value && typeof value.from === 'string' && typeof value.to === 'string'
      && /^[a-h][1-8]$/.test(value.from) && /^[a-h][1-8]$/.test(value.to)) return {type:'move',from:value.from as BoardSquare,to:value.to as BoardSquare};
  } catch { /* Ignore malformed bridge data instead of crashing the app. */ }
  return null;
}
