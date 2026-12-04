// What the app sees of the local engine. Nothing here mentions how Stockfish
// is hosted (WebView, WASM); see stockfishClient.ts for that boundary.

export type EngineStatus = 'starting' | 'ready' | 'failed';

/** An engine evaluation of one position, always from White's point of view. */
export interface EngineEvaluation {
  fen: string;
  depth: number;
  /** Centipawns, positive when White is better; null when a mate is found. */
  scoreCp: number | null;
  /** Moves to mate: positive when White mates, negative when Black does, 0 when the side to move is mated. */
  mate: number | null;
  /** Best move in SAN; null in finished positions. */
  bestMove: string | null;
  /** The engine's expected continuation in SAN, starting with the best move. */
  principalVariation: string[];
  /** True once the search for this position has finished. */
  isFinal: boolean;
}

/** Cancels an analysis; no further updates are delivered after calling it. */
export type CancelAnalysis = () => void;
