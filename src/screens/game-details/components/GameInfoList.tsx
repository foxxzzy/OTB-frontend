import { View } from 'react-native';

import { DividedSection } from '@/components/layout/DividedSection';
import { KeyValueRow } from '@/components/ui/KeyValueRow';
import { Text } from '@/components/ui/Text';
import type { Game } from '@/features/games/gameTypes';
import { ScoresheetThumbnail } from '@/features/scanning/components/ScoresheetThumbnail';
import { pluralize } from '@/utils/pluralize';

/** Time control, rating and the original scoresheet pages. */
export function GameInfoList({ game }: { game: Game }) {
  const hasScoresheet = game.scoresheetPageCount > 0;
  const rows = [
    game.timeControl ? { label: 'Time control', value: game.timeControl } : null,
    { label: 'Rated', value: game.ratingSystem ?? 'Unrated' },
  ].filter((row) => row !== null);

  return (
    <DividedSection spacing={16}>
      {rows.map((row, index) => (
        <KeyValueRow key={row.label} label={row.label} value={row.value} isLast={!hasScoresheet && index === rows.length - 1} />
      ))}
      {hasScoresheet && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingVertical: 9 }}>
          <Text variant="detail" tone="muted" style={{ paddingTop: 2 }}>
            Scoresheet
          </Text>
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
            <Text variant="footnote" tone="muted" style={{ fontSize: 12 }}>
              {pluralize(game.scoresheetPageCount, 'page')}
            </Text>
            {Array.from({ length: game.scoresheetPageCount }, (_, index) => (
              <ScoresheetThumbnail key={index} />
            ))}
          </View>
        </View>
      )}
    </DividedSection>
  );
}
