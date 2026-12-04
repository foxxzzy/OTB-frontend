// Makes the local Stockfish engine available to a screen. Mount it only where
// analysis is shown: the engine starts with the provider and is torn down
// (page, WASM memory, any search) when the provider unmounts.

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import type { EngineHostHandle } from './engineHostTypes';
import { LocalEngineHost } from './LocalEngineHost';
import { StockfishClient } from './stockfishClient';
import type { EngineStatus } from './stockfishTypes';
import type { EnginePageEvent } from './webview/engineBridge';

/** Give up on an engine that hasn't started by then (e.g. no WebAssembly). */
const START_TIMEOUT_MS = 30_000;

interface LocalEngineContextValue {
  client: StockfishClient | null;
  status: EngineStatus;
}

const LocalEngineContext = createContext<LocalEngineContextValue>({ client: null, status: 'failed' });

export function LocalEngineProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<EngineHostHandle>(null);
  const clientRef = useRef<StockfishClient | null>(null);
  const [client, setClient] = useState<StockfishClient | null>(null);
  const [status, setStatus] = useState<EngineStatus>('starting');

  useEffect(() => {
    const created = new StockfishClient((command) => hostRef.current?.send(command), setStatus);
    clientRef.current = created;
    setClient(created);
    const timeout = setTimeout(() => {
      if (created.getStatus() === 'starting') created.receive({ type: 'error', message: 'The engine took too long to start.' });
    }, START_TIMEOUT_MS);
    return () => {
      clearTimeout(timeout);
      created.dispose();
      clientRef.current = null;
    };
  }, []);

  const handleEvent = useCallback((event: EnginePageEvent) => {
    if (event.type === 'error') console.warn('[LocalEngine]', event.message);
    clientRef.current?.receive(event);
  }, []);

  return (
    <LocalEngineContext.Provider value={{ client, status }}>
      {children}
      <LocalEngineHost ref={hostRef} onEvent={handleEvent} />
    </LocalEngineContext.Provider>
  );
}

export function useLocalEngine(): LocalEngineContextValue {
  return useContext(LocalEngineContext);
}
