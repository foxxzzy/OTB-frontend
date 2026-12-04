import { Pressable } from 'react-native';

import { makeStyles, useTheme } from '@/styles';

import { Text } from './Text';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

/** Selectable pill used for filter options. */
export function Chip({ label, selected, onPress }: ChipProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && (selected?{borderColor:colors.copperPressed}:{ backgroundColor: colors.chip })]}
    >
      <Text variant="detailStrong" color={selected ? colors.copper : colors.ink} style={styles.label}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  chip: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  selected: {
    backgroundColor: theme.colors.copperTint,
    borderColor: theme.colors.copper,
  },
  label: {
    fontSize: 13,
  },
}));
