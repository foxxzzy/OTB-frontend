// The app's side of the local engine. Screens call `analysePosition(fen)` and
// get `EngineEvaluation`s back; they never see UCI, WebViews or WASM.
//
// Guarantees:
// - one analysis at a time: a new request cancels the previous one;
// - no stale results: every update is checked against the active request id;
// - requests made while the engine starts up are queued (latest wins);
// - after `dispose()` nothing is sent or delivered.

import { Chess } from 'chess.js';

import { ENGINE_CONFIG } from './engineConfig';
import type { CancelAnalysis, EngineEvaluation, EngineStatus } from './stockfishTypes';
import type { EngineCommand, EnginePageEvent } from './webview/engineBridge';

type Listener = (evaluation: EngineEvaluation) => void;

interface ActiveRequest {
  id: number;
  fen: string;
  onUpdate: Listener;
  latest: EngineEvaluation | null;
}

export class StockfishClient {
  private status: EngineStatus = 'starting';
  private nextId = 1;
  private active: ActiveRequest | null = null;
  private isDisposed = false;

  constructor(
    private readonly send: (command: EngineCommand) => void,
    private readonly onStatusChange: (status: EngineStatus) => void = () => {},
  ) {}

  getStatus(): EngineStatus {
    return this.status;
  }

  /** Feed every message from the engine page in here. */
  receive(event: EnginePageEvent): void {
    if (this.isDisposed) return;
    switch (event.type) {
      case 'loaded':
        this.send({ type: 'init', hashMb: ENGINE_CONFIG.hashMb, threads: ENGINE_CONFIG.threads });
        return;
      case 'ready':
        this.setStatus('ready');
        if (this.active) this.dispatch(this.active);
        return;
      case 'error':
        this.setStatus('failed');
        return;
      case 'info': {
        const active = this.active;
        if (!active || event.id !== active.id) return;
        active.latest = toEvaluation(active.fen, event.depth, event.scoreCp, event.mate, event.pv, false);
        active.onUpdate(active.latest);
        return;
      }
      case 'bestmove': {
        const active = this.active;
        if (!active || event.id !== active.id) return;
        this.active = null;
        active.onUpdate(
          active.latest
            ? { ...active.latest, isFinal: true }
            : toEvaluation(active.fen, 0, null, null, event.bestMove ? [event.bestMove] : [], true),
        );
        return;
      }
    }
  }

  /**
   * Evaluates one position. Replaces any analysis in progress; `onUpdate`
   * receives deepening results and finally one with `isFinal: true`.
   */
  analysePosition(fen: string, onUpdate: Listener): CancelAnalysis {
    if (this.isDisposed) return () => {};
    const finished = evaluateFinishedPosition(fen);
    if (finished) {
      this.cancelActive();
      onUpdate(finished);
      return () => {};
    }

    const request: ActiveRequest = { id: this.nextId++, fen, onUpdate, latest: null };
    this.active = request;
    if (this.status === 'ready') this.dispatch(request);
    return () => {
      if (this.active?.id !== request.id) return;
      this.cancelActive();
    };
  }

  dispose(): void {
    if (this.isDisposed) return;
    this.cancelActive();
    this.isDisposed = true;
  }

  private dispatch(request: ActiveRequest) {
    this.send({
      type: 'analyse',
      id: request.id,
      fen: request.fen,
      depth: ENGINE_CONFIG.depth,
      movetimeMs: ENGINE_CONFIG.movetimeMs,
    });
  }

  private cancelActive() {
    if (!this.active) return;
    this.active = null;
    if (this.status === 'ready') this.send({ type: 'stop' });
  }

  private setStatus(status: EngineStatus) {
    if (this.status === status) return;
    this.status = status;
    this.onStatusChange(status);
  }
}

/** Checkmate and draws need no engine; Stockfish has no move to suggest there. */
function evaluateFinishedPosition(fen: string): EngineEvaluation | null {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return null;
  }
  if (chess.isCheckmate()) {
    // The side to move is mated.
    return { fen, depth: 0, scoreCp: null, mate: 0, bestMove: null, principalVariation: [], isFinal: true };
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return { fen, depth: 0, scoreCp: 0, mate: null, bestMove: null, principalVariation: [], isFinal: true };
  }
  return null;
}

/**
 * Converts one engine result: UCI scores are from the side to move, so Black
 * to move flips the sign; UCI moves become SAN by replaying them.
 */
export function toEvaluation(
  fen: string,
  depth: number,
  scoreCp: number | null,
  mate: number | null,
  uciLine: string[],
  isFinal: boolean,
): EngineEvaluation {
  const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
  const principalVariation = toSanLine(fen, uciLine).slice(0, ENGINE_CONFIG.lineLength);
  return {
    fen,
    depth,
    scoreCp: scoreCp === null ? null : scoreCp * sign,
    mate: mate === null ? null : mate * sign,
    bestMove: principalVariation[0] ?? null,
    principalVariation,
    isFinal,
  };
}

function toSanLine(fen: string, uciLine: string[]): string[] {
  const chess = new Chess(fen);
  const san: string[] = [];
  for (const uci of uciLine) {
    try {
      const move = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      san.push(move.san);
    } catch {
      break;
    }
  }
  return san;
}
