import { View } from 'react-native';

import { Text } from './Text';
import { useTheme,listCard } from '@/styles';

interface CalendarBadgeProps {
  month: string;
  day: string;
  size?: 'regular' | 'small';
  weekday?: string;
  filled?: boolean;
}

/** "OCT / 11" date block shown beside upcoming events. */
export function CalendarBadge({ month, day, size = 'regular', weekday, filled = false }: CalendarBadgeProps) {
  const { colors } = useTheme();
  const dayFontSize = size === 'regular' ? 24 : 22;
  return (
    <View style={{ width: filled ? undefined : size === 'regular' ? 52 : 46, minWidth: filled ? listCard.dateWidth : undefined,
      flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: filled ? listCard.dateRadius : undefined,
      backgroundColor: filled ? colors.copperTint : undefined, paddingVertical: filled ? listCard.datePaddingVertical : 0, paddingHorizontal: filled ? 8 : 0 }}>
      <Text variant="micro" tone={filled ? 'copper' : 'muted'} style={{ fontSize: 11, lineHeight: 14 }}>
        {month}
      </Text>
      <Text
        variant="rowTitle"
        style={{ fontSize: dayFontSize, lineHeight: dayFontSize * 1.1, marginTop: 3, fontVariant: ['tabular-nums'] }}
      >
        {day}
      </Text>
      {weekday && <Text variant="micro" tone="muted" style={{ marginTop: 3 }}>{weekday}</Text>}
    </View>
  );
}
