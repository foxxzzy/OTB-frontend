import {ErrorState} from '@/components/ui/RequestFeedback';
import {useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {Button} from '@/components/ui/Button';
import {LoadingState} from '@/components/ui/LoadingState';
import {EmptyState} from '@/components/ui/EmptyState';
import {TournamentListItem} from '@/features/tournaments/components/TournamentListItem';
import {listPersonalEvents} from '@/features/tournaments/personalEventRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {layout} from '@/styles';
import {isUpcomingTournament} from '@/features/tournaments/filterTournaments';
import {useCurrentTime} from '@/hooks/useCurrentTime';
export function PersonalEventsScreen({navigation}:RootScreenProps<'PersonalEvents'>){
 const now=new Date(useCurrentTime());
 const {state,reload}=useFocusedData(listPersonalEvents,'Couldn’t load your events.',30_000);const [history,setHistory]=useState(false);
 const rows=state.status==='ready'?state.data:[];const upcoming=rows.filter(e=>!e.cancelled && isUpcomingTournament(e,now));const past=rows.filter(e=>e.cancelled || !isUpcomingTournament(e,now)).reverse();
 return <Screen header={<ScreenHeader/>} onRefresh={()=>{void reload();}}>
  <View style={{padding:layout.screenGutter,gap:12}}><Text variant="screenTitle">My events</Text><Text tone="secondary">Your private events, wherever you play. No club account needed.</Text>
    <Button label="Add event" onPress={()=>navigation.navigate('PersonalEventEdit')}/>
    {state.status==='error' && <ErrorState title="Couldn’t load events" state={state} onRetry={reload}/>}
    {state.status==='ready' && !upcoming.length && <EmptyState title="No personal events coming up" message="Add a club night, tournament or another event you want to track."/>}
  </View>
  {state.status==='loading' && <LoadingState variant="events" itemGap={22}/>}
  {[...upcoming,...(history?past:[])].map(e=><View key={e.id} style={{marginBottom:12}}><TournamentListItem tournament={e} badges={['Private to you']} onPress={()=>navigation.navigate('Tournament',{tournamentId:e.id})}/></View>)}
  {!!past.length && <View style={{padding:layout.screenGutter}}><Button label={history?'Hide past events':'Show past events'} variant="link" onPress={()=>setHistory(!history)}/></View>}
 </Screen>;
}
