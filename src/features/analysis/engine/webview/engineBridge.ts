// Message contract between the React Native engine client and the Stockfish
// page running in a hidden WebView (or iframe on web). Both sides import
// these types so the bridge cannot drift.
//
// Start-up: page loads the engine → `loaded`; client sends `init` with the
// options → page configures Stockfish → `ready`. Then `analyse` / `stop`.

/** Global installed by the engine page; native calls it via injectJavaScript. */
export const ENGINE_PAGE_GLOBAL = '__otbEngine';

/** App → engine page. */
export type EngineCommand =
  | { type: 'init'; hashMb: number; threads: number }
  | { type: 'analyse'; id: number; fen: string; depth: number; movetimeMs: number }
  | { type: 'stop' };

export function validateEngineCommand(value: unknown): EngineCommand | null {
  if (!value || typeof value !== 'object' || !('type' in value)) return null;
  const integer = (n: unknown, min: number, max: number) => Number.isInteger(n) && Number(n) >= min && Number(n) <= max;
  if (value.type === 'stop') return {type:'stop'};
  if (value.type === 'init' && 'hashMb' in value && 'threads' in value && integer(value.hashMb,1,64) && value.threads === 1) return {type:'init',hashMb:Number(value.hashMb),threads:1};
  if (value.type === 'analyse' && 'id' in value && integer(value.id,0,Number.MAX_SAFE_INTEGER)
    && 'fen' in value && typeof value.fen === 'string' && value.fen.length > 0 && value.fen.length <= 200 && !/[\r\n\0]/.test(value.fen)
    && 'depth' in value && integer(value.depth,1,32) && 'movetimeMs' in value && integer(value.movetimeMs,1,10_000)) {
    return {type:'analyse',id:Number(value.id),fen:value.fen,depth:Number(value.depth),movetimeMs:Number(value.movetimeMs)};
  }
  return null;
}

/** Engine page → app. `id` ties results to the request that produced them. */
export type EnginePageEvent =
  | { type: 'loaded' }
  | { type: 'ready' }
  /** Scores are from the side to move's point of view, as UCI reports them; `pv` is in UCI notation. */
  | { type: 'info'; id: number; depth: number; scoreCp: number | null; mate: number | null; pv: string[] }
  | { type: 'bestmove'; id: number; bestMove: string | null }
  | { type: 'error'; message: string };

export function parseEnginePageEvent(raw: string): EnginePageEvent | null {
  if (raw.length > 32_768) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || !('type' in value)) return null;
    if (value.type === 'loaded' || value.type === 'ready') return {type:value.type};
    if (value.type === 'error' && 'message' in value && typeof value.message === 'string' && value.message.length <= 2048) return {type:'error',message:value.message};
    if (!('id' in value) || !Number.isSafeInteger(value.id) || Number(value.id) < 0) return null;
    const move = (m: unknown) => typeof m === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m);
    if (value.type === 'bestmove' && 'bestMove' in value && (value.bestMove === null || move(value.bestMove))) return {type:'bestmove',id:Number(value.id),bestMove:value.bestMove as string|null};
    if (value.type === 'info' && 'depth' in value && Number.isInteger(value.depth) && Number(value.depth) >= 0 && Number(value.depth) <= 128
      && 'scoreCp' in value && (value.scoreCp === null || Number.isSafeInteger(value.scoreCp))
      && 'mate' in value && (value.mate === null || Number.isSafeInteger(value.mate))
      && 'pv' in value && Array.isArray(value.pv) && value.pv.length <= 256 && value.pv.every(move)) {
      return {type:'info',id:Number(value.id),depth:Number(value.depth),scoreCp:value.scoreCp as number|null,mate:value.mate as number|null,pv:value.pv};
    }
  } catch { /* Ignore malformed bridge data. */ }
  return null;
}
