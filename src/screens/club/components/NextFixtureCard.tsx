import { Pressable, View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { CalendarBadge } from '@/components/ui/CalendarBadge';
import { Chevron } from '@/components/ui/Chevron';
import { Text } from '@/components/ui/Text';
import type { Fixture } from '@/features/club/clubTypes';
import { useTheme } from '@/styles';
import { formatCalendarBadge } from '@/utils/formatDate';

interface NextFixtureCardProps {
  fixture: Fixture;
  onPress: () => void;
}

export function NextFixtureCard({ fixture, onPress }: NextFixtureCardProps) {
  const { colors } = useTheme();
  const badge = formatCalendarBadge(fixture.date);

  return (
    <DividedSection spacing={24}>
      <Text variant="sectionLabel">Next fixture</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10, opacity: pressed ? 0.6 : 1 })}
      >
        <CalendarBadge month={badge.month} day={badge.day} size="small" />
        <View style={{ flex: 1, minWidth: 0, paddingVertical: 4, paddingLeft: 14, borderLeftWidth: 1, borderLeftColor: colors.hairlineFaint }}>
          <Text variant="rowTitle">
            {fixture.homeTeam} vs {fixture.awayTeam}
          </Text>
          <Text variant="footnote" tone="muted" style={{ marginTop: 3 }}>
            {fixture.dayLabel} {fixture.startTime} · {fixture.venueShortName} · {fixture.isHome ? 'home' : 'away'}
          </Text>
        </View>
        <Chevron />
      </Pressable>
    </DividedSection>
  );
}
