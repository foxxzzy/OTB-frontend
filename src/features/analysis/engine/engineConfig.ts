// Local engine settings, kept in one place. Stockfish runs on the user's
// phone, so these favour responsiveness over depth: a search ends at
// whichever limit it reaches first.

export const ENGINE_CONFIG = {
  /** Maximum search depth for one position. */
  depth: 16,
  /** Hard time cap per position, so slow phones still answer promptly. */
  movetimeMs: 2500,
  /** Transposition table size. Kept small for mobile memory. */
  hashMb: 16,
  /** The lite WASM build is single-threaded. */
  threads: 1,
  /** How many moves of the principal variation to show. */
  lineLength: 6,
  /** Wait this long after the position changes before searching, so stepping quickly doesn't start searches that are immediately cancelled. */
  debounceMs: 150,
} as const;
