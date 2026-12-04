import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { textVariants, useTheme, type ColorPalette, type TextVariant } from '@/styles';

export type TextTone = 'primary' | 'secondary' | 'muted' | 'accent' | 'win' | 'loss' | 'warning' | 'onAccent' | 'copper';

const TONE_TO_COLOR: Record<TextTone, keyof ColorPalette> = {
  primary: 'ink',
  secondary: 'inkSecondary',
  muted: 'textMuted',
  accent: 'accent',
  win: 'win',
  loss: 'lossText',
  warning: 'warningText',
  onAccent: 'onAccent',
  copper:'copper',
};

export interface TextProps extends NativeTextProps {
  variant?: TextVariant;
  tone?: TextTone;
  /** Escape hatch for colours outside the tone set (e.g. the always-dark camera). */
  color?: string;
  align?: 'left' | 'center' | 'right';
}

// All app text goes through this component so type styles and colours come
// from the design tokens.
export function Text({ variant = 'body', tone = 'primary', color, align, style, ...rest }: TextProps) {
  const { colors } = useTheme();
  return (
    <NativeText
      style={[
        textVariants[variant],
        { color: color ?? (colors[TONE_TO_COLOR[tone]] as string) },
        align && { textAlign: align },
        style,
      ]}
      {...rest}
    />
  );
}
