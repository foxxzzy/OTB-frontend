import { Pressable, View } from 'react-native';

import { makeStyles, useTheme } from '@/styles';

import { Chevron } from './Chevron';
import { Text } from './Text';

interface NavigationRowProps {
  label: string;
  /** Current value shown before the chevron, e.g. "System". */
  value?: string;
  detail?: string;
  onPress: () => void;
  tone?: 'default' | 'destructive';
  showChevron?: boolean;
  /** Draw a top border as well (for standalone rows). */
  bordered?: boolean;
}

/** Full-width tappable list row, as used in Settings. */
export function NavigationRow({ label, value, detail, onPress, tone = 'default', showChevron = true, bordered = false }: NavigationRowProps) {
  const styles = useStyles();
  const { colors } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, bordered && styles.bordered, pressed && { backgroundColor: colors.chip }]}
    >
      <View style={{ flex: 1, minWidth: 0, paddingVertical: detail ? 10 : 0 }}>
        <Text variant="bodyStrong" color={tone === 'destructive' ? colors.lossText : colors.ink}>{label}</Text>
        {detail && <Text variant="caption" tone="muted" style={{ marginTop: 4 }}>{detail}</Text>}
      </View>
      <View style={styles.trailing}>
        {value ? (
          <Text variant="caption" tone="muted">
            {value}
          </Text>
        ) : null}
        {showChevron && <Chevron color={tone==='destructive'?colors.lossText:colors.copper}/>}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 50,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  bordered: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.hairlineFaint,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
}));
