import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { darkTheme, lightTheme, type Theme } from './theme';

export type AppearancePreference = 'system' | 'light' | 'dark';

interface ThemeContextValue {
  theme: Theme;
  appearance: AppearancePreference;
  setAppearance: (preference: AppearancePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

// Resolves the active theme from the device setting, with an in-memory
// override from Settings → Appearance. The override is deliberately not
// persisted during the frontend-shell phase.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [appearance, setAppearance] = useState<AppearancePreference>('system');

  const value = useMemo<ThemeContextValue>(() => {
    const scheme = appearance === 'system' ? (systemScheme ?? 'light') : appearance;
    return { theme: scheme === 'dark' ? darkTheme : lightTheme, appearance, setAppearance };
  }, [appearance, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

function useThemeContext(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}

export function useTheme(): Theme {
  return useThemeContext().theme;
}

export function useAppearance() {
  const { appearance, setAppearance } = useThemeContext();
  return { appearance, setAppearance };
}
