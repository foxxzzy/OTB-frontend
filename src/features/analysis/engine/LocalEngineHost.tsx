// Hosts the Stockfish page on iOS / Android: a hidden WebView loading the
// self-contained engine page (webview/engineHtml.generated.ts). Stockfish runs
// as WASM on the WebView's JavaScript thread, off the React Native thread.
// Unmounting destroys the WebView and the engine with it.

import { useCallback, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { EngineHostProps } from './engineHostTypes';
import { ENGINE_PAGE_GLOBAL, parseEnginePageEvent } from './webview/engineBridge';
import { ENGINE_PAGE_HTML } from './webview/engineHtml.generated';

export function LocalEngineHost({ ref, onEvent }: EngineHostProps) {
  const webViewRef = useRef<WebView<unknown>>(null);

  useImperativeHandle(ref, () => ({
    send: (command) =>
      webViewRef.current?.injectJavaScript(`window.${ENGINE_PAGE_GLOBAL}.receive(${JSON.stringify(command)}); true;`),
  }));

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => { const message = parseEnginePageEvent(event.nativeEvent.data); if (message) onEvent(message); },
    [onEvent],
  );

  return (
    <WebView<unknown>
      ref={webViewRef}
      source={{ html: ENGINE_PAGE_HTML }}
      originWhitelist={['*']}
      onShouldStartLoadWithRequest={(request:{url:string}) => request.url === 'about:blank'}
      allowFileAccess={false}
      allowFileAccessFromFileURLs={false}
      allowUniversalAccessFromFileURLs={false}
      mixedContentMode="never"
      javaScriptCanOpenWindowsAutomatically={false}
      onOpenWindow={() => {}}
      onMessage={handleMessage}
      onError={() => onEvent({ type: 'error', message: 'The engine page failed to load.' })}
      javaScriptEnabled
      style={styles.hidden}
      containerStyle={styles.hidden}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

// Kept in the view hierarchy (so it keeps running) but invisible.
const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
