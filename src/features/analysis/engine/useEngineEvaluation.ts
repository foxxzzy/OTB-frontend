import { useEffect, useState } from 'react';

import { ENGINE_CONFIG } from './engineConfig';
import { useLocalEngine } from './LocalEngineProvider';
import type { EngineEvaluation, EngineStatus } from './stockfishTypes';

export interface EngineEvaluationState {
  status: EngineStatus;
  /** Latest evaluation of exactly this position, or null while none has arrived. */
  evaluation: EngineEvaluation | null;
}

/**
 * Evaluates `fen` with the local engine while it is on screen. Changing the
 * position cancels the previous search; results for any other position are
 * never returned. Pass null to stop analysing.
 */
export function useEngineEvaluation(fen: string | null): EngineEvaluationState {
  const { client, status } = useLocalEngine();
  const [evaluation, setEvaluation] = useState<EngineEvaluation | null>(null);

  useEffect(() => {
    setEvaluation(null);
    if (!client || !fen) return;
    let cancel: (() => void) | undefined;
    // Stepping through moves quickly shouldn't start a search per position.
    const timer = setTimeout(() => {
      cancel = client.analysePosition(fen, setEvaluation);
    }, ENGINE_CONFIG.debounceMs);
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [client, fen]);

  return { status, evaluation: evaluation?.fen === fen ? evaluation : null };
}
