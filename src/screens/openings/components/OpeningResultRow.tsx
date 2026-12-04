import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { getGamesPlayed } from '@/features/openings/openingScore';
import type { OpeningRecord } from '@/features/openings/openingTypes';
import { makeStyles } from '@/styles';
import { pluralize } from '@/utils/pluralize';

/** One opening: score, games played, and a win/draw/loss bar. */
export function OpeningResultRow({ record }: { record: OpeningRecord }) {
  const styles = useStyles();
  const games = getGamesPlayed(record);
  const breakdown = [
    record.wins > 0 && pluralize(record.wins, 'win'),
    record.draws > 0 && pluralize(record.draws, 'draw'),
    record.losses > 0 && pluralize(record.losses, 'loss', 'losses'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <View style={styles.name}>
          <Text variant="rowTitleMedium">{record.name}</Text>
          {!!record.ecoCodes?.length && <Text variant="micro" tone="muted">{record.ecoCodes.join(' · ')}</Text>}
        </View>
        <View style={styles.score}>
          <Text variant="monoLarge" >
            {Math.round(record.wins / games * 100)}%
          </Text>
          <Text variant="micro" tone="muted" style={styles.games}>
            {pluralize(games, 'game')} · wins
          </Text>
        </View>
      </View>
      <View style={styles.bar} accessibilityLabel={breakdown}>
        <View style={[styles.win, { flex: record.wins }]} />
        <View style={[styles.draw, { flex: record.draws }]} />
        <View style={[styles.loss, { flex: record.losses }]} />
      </View>
      <Text variant="micro" tone="muted" style={styles.breakdown}>
        {breakdown}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.hairlineFaint,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  name: {
    flexShrink: 1,
  },
  score: {
    alignItems: 'flex-end',
  },
  games: {
    marginTop: 4,
  },
  bar: {
    flexDirection: 'row',
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 9,
    backgroundColor: theme.colors.chip,
  },
  win: {
    backgroundColor: theme.colors.win,
  },
  draw: {
    backgroundColor: theme.colors.muted,
    opacity: 0.5,
  },
  loss: {
    backgroundColor: theme.colors.loss,
  },
  breakdown: {
    marginTop: 7,
  },
}));
