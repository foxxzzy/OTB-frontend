import { useMemo } from 'react';
import { StyleSheet, type ViewStyle, type TextStyle, type ImageStyle } from 'react-native';

import type { Theme } from './theme';
import { useTheme } from './ThemeProvider';

// Creates a hook returning theme-aware styles, memoised per theme.
//
//   const useStyles = makeStyles((theme) => ({ root: { backgroundColor: theme.colors.background } }));
//   const styles = useStyles();
type NamedStyles<T> = { [K in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function makeStyles<T extends NamedStyles<T>>(factory: (theme: Theme) => T) {
  return function useStyles(): T {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)), [theme]);
  };
}
