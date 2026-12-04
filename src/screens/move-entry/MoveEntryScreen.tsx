import {ErrorState} from '@/components/ui/RequestFeedback';
import { useNavigation } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { getMyGame, setGameMoves } from '@/features/games/gameRepository';
import type { Game } from '@/features/games/gameTypes';
import type { MoveEntryMode } from '@/features/games/moveEntry/MoveEntryModeSheet';
import { MoveEntryPanel } from '@/features/games/moveEntry/MoveEntryPanel';
import { useFocusedData } from '@/hooks/useFocusedData';
import { getErrorMessage } from '@/lib/supabase/dataErrors';

// Entering (or correcting) the moves of a game that already exists. Saving
// replaces the game's moves and recomputes its opening (finalMoves.ts).
export function MoveEntryScreen({ route }: RootScreenProps<'MoveEntry'>) {
  const { gameId, mode } = route.params;
  const load = useCallback((signal?:AbortSignal) => getMyGame(gameId,signal), [gameId]);
  const { state, reload } = useFocusedData(load, 'We couldn’t load this game.');

  if (state.status === 'ready' && state.data) return <EditMoves game={state.data} mode={mode ?? 'board'} />;

  return (
    <Screen header={<ScreenHeader backLabel="Cancel" backVariant="plain" />}>
      {state.status === 'loading' && <LoadingState variant="board" />}
      {state.status === 'error' && (
        <ErrorState title="Couldn’t load this game" state={state} onRetry={reload}/>
      )}
      {state.status === 'ready' && <EmptyState title="Game not found" message="This game may have been deleted." />}
    </Screen>
  );
}

function EditMoves({ game, mode }: { game: Game; mode: MoveEntryMode }) {
  const navigation = useNavigation();
  const showToast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (moves: string[]) => {
    setIsSaving(true);
    setError(null);
    try {
      await setGameMoves(game.id, moves);
      navigation.goBack();
      showToast('Moves saved');
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'We couldn’t save these moves.'));
      setIsSaving(false);
    }
  };

  return (
    <MoveEntryPanel
      header={<ScreenHeader backLabel="Cancel" backVariant="plain" />}
      title={game.moves.length > 0 ? 'Edit the moves' : 'Enter the moves'}
      initialMoves={game.moves}
      initialMode={mode}
      orientation={game.colour}
      result={game.result}
      saveLabel="Save moves"
      isSaving={isSaving}
      error={error}
      onSave={save}
    />
  );
}
