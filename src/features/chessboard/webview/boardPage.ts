// Entry point of the HTML page that hosts Chessground inside the native
// WebView. Bundled into `boardHtml.generated.ts` by
// scripts/build-chessboard-html.mjs — run `npm run build:board` after
// changing this file or anything it imports.

import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';

import { toChessgroundConfig, withMoveHandler } from '../chessBoardConfig';
import { BOARD_PAGE_GLOBAL, type BoardPageEvent, type BoardRenderCommand } from './boardBridge';

interface ReactNativeWindow extends Window {
  ReactNativeWebView?: { postMessage: (message: string) => void };
  [BOARD_PAGE_GLOBAL]?: { render: (command: BoardRenderCommand) => void };
}

const host = window as ReactNativeWindow;
const boardElement = document.getElementById('board') as HTMLElement;
const themeElement = document.getElementById('board-theme') as HTMLStyleElement;
let api: Api | null = null;
let apiIsInteractive = false;

function send(event: BoardPageEvent) {
  host.ReactNativeWebView?.postMessage(JSON.stringify(event));
}

function render(command: BoardRenderCommand) {
  try {
    themeElement.textContent = command.themeCss;
    const config = withMoveHandler(toChessgroundConfig(command.state), (from, to) => send({ type: 'move', from, to }));
    const isInteractive = Boolean(command.state.moveInput);
    // Chessground only attaches its input handlers when a board is created
    // interactive, so switching between view-only and interactive recreates it.
    if (api && apiIsInteractive === isInteractive) {
      api.set(config);
    } else {
      api?.destroy();
      api = Chessground(boardElement, config);
      apiIsInteractive = isInteractive;
    }
  } catch (error) {
    send({ type: 'error', message: String(error) });
  }
}

host[BOARD_PAGE_GLOBAL] = { render };
send({ type: 'ready' });
