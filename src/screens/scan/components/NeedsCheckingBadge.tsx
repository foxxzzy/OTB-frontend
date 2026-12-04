import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/styles';

/** Outlined "?" marking moves the reader was unsure about. */
export function NeedsCheckingBadge() {
  const { colors } = useTheme();
  return (
    <View
      style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: colors.warning, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text variant="sectionLabel" tone="warning" style={{ fontSize: 10, lineHeight: 11 }}>
        ?
      </Text>
    </View>
  );
}
