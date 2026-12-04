// Runs inside the hidden engine WebView (or iframe on web). Bundled into
// engineHtml.generated.ts by scripts/build-engine-html.mjs together with the
// vendored Stockfish 18 lite WASM build (third_party/stockfish, GPLv3).
//
// This page is the only code that talks UCI. It runs one search at a time:
// a new request stops the current search and starts once Stockfish reports
// `bestmove` for it, and results of a superseded search are never sent.
// Commands are never sent from inside Stockfish's output callback: calling
// back into the WASM there corrupts it, so the next search is scheduled.

import { ENGINE_PAGE_GLOBAL, validateEngineCommand, type EngineCommand, type EnginePageEvent } from './engineBridge';

interface StockfishModule {
  ccall: (name: 'command', returnType: null, argTypes: ['string'], args: [string]) => void;
  _isSearching?: () => number;
}
type StockfishFactory = (options: {
  wasmBinary: Uint8Array;
  locateFile: (file: string) => string;
  listener: (line: string) => void;
}) => Promise<StockfishModule>;

declare global {
  interface Window {
    __otbEngineWasm?: string;
    [ENGINE_PAGE_GLOBAL]: { receive: (command: EngineCommand) => void };
    ReactNativeWebView?: { postMessage: (data: string) => void };
  }
}

type AnalyseCommand = Extract<EngineCommand, { type: 'analyse' }>;

function post(event: EnginePageEvent) {
  const data = JSON.stringify(event);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
  else window.parent.postMessage(data, '*');
}

let engine: StockfishModule | null = null;
let isConfigured = false;
/** The search Stockfish is running now; `superseded` once a newer request or a stop arrived. */
let current: { id: number; superseded: boolean } | null = null;
/** The request to start as soon as the current search ends. */
let pending: AnalyseCommand | null = null;
let isStartScheduled = false;

const uci = (command: string) => engine?.ccall('command', null, ['string'], [command]);

function start(request: AnalyseCommand) {
  current = { id: request.id, superseded: false };
  uci(`position fen ${request.fen}`);
  uci(`go depth ${request.depth} movetime ${request.movetimeMs}`);
}

/** Starts the pending request on a later tick, once Stockfish is idle. */
function schedulePendingStart() {
  if (isStartScheduled) return;
  isStartScheduled = true;
  const tryStart = () => {
    if (engine?._isSearching?.()) return void setTimeout(tryStart, 10);
    isStartScheduled = false;
    if (current || !pending) return;
    const next = pending;
    pending = null;
    start(next);
  };
  setTimeout(tryStart, 0);
}

function parseInfo(line: string): Omit<Extract<EnginePageEvent, { type: 'info' }>, 'id' | 'type'> | null {
  const tokens = line.split(' ');
  const at = (name: string) => tokens.indexOf(name);
  const pvAt = at('pv');
  const scoreAt = at('score');
  if (pvAt === -1 || scoreAt === -1) return null;
  // Bound scores are provisional; wait for the exact one.
  if (tokens.includes('lowerbound') || tokens.includes('upperbound')) return null;
  const multipv = at('multipv');
  if (multipv !== -1 && tokens[multipv + 1] !== '1') return null;
  const kind = tokens[scoreAt + 1];
  const value = Number(tokens[scoreAt + 2]);
  return {
    depth: Number(tokens[at('depth') + 1]),
    scoreCp: kind === 'cp' ? value : null,
    mate: kind === 'mate' ? value : null,
    pv: tokens.slice(pvAt + 1),
  };
}

function handleLine(line: string) {
  if (line === 'readyok' && !isConfigured) {
    isConfigured = true;
    post({ type: 'ready' });
    return;
  }
  if (line.startsWith('info ') && current && !current.superseded) {
    const info = parseInfo(line);
    if (info) post({ type: 'info', id: current.id, ...info });
    return;
  }
  if (line.startsWith('bestmove')) {
    const finished = current;
    current = null;
    if (finished && !finished.superseded) {
      const move = line.split(' ')[1];
      post({ type: 'bestmove', id: finished.id, bestMove: move && move !== '(none)' ? move : null });
    }
    if (pending) schedulePendingStart();
  }
}

function receive(command: EngineCommand) {
  if (command.type === 'init') {
    uci('uci');
    uci(`setoption name Threads value ${command.threads}`);
    uci(`setoption name Hash value ${command.hashMb}`);
    uci('isready');
  } else if (command.type === 'analyse') {
    if (!current && !pending && !isStartScheduled) return start(command);
    // Only the latest request matters; it starts when the current search stops.
    pending = command;
    if (!current) return schedulePendingStart();
    if (!current.superseded) {
      current.superseded = true;
      uci('stop');
    }
  } else if (command.type === 'stop') {
    pending = null;
    if (current && !current.superseded) {
      current.superseded = true;
      uci('stop');
    }
  }
}

window[ENGINE_PAGE_GLOBAL] = { receive: value => { const command = validateEngineCommand(value); if (command) receive(command); } };
// The web host has no injectJavaScript; it posts commands to this frame.
window.addEventListener('message', (event) => {
  if (event.source !== window.parent || typeof event.data !== 'string' || event.data.length > 4096) return;
  try {
    const command = validateEngineCommand(JSON.parse(event.data));
    if (command) receive(command);
  } catch {
    // Not an engine command.
  }
});

function decodeBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function load() {
  try {
    const script = document.getElementById('stockfish') as (HTMLScriptElement & { _exports?: StockfishFactory }) | null;
    const factory = script?._exports;
    const wasm = window.__otbEngineWasm;
    if (!factory || !wasm) throw new Error('Engine files are missing from the page.');
    // The WASM is embedded in the page, so nothing is fetched from anywhere.
    engine = await factory({ wasmBinary: decodeBase64(wasm), locateFile: (file) => file, listener: handleLine });
    delete window.__otbEngineWasm;
    post({ type: 'loaded' });
  } catch (error) {
    post({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
}

void load();
