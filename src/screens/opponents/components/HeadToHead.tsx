import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { Stat } from '@/components/ui/Stat';
import { Text } from '@/components/ui/Text';
import type { GameRecord } from '@/features/games/gameStats';
import { formatLongDate } from '@/utils/formatDate';

interface HeadToHeadProps {
  /** Null when the user has never played this person. */
  record: (GameRecord & { latestPlayedOn: string }) | null;
}

/** Wins / draws / losses against this player. */
export function HeadToHead({ record }: HeadToHeadProps) {
  return (
    <DividedSection spacing={24}>
      <Text variant="sectionLabel">Head to head</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 22, marginTop: 14 }}>
        <Stat value={record?.wins ?? 0} label="you won" />
        <Stat value={record?.draws ?? 0} label="drawn" />
        <Stat value={record?.losses ?? 0} label="they won" />
      </View>
      {record ? (
        <Text variant="caption" tone="secondary" style={{ marginTop: 12 }}>
          {record.games} {record.games === 1 ? 'game' : 'games'}, most recently on {formatLongDate(record.latestPlayedOn)}.
        </Text>
      ) : null}
    </DividedSection>
  );
}
