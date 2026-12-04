// Hosts the Stockfish page on web: a hidden, sandboxed iframe loading the same
// self-contained engine page as native. Commands and results travel by
// postMessage. Unmounting removes the iframe and the engine with it.

import { useEffect, useImperativeHandle, useRef, useState } from 'react';

import type { EngineHostProps } from './engineHostTypes';
import { parseEnginePageEvent } from './webview/engineBridge';
import { ENGINE_PAGE_HTML } from './webview/engineHtml.generated';

export function LocalEngineHost({ ref, onEvent }: EngineHostProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(new Blob([ENGINE_PAGE_HTML], { type: 'text/html' }));
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || typeof event.data !== 'string') return;
      const message = parseEnginePageEvent(event.data);
      if (message) onEvent(message);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [onEvent]);

  useImperativeHandle(ref, () => ({
    send: (command) => frameRef.current?.contentWindow?.postMessage(JSON.stringify(command), '*'),
  }));

  if (!src) return null;
  return (
    <iframe
      ref={frameRef}
      src={src}
      title="Chess engine"
      // Scripts only: the engine page gets no access to the app's origin.
      sandbox="allow-scripts"
      aria-hidden
      tabIndex={-1}
      style={{ position: 'absolute', width: 1, height: 1, opacity: 0, border: 0, pointerEvents: 'none' }}
    />
  );
}
