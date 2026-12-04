import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useState } from 'react';
import * as Linking from 'expo-linking';
import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { StickyFooter } from '@/components/layout/StickyFooter';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { useToast } from '@/components/ui/toast/ToastProvider';
import { getTournament } from '@/features/tournaments/tournamentRepository';
import { chessResultsEmbedUrl } from '@/features/tournaments/chessResults';
import { useFocusedData } from '@/hooks/useFocusedData';
import { OfficialTournamentView } from './components/OfficialTournamentView';

export function TournamentResultsScreen({ route }: RootScreenProps<'TournamentResults'>) {
  const showToast = useToast();
  const [version, setVersion] = useState(0);
  const load = useCallback(async (signal?:AbortSignal) => {
    // Resolve through the existing API so members-only event access is checked.
    const tournament = await getTournament(route.params.tournamentId,signal);
    return tournament?.chessResultsUrl ? { tournament, url: chessResultsEmbedUrl(tournament.chessResultsUrl) } : null;
  }, [route.params.tournamentId]);
  const { state, reload } = useFocusedData(load, 'Couldn’t load tournament results.');
  const result = state.status === 'ready' ? state.data : null;
  return <Screen mode="fixed" width="wide" bottomSpacing={0}
    header={<ScreenHeader backLabel="Event" title={<Text variant="bodyStrong">Chess-Results</Text>} />}
    footer={result ? <StickyFooter>
      <Button label="Reload" variant="link" onPress={() => setVersion(current => current + 1)} />
      <Button label="Open in browser" variant="secondary" onPress={async () => {
        try { await Linking.openURL(result.tournament.chessResultsUrl!); }
        catch { showToast('Couldn’t open Chess-Results.'); }
      }} />
    </StickyFooter> : undefined}>
    {state.status === 'loading' && <LoadingState variant="detail" />}
    {state.status === 'error' && <ErrorState title="Couldn’t load results" state={state} onRetry={reload}/>}
    {state.status === 'ready' && !result && <EmptyState title="No tournament linked" message="A club admin can add the Chess-Results link in the event’s details." />}
    {result && <OfficialTournamentView key={`${result.url}:${version}`} url={result.url} />}
  </Screen>;
}
