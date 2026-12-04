import { View } from 'react-native';

import { SectionHeader } from '@/components/layout/SectionHeader';
import { Text } from '@/components/ui/Text';
import type { Game } from '@/features/games/gameTypes';
import { getOpeningRecords } from '@/features/games/gameStats';
import { getGamesPlayed, getScorePercent } from '@/features/openings/openingScore';
import type { OpeningRecord } from '@/features/openings/openingTypes';
import { layout, useTheme } from '@/styles';
import { pluralize } from '@/utils/pluralize';

const TOP_COUNT = 3;

/** The user's most played openings with both colours combined. */
function getTopOpenings(games: Game[]): OpeningRecord[] {
  const byName = new Map<string, OpeningRecord>();
  for (const record of getOpeningRecords(games)) {
    const existing = byName.get(record.name);
    byName.set(
      record.name,
      existing
        ? { ...existing, wins: existing.wins + record.wins, draws: existing.draws + record.draws, losses: existing.losses + record.losses }
        : record,
    );
  }
  return [...byName.values()].sort((a, b) => getGamesPlayed(b) - getGamesPlayed(a)).slice(0, TOP_COUNT);
}

export function TopOpenings({ games, onShowAll }: { games: Game[]; onShowAll: () => void }) {
  const { colors } = useTheme();
  const records = getTopOpenings(games);
  if (records.length === 0) return null;

  return (
    <View style={{ marginTop: 24 }}>
      <SectionHeader title="Openings" action={{ label: 'All openings', onPress: onShowAll }} inset />
      <View style={{ paddingHorizontal: layout.screenGutter }}>
        {records.map((record) => {
          const score = getScorePercent(record);
          return (
            <View key={record.name} style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.hairlineFaint }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <Text variant="bodyStrong" numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>
                  {record.name}
                </Text>
                <Text variant="mono" tone="secondary">
                  {score}%
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 7 }}>
                <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.chip, overflow: 'hidden' }}>
                  <View style={{ width: `${score}%`, height: 4, backgroundColor: colors.accent }} />
                </View>
                <Text variant="micro" tone="muted">
                  {pluralize(getGamesPlayed(record), 'game')}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
