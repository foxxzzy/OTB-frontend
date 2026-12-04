import type { TextStyle } from 'react-native';

// Custom fonts in React Native need one family name per weight (fontWeight
// does not select a weight of a custom font). These names match the fonts
// loaded in `app/providers/useAppFonts.ts`.
export const fontFamily = {
  regular: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semiBold: 'SchibstedGrotesk_600SemiBold',
  bold: 'SchibstedGrotesk_700Bold',
  mono: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
} as const;

function style(
  family: string,
  fontSize: number,
  lineHeightRatio: number,
  letterSpacing = 0,
): TextStyle {
  return { fontFamily: family, fontSize, lineHeight: Math.round(fontSize * lineHeightRatio), letterSpacing };
}

// Type scale distilled from the design. Screens pick a variant by role
// (e.g. `screenTitle`, `sectionLabel`) instead of setting sizes directly.
export const textVariants = {
  displayTitle: style(fontFamily.bold, 32, 1.14, -0.6),
  resultTitle: style(fontFamily.bold, 30, 1.15, -0.6),
  screenTitle: style(fontFamily.bold, 26, 1.2, -0.4),
  pageTitle: style(fontFamily.bold, 24, 1.2, -0.3),
  headline: style(fontFamily.bold, 21, 1.25, -0.3),
  sheetTitle: style(fontFamily.bold, 18, 1.2),
  playerName: style(fontFamily.semiBold, 17, 1.25),
  rowTitle: style(fontFamily.semiBold, 15, 1.3),
  rowTitleMedium: style(fontFamily.medium, 14.5, 1.3),
  body: style(fontFamily.regular, 14.5, 1.55),
  bodyStrong: style(fontFamily.medium, 14.5, 1.35),
  detail: style(fontFamily.regular, 13.5, 1.45),
  detailStrong: style(fontFamily.medium, 13.5, 1.35),
  sectionLabel: style(fontFamily.semiBold, 13, 1.2),
  caption: style(fontFamily.regular, 13, 1.5),
  footnote: style(fontFamily.regular, 12.5, 1.4),
  micro: style(fontFamily.regular, 11.5, 1.3),
  tabLabel: style(fontFamily.medium, 10.5, 1),
  eyebrow: style(fontFamily.monoMedium, 12, 1, 0.7),
  monoLarge: style(fontFamily.monoMedium, 15, 1.2),
  monoMove: style(fontFamily.monoMedium, 14, 1),
  mono: style(fontFamily.monoMedium, 13, 1.3),
  monoSmall: style(fontFamily.monoMedium, 12, 1.3),
  monoMicro: style(fontFamily.mono, 11, 1.2),
  score: {
    fontFamily: fontFamily.semiBold,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  } as TextStyle,
  statNumber: {
    fontFamily: fontFamily.semiBold,
    fontSize: 26,
    lineHeight: 30,
    fontVariant: ['tabular-nums'],
  } as TextStyle,
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textVariants;
