import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Tag } from '@/components/ui/Tag';
import { Text } from '@/components/ui/Text';
import { CalendarBadge } from '@/components/ui/CalendarBadge';
import { layout, listCard, useTheme } from '@/styles';
import { formatEntryFee, formatEventBadge, formatEventRating } from '../formatTournament';
import type { Tournament, TournamentPlan } from '../tournamentTypes';

interface TournamentListItemProps {
  tournament: Tournament;
  plan?: TournamentPlan;
  onPress: (tournament: Tournament) => void;
  onSave?: (tournament: Tournament) => void;
  saving?: boolean;
  badges?: string[];
}

export function TournamentListItem({ tournament, plan, onPress, onSave, saving, badges = [] }: TournamentListItemProps) {
  const { colors } = useTheme();
  const badge = formatEventBadge(tournament.startsAt, tournament.timezone || 'Europe/London');
  const types = tournament.types ?? (tournament.type ? [tournament.type] : []);
  const fee = formatEntryFee(tournament.entryFeePence);
  return <View style={{ marginHorizontal: layout.screenGutter, marginBottom: listCard.eventSpacing, borderRadius: listCard.radius, borderWidth: 1, borderColor: colors.hairline, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'stretch' }}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${tournament.name}`} onPress={() => onPress(tournament)}
      style={{ flex: 1, minWidth: 0, flexDirection: 'row', padding: listCard.eventPadding, gap: listCard.eventGap }}>
      <CalendarBadge {...badge} filled />
      <View style={{ flex: 1, minWidth: 0, gap: 7, paddingVertical: 2 }}>
        <Text variant="rowTitle">{tournament.name}</Text>
        {(tournament.venue || tournament.address) && <Text variant="caption" tone="secondary" numberOfLines={2}>{tournament.venue || tournament.address}</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
          {types.map(type => <Tag key={type} label={type} />)}
          {(tournament.ratingSystems.length > 0 || tournament.ratingStatus === 'unrated') && <Tag label={formatEventRating(tournament)} />}
          {fee && <Tag label={fee} />}
          {plan?.going && <Tag label="Going" />}
          {badges.map(label => <Tag key={label} label={label} />)}
        </View>
      </View>
    </Pressable>
    {onSave && <Pressable accessibilityRole="button" accessibilityLabel={`${plan?.saved ? 'Remove saved event' : 'Save event'} ${tournament.name}`} accessibilityState={{ selected: !!plan?.saved, disabled: !!saving }} disabled={saving}
      onPress={() => onSave(tournament)} style={{ width: listCard.eventSaveWidth, minHeight: 48, alignItems: 'center', paddingTop: 16 }}>
      <Svg width={22} height={22} viewBox="0 0 24 24"><Path d="M6 3h12v18l-6-4-6 4z" stroke={plan?.saved ? colors.copper : colors.muted} strokeWidth={1.8} strokeLinejoin="round" fill={plan?.saved ? colors.copper : 'none'} /></Svg>
    </Pressable>}
  </View>;
}
