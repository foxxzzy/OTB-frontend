import { View } from 'react-native';

import { SectionHeader } from '@/components/layout/SectionHeader';
import { Text } from '@/components/ui/Text';
import { eventHistory } from '@/mocks/profile'; // Replace with the events API.
import { layout, useTheme } from '@/styles';

export function EventHistory() {
  const { colors } = useTheme();
  return (
    <View style={{ marginTop: 24 }}>
      <SectionHeader title="Events" inset style={{ paddingBottom: 8 }} />
      {eventHistory.map((event) => (
        <View
          key={event.name}
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 14,
            paddingVertical: 11,
            paddingHorizontal: layout.screenGutter,
            borderBottomWidth: 1,
            borderBottomColor: colors.hairlineFaint,
          }}
        >
          <View style={{ flexShrink: 1 }}>
            <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 14 }}>
              {event.name}
            </Text>
            <Text variant="micro" tone="muted" style={{ fontSize: 12, marginTop: 3 }}>
              {event.dates}
            </Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text variant="mono" style={{ fontSize: 14 }}>
              {event.score}
            </Text>
            <Text variant="micro" tone="muted" style={{ marginTop: 3 }}>
              {event.placing}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
