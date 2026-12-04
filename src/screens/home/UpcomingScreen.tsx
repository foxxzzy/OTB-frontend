import {ErrorState} from '@/components/ui/RequestFeedback';
import {useNavigation} from '@react-navigation/native';
import {Button} from '@/components/ui/Button';
import { useState } from 'react';
import {useCurrentTime} from '@/hooks/useCurrentTime';
import { FlatList, View } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingState } from '@/components/ui/LoadingState';
import { Text } from '@/components/ui/Text';
import { listMyFixtures } from '@/features/club/fixtureRepository';
import { listMyClubTournaments, listMyPlannedTournaments, mergeUpcomingTournaments } from '@/features/tournaments/tournamentRepository';
import { useFocusedData } from '@/hooks/useFocusedData';
import { layout } from '@/styles';
import { upcomingItems } from './upcomingItems';
import { UpcomingListItem } from './components/UpcomingListItem';

export function UpcomingScreen() {
  const navigation=useNavigation();
  const fixtures=useFocusedData(listMyFixtures,'Couldn’t load your fixtures.',30_000);
  const clubs=useFocusedData(listMyClubTournaments,'Couldn’t load club events.',30_000);
  const plans=useFocusedData(listMyPlannedTournaments,'Couldn’t load your saved events.',30_000);
  const requests=[fixtures,clubs,plans];
  const reload=()=>Promise.all(requests.map(request=>request.reload()));
  const [refreshing, setRefreshing] = useState(false);
  const now=useCurrentTime();
  const items=upcomingItems(fixtures.state.status==='ready'?fixtures.state.data:[],mergeUpcomingTournaments(clubs.state.status==='ready'?clubs.state.data:[],plans.state.status==='ready'?plans.state.data:[]),now);
  return <Screen mode="fixed" header={<ScreenHeader backLabel="Home" />} bottomSpacing={0}>
    <FlatList data={items} keyExtractor={item => item.key} renderItem={({ item }) => <UpcomingListItem item={item} />}
      ListHeaderComponent={<><View style={{ padding: layout.screenGutter }}><Text variant="screenTitle">Upcoming</Text><Button label="Add event" variant="link" style={{alignSelf:'flex-start'}} onPress={()=>navigation.navigate('PersonalEventEdit')}/></View>{requests.map((request,index)=>request.state.status==='error'?<ErrorState key={index} state={request.state} onRetry={request.reload}/>:null)}</>}
      ListEmptyComponent={requests.some(request=>request.state.status==='loading') ? <LoadingState variant="upcoming" style={{paddingHorizontal:layout.screenGutter}} />
        : requests.every(request=>request.state.status==='ready') ? <EmptyState title="Nothing upcoming" message="Your confirmed fixtures, saved events and club events will appear here." /> : undefined}
      refreshing={refreshing} onRefresh={async () => { setRefreshing(true); try { await reload(); } finally { setRefreshing(false); } }}
      contentContainerStyle={{ paddingBottom: 48 }} />
  </Screen>;
}
