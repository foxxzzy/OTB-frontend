import type { Ref } from 'react';

import type { EngineCommand, EnginePageEvent } from './webview/engineBridge';

/** Imperative handle to the hidden page that runs Stockfish. */
export interface EngineHostHandle {
  send: (command: EngineCommand) => void;
}

export interface EngineHostProps {
  ref?: Ref<EngineHostHandle>;
  onEvent: (event: EnginePageEvent) => void;
}
