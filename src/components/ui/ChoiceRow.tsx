import { Pressable, View } from 'react-native';

import { layout, makeStyles, useTheme } from '@/styles';

import { CheckIcon } from './icons';
import { Text } from './Text';

interface ChoiceRowProps {
  label: string;
  description?: string;
  selected: boolean;
  onPress: () => void;
}

/** One option in a single-choice list; the selected row shows a tick. */
export function ChoiceRow({ label, description, selected, onPress }: ChoiceRowProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.chip }]}
    >
      <View style={styles.text}>
        <Text variant="bodyStrong">{label}</Text>
        {description ? (
          <Text variant="footnote" tone="muted" style={styles.description}>
            {description}
          </Text>
        ) : null}
      </View>
      <View style={styles.tick}>{selected && <CheckIcon color={colors.copper} size={16} />}</View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 52,
    paddingVertical: 10,
    paddingHorizontal: layout.screenGutter,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  text: {
    flex: 1,
    minWidth: 0,
  },
  description: {
    marginTop: 2,
  },
  tick: {
    width: 20,
    alignItems: 'center',
  },
}));
