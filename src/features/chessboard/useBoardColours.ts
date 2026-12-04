import { useMemo } from 'react';

import { useTheme } from '@/styles';

import type { BoardColours } from './chessBoardTypes';

export function useBoardColours(): BoardColours {
  const { colors } = useTheme();
  return useMemo(
    () => ({
      light: colors.boardLight,
      dark: colors.boardDark,
      lastMove: colors.accentSoft,
      // Each coordinate sits on a square of the opposite shade.
      coordinateOnLight: colors.boardDark,
      coordinateOnDark: colors.boardLight,
    }),
    [colors],
  );
}
