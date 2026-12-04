import { Pressable, View } from 'react-native';

import { Chevron } from '@/components/ui/Chevron';
import { Text } from '@/components/ui/Text';
import { makeStyles } from '@/styles';

interface OpponentFieldProps {
  name: string | null;
  /** "@username" when the opponent is an app user. */
  handle?: string | null;
  onPress: () => void;
  disabled?: boolean;
}

/** Looks like a text field; opens the opponent picker. */
export function OpponentField({ name, handle = null, onPress, disabled = false }: OpponentFieldProps) {
  const styles = useStyles();
  return (
    <Pressable testID="game-opponent" accessibilityRole="button" accessibilityLabel="Opponent" onPress={onPress} disabled={disabled} style={styles.field}>
      <View style={styles.text}>
        <Text variant="bodyStrong" tone={name ? 'primary' : 'muted'} numberOfLines={1} style={styles.label}>
          {name ?? 'Choose opponent'}
        </Text>
        {handle && (
          <Text variant="footnote" tone="muted" numberOfLines={1}>
            {handle}
          </Text>
        )}
      </View>
      <Chevron />
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  field: {
    minHeight: 48,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: theme.colors.hairline,
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
  },
  text: {
    flexShrink: 1,
    minWidth: 0,
  },
  label: {
    fontSize: 15,
  },
}));
