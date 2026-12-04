import { useNavigation } from '@react-navigation/native';
import { Pressable, View } from 'react-native';

import { CalendarBadge } from '@/components/ui/CalendarBadge';
import { Text } from '@/components/ui/Text';
import { formatEventBadge, formatStartTime } from '@/features/tournaments/formatTournament';
import { CompactFixture } from '@/screens/club/components/FixtureCard';
import { layout, useTheme } from '@/styles';
import type { UpcomingItem } from '../upcomingItems';

export function UpcomingListItem({ item }: { item: UpcomingItem }) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  if (item.kind === 'fixture') return <View style={{ paddingHorizontal: layout.screenGutter }}><CompactFixture fixture={item.fixture} /></View>;
  const { tournament, plan, clubName } = item.event;
  const badge = formatEventBadge(tournament.startsAt, tournament.timezone);
  const subtitle = [clubName ?? (plan.going ? 'You’re going' : 'Saved'), tournament.venue,
    !tournament.allDay && formatStartTime(tournament.startsAt, tournament.timezone)].filter(Boolean).join(' · ');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${tournament.name}`}
      onPress={() => navigation.navigate('Tournament', { tournamentId: tournament.id })}
      style={({ pressed }) => ({ marginHorizontal: layout.screenGutter, marginBottom: 10, padding: 12,
        flexDirection: 'row', gap: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.hairline,
        backgroundColor: colors.surface, opacity: pressed ? 0.65 : 1 })}>
      <CalendarBadge {...badge} filled />
      <View style={{ flex: 1, minWidth: 0, paddingVertical: 6, gap: 5 }}>
        <Text variant="rowTitle">{tournament.name}</Text>
        <Text variant="caption" tone="secondary">{subtitle}</Text>
      </View>
    </Pressable>
  );
}
