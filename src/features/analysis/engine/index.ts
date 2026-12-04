// Public surface of the local engine. Screens use only these; how Stockfish is
// hosted (WebView / iframe, WASM, UCI) stays inside this folder.
export { ENGINE_CONFIG } from './engineConfig';
export { LocalEngineProvider } from './LocalEngineProvider';
export type { EngineEvaluation, EngineStatus } from './stockfishTypes';
export { useEngineEvaluation, type EngineEvaluationState } from './useEngineEvaluation';
