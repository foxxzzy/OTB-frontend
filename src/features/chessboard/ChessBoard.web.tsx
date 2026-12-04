// Application-level chessboard (web build).
//
// Same contract as ChessBoard.tsx, but on the web Chessground can be mounted
// directly into a DOM element, so no WebView is needed. Keep both files in
// step: they must accept the same props and render the same board.

import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { buildBoardThemeCss, toBoardRenderState, toChessgroundConfig, withMoveHandler } from './chessBoardConfig';
import type { ChessBoardProps } from './chessBoardTypes';
import { useBoardColours } from './useBoardColours';
import { CHESSGROUND_CSS } from './webview/boardHtml.generated';

const STYLE_ELEMENT_ID = 'otb-chessground-css';

function ensureChessgroundCss() {
  if (document.getElementById(STYLE_ELEMENT_ID)) return;
  const element = document.createElement('style');
  element.id = STYLE_ELEMENT_ID;
  element.textContent = CHESSGROUND_CSS;
  document.head.appendChild(element);
}

export function ChessBoard(props: ChessBoardProps) {
  const { style, accessibilityLabel = 'Chess board' } = props;
  const elementRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const colours = useBoardColours();
  const themeCss = useMemo(() => buildBoardThemeCss(colours), [colours]);

  // Read through a ref so a new callback identity doesn't reconfigure the board.
  const onMoveRef = useRef(props.onMove);
  onMoveRef.current = props.onMove;

  const config = useMemo(
    () => withMoveHandler(toChessgroundConfig(toBoardRenderState(props)), (from, to) => onMoveRef.current?.(from, to)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.fen, props.orientation, props.lastMove?.[0], props.lastMove?.[1], props.showCoordinates, props.check, props.moveInput, props.syncKey],
  );

  // Chessground only attaches its input handlers when a board is created
  // interactive, so a board that switches between view-only and interactive
  // is recreated. Other changes go through `set`.
  const isInteractive = Boolean(props.moveInput);
  useEffect(() => {
    ensureChessgroundCss();
    if (!elementRef.current) return;
    apiRef.current = Chessground(elementRef.current, config);
    return () => {
      apiRef.current?.destroy();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInteractive]);

  useEffect(() => {
    apiRef.current?.set(config);
  }, [config]);

  return (
    <View
      style={[styles.container, style]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <style>{themeCss}</style>
      <div ref={elementRef} style={{ width: '100%', height: '100%' }} />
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
});
