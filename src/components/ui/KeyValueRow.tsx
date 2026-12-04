import { View } from 'react-native';

import { makeStyles } from '@/styles';

import { Text } from './Text';

interface KeyValueRowProps {
  label: string;
  value: string;
  /** Hide the bottom divider on the final row of a group. */
  isLast?: boolean;
  monospaceValue?: boolean;
}

/** "Time control ........ 90 min + 30 sec" style row used in detail lists. */
export function KeyValueRow({ label, value, isLast = false, monospaceValue = false }: KeyValueRowProps) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !isLast && styles.divider]}>
      <Text variant="detail" tone="muted" style={styles.label}>
        {label}
      </Text>
      <Text variant={monospaceValue ? 'mono' : 'detailStrong'} style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 9,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  label: {
    flexShrink: 0,
  },
  value: {
    flexShrink: 1,
    textAlign: 'right',
  },
}));
