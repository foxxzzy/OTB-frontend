import {ErrorState} from '@/components/ui/RequestFeedback';
import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { listMyGames } from '@/features/games/gameRepository';
import { getOpeningRecords } from '@/features/games/gameStats';
import type { OpeningSide } from '@/features/openings/openingTypes';
import { useFocusedData } from '@/hooks/useFocusedData';
import { layout } from '@/styles';
import { pluralize } from '@/utils/pluralize';

import { OpeningResultRow } from './components/OpeningResultRow';

// Score bars split win/draw/loss. Small samples flagged in words. Derived
// from the user's games by ECO family; games without an ECO are left out.
export function OpeningsScreen() {
  const [side, setSide] = useState<OpeningSide>('white');
  const { state, reload } = useFocusedData(listMyGames, 'We couldn’t load your games.');
  const games = state.status === 'ready' ? state.data : [];
  const records = getOpeningRecords(games).filter((record) => record.side === side);
  const gamesWithOpening = games.filter((game) => game.moves.length>0 && game.eco).length;

  return (
    <Screen header={<ScreenHeader backLabel="Home" />}>
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 8 }}>
        <Text variant="pageTitle" accessibilityRole="header">
          Openings
        </Text>
        <Text variant="footnote" tone="muted" style={{ marginTop: 5 }}>
          {pluralize(gamesWithOpening, 'game')} with an opening recorded. Percentages are win rates — small samples
          move a lot.
        </Text>
      </View>
      <SegmentedControl
        fill
        options={[
          { value: 'white', label: 'As White' },
          { value: 'black', label: 'As Black' },
        ]}
        value={side}
        onChange={setSide}
        style={{ marginHorizontal: layout.screenGutter, marginTop: 16 }}
      />
      {state.status === 'loading' && <LoadingState variant="games" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load your games" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' && records.length === 0 && (
        <EmptyState
          title="No openings yet"
          message={`Games you play ${side === 'white' ? 'as White' : 'as Black'} with an opening (ECO) recorded appear here.`}
        />
      )}
      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 8 }}>
        {records.map((record) => (
          <OpeningResultRow key={record.name} record={record} />
        ))}
      </View>
    </Screen>
  );
}
