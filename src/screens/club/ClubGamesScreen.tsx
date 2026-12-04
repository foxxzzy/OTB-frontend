import {sharedGameTitle} from '@/features/sharing/presentation';
import {ErrorState} from '@/components/ui/RequestFeedback';
import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { View } from 'react-native';
import type { RootScreenProps } from '@/app/navigation/routes';
import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { NavigationRow } from '@/components/ui/NavigationRow';
import { Text } from '@/components/ui/Text';
import { listClubShares } from '@/features/club/clubRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { layout } from '@/styles';

export function ClubGamesScreen({ route }: RootScreenProps<'ClubGames'>) {
  const navigation = useNavigation();
  const [pages, setPages] = useState(1);
  const load = useCallback(async(signal?:AbortSignal)=>{const result=await Promise.all(Array.from({length:pages},(_,page)=>listClubShares(route.params.clubId,page,signal)));return {items:result.flatMap(p=>p.items),hasMore:result.at(-1)?.hasMore??false};},[pages,route.params.clubId]);
  const { state, reload } = useFocusedData(load, 'Couldn’t load club games.',30_000);
  return <Screen header={<ScreenHeader backLabel="Club" />}>
    <Text variant="pageTitle" style={{ paddingHorizontal: layout.screenGutter }}>Shared club games</Text>
    {(state.status === 'loading'||state.status==='ready'&&state.refreshing) && <LoadingState variant="games" />}
    {(state.status === 'error'||state.status==='ready'&&state.refreshError) && <ErrorState title="Couldn’t load games" state={state} onRetry={reload}/>}
    {state.status === 'ready'&&!state.refreshing&&!state.refreshError && <>
      {!state.data.items.length && <EmptyState title="No shared games yet" message="Open a saved game and choose Share to publish selected moves with this club." />}
      {state.data.items.map(game => <NavigationRow key={game.shareId} label={sharedGameTitle(game)} detail={`${game.result} · Moves ${Math.ceil(game.startPly/2)}–${Math.ceil(game.endPly/2)}`}
        onPress={() => navigation.navigate('SharedGame', { clubId: route.params.clubId, shareId: game.shareId })} />)}
      {state.data.hasMore && <View style={{ padding: layout.screenGutter }}><Button label="Load more" onPress={() => setPages(current => current + 1)} /></View>}
    </>}
  </Screen>;
}
