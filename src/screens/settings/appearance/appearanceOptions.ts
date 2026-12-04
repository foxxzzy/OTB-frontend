import type { AppearancePreference } from '@/styles';

export const APPEARANCE_LABELS: Record<AppearancePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

export const APPEARANCE_DESCRIPTIONS: Record<AppearancePreference, string> = {
  system: 'Follow your device setting',
  light: 'Always use the light theme',
  dark: 'Always use the dark theme',
};
