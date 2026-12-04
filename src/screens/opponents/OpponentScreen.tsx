import {ErrorState} from '@/components/ui/RequestFeedback';
import { useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { View } from 'react-native';

import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { SectionHeader } from '@/components/layout/SectionHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { ToggleButton } from '@/components/ui/ToggleButton';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { useAuth } from '@/features/auth/useAuth';
import { GameRow } from '@/features/games/components/GameRow';
import { getOpponentTendencies } from '@/features/games/gameStats';
import { getFirstName } from '@/features/players/playerNames';
import { isManualPlayer } from '@/features/players/playerTypes';
import { layout } from '@/styles';

import { HeadToHead } from './components/HeadToHead';
import { NoGamesTogether } from './components/NoGamesTogether';
import { OpponentHeader } from './components/OpponentHeader';
import { OpponentTendencies } from './components/OpponentTendencies';
import { RenamePlayerSheet } from './components/RenamePlayerSheet';
import { LinkPlayerAccountSheet } from './components/LinkPlayerAccountSheet';
import { useOpponentData } from './useOpponentData';

// Head-to-head as numbers, not cards. Built only from the user's own games;
// current ratings and clubs arrive via the BFF later.
export function OpponentScreen({ route }: RootScreenProps<'Opponent'>) {
  const navigation = useNavigation();
  const showToast = useToast();
  const { state: authState } = useAuth();
  const { state, reload } = useOpponentData(route.params.playerId);
  const [isRenaming, setIsRenaming] = useState(false);
  const [isLinking, setIsLinking] = useState(false);

  if (state.status !== 'ready' || !state.data.player) {
    return (
      <Screen header={<ScreenHeader />}>
        {state.status === 'loading' && <LoadingState variant="profile" />}
        {state.status === 'error' && (
          <ErrorState title="Couldn’t load this player" state={state} onRetry={reload}/>
        )}
        {state.status === 'ready' && <EmptyState title="Player not found" message="We couldn’t find this player." />}
      </Screen>
    );
  }

  const { record, games } = state.data;
  const userId = authState.status === 'signedIn' ? authState.user.id : null;
  // An app user is named by their profile (via the games against them), not
  // by this player row, so they can't be renamed here.
  const userGame = games.find((game) => game.opponentUsername);
  const username = userGame?.opponentUsername ?? null;
  const player = userGame ? { ...state.data.player, name: userGame.opponent.name } : state.data.player;
  const canRename = !username && isManualPlayer(player) && player.createdBy === userId;
  const lastGame = games[0];
  const lastRecordedRating =
    lastGame?.opponentRating != null ? `${lastGame.opponentRating}${lastGame.ratingSystem ? ` ${lastGame.ratingSystem}` : ''}` : null;
  const tendencies = getOpponentTendencies(games);
  const firstName = getFirstName(player.name);

  const header = (
    <ScreenHeader
      actions={canRename ? <ToggleButton label="Rename" isActive={false} role="button" onPress={() => setIsRenaming(true)} style={{ marginRight: 6 }} /> : null}
    />
  );

  return (
    <Screen header={header}>
      <OpponentHeader player={player} username={username} lastRecordedRating={lastRecordedRating} enteredByYou={player.createdBy === userId} />
      {canRename && games.length > 0 && <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 16 }}>
        <Button label="Link to an OTB account" variant="secondary" onPress={() => setIsLinking(true)} />
      </View>}
      <HeadToHead record={record} />

      {games.length > 0 ? (
        <>
          <View style={{ marginTop: 22 }}>
            <SectionHeader title="Your games" inset style={{ paddingBottom: 8 }} />
            {games.map((game) => (
              <GameRow key={game.id} game={game} onPress={() => navigation.navigate('GameDetails', { gameId: game.id })} />
            ))}
          </View>
          {tendencies.length > 0 && <OpponentTendencies tendencies={tendencies} />}
        </>
      ) : (
        <NoGamesTogether firstName={firstName} />
      )}

      <View style={{ paddingHorizontal: layout.screenGutter, paddingTop: 26 }}>
        <Button label={`Prepare for ${firstName}`} onPress={() => showToast('Preparation notes are next on the roadmap')} />
      </View>

      {canRename && (
        <RenamePlayerSheet
          visible={isRenaming}
          player={player}
          onClose={() => setIsRenaming(false)}
          onRenamed={() => {
            setIsRenaming(false);
            reload();
          }}
        />
      )}
      {canRename && games.length > 0 && <LinkPlayerAccountSheet visible={isLinking} player={player} gameCount={games.length}
        onClose={() => setIsLinking(false)} onLinked={() => { setIsLinking(false); void reload(); showToast('Opponent linked to their OTB account'); }} />}
    </Screen>
  );
}
