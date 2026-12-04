// Application-level chessboard (iOS / Android).
//
// This component intentionally wraps Chessground — the board used by
// Lichess — so the rest of the application stays independent of the
// underlying board library. Screens only ever render <ChessBoard />.
//
// Chessground is a DOM library, so on native it runs inside a WebView that
// loads a self-contained HTML page (webview/boardHtml.generated.ts). Board
// state is pushed into the page through a small bridge (webview/boardBridge.ts).
// The web build uses ChessBoard.web.tsx, which mounts Chessground directly.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { buildBoardThemeCss, toBoardRenderState } from './chessBoardConfig';
import type { ChessBoardProps } from './chessBoardTypes';
import { useBoardColours } from './useBoardColours';
import { BOARD_PAGE_GLOBAL, parseBoardPageEvent, type BoardRenderCommand } from './webview/boardBridge';
import { BOARD_PAGE_HTML } from './webview/boardHtml.generated';

export function ChessBoard(props: ChessBoardProps) {
  const { style, accessibilityLabel = 'Chess board' } = props;
  const webViewRef = useRef<WebView<unknown>>(null);
  const [isPageReady, setIsPageReady] = useState(false);
  const [size, setSize] = useState(0);
  const colours = useBoardColours();

  const command = useMemo<BoardRenderCommand>(
    () => ({ state: toBoardRenderState(props), themeCss: buildBoardThemeCss(colours) }),
    // Depend on the individual values so a new `lastMove` array with the
    // same squares does not trigger a re-render inside the WebView.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.fen, props.orientation, props.lastMove?.[0], props.lastMove?.[1], props.showCoordinates, props.check, props.moveInput, props.syncKey, colours],
  );
  // Read through a ref so a new callback identity doesn't re-render the page.
  const onMoveRef = useRef(props.onMove);
  onMoveRef.current = props.onMove;

  useEffect(() => {
    if (!isPageReady) return;
    webViewRef.current?.injectJavaScript(
      `window.${BOARD_PAGE_GLOBAL}.render(${JSON.stringify(command)}); true;`,
    );
  }, [command, isPageReady]);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    const message = parseBoardPageEvent(event.nativeEvent.data);
    if (!message) return;
    if (message.type === 'ready') setIsPageReady(true);
    if (message.type === 'move') onMoveRef.current?.(message.from, message.to);
    if (message.type === 'error') console.warn('[ChessBoard]', message.message);
  }, []);

  // The board is square: its height follows the width it is given.
  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setSize(Math.round(event.nativeEvent.layout.width));
  }, []);

  return (
    <View
      style={[styles.container, style]}
      onLayout={handleLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      // View-only boards let touches fall through to the surrounding scroll view.
      pointerEvents={props.moveInput ? 'auto' : 'none'}
    >
      {size > 0 && (
        <WebView<unknown>
          ref={webViewRef}
          source={{ html: BOARD_PAGE_HTML }}
          originWhitelist={['*']}
          onShouldStartLoadWithRequest={(request:{url:string}) => request.url === 'about:blank'}
          allowFileAccess={false}
          allowFileAccessFromFileURLs={false}
          allowUniversalAccessFromFileURLs={false}
          mixedContentMode="never"
          javaScriptCanOpenWindowsAutomatically={false}
          onOpenWindow={() => {}}
          onMessage={handleMessage}
          style={[styles.webView, { width: size, height: size }]}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          javaScriptEnabled
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 3,
    overflow: 'hidden',
  },
  webView: {
    backgroundColor: 'transparent',
  },
});
