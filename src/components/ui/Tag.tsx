import { View } from 'react-native';

import { fontFamily, makeStyles, useTheme } from '@/styles';

import { Text, type TextTone } from './Text';

export type TagVariant = 'outline' | 'filled' | 'inverse';

interface TagProps {
  label: string;
  variant?: TagVariant;
  monospace?: boolean;
  /** Overrides the label colour (e.g. a move classification). */
  tone?: TextTone;
}

/** Small non-interactive label: "You", ECO codes, tournament format chips. */
export function Tag({ label, variant = 'filled', monospace = false, tone }: TagProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const defaultColor = variant === 'inverse' ? colors.background : variant === 'outline' ? colors.textMuted : colors.inkSecondary;

  return (
    <View style={[styles.tag, styles[variant]]}>
      <Text variant={monospace ? 'monoMicro' : 'micro'} tone={tone} color={tone ? undefined : defaultColor} style={monospace ? styles.monoLabel : styles.label}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  tag: {
    alignSelf: 'flex-start',
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  outline: {
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  filled: {
    backgroundColor: theme.colors.chip,
  },
  inverse: {
    backgroundColor: theme.colors.ink,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 3,
  },
  label: {
    fontFamily: fontFamily.medium,
    lineHeight: 13,
  },
  monoLabel: {
    fontFamily: fontFamily.monoMedium,
    fontSize: 10.5,
    lineHeight: 12,
  },
}));
