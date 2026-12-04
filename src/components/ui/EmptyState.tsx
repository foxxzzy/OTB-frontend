import { View } from 'react-native';

import { Button } from './Button';
import { Text } from './Text';

interface EmptyStateProps {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
}

/** Centred message for lists with nothing to show. */
export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View style={{ paddingVertical: 56, paddingHorizontal: 32, alignItems: 'center' }}>
      <Text variant="rowTitle" align="center" style={{ fontSize: 16 }}>
        {title}
      </Text>
      <Text variant="detail" tone="muted" align="center" style={{ marginTop: 8, marginBottom: action ? 18 : 0 }}>
        {message}
      </Text>
      {action && <Button variant="secondary" size="small" label={action.label} onPress={action.onPress} />}
    </View>
  );
}
