import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState,type ReactNode} from 'react';
import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Button} from '@/components/ui/Button';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {Text} from '@/components/ui/Text';
import {listFixtures} from '@/features/club/fixtureRepository';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {useFocusedData} from '@/hooks/useFocusedData';
import {layout} from '@/styles';
import {FixtureCard} from './components/FixtureCard';
import {groupManagementFixtures} from './components/fixtureManagementSummary';
import {useCurrentTime} from '@/hooks/useCurrentTime';
export function ClubFixturesScreen({route,header}:Pick<RootScreenProps<'ClubFixtures'>,'route'> & {header?:ReactNode}) {
  const now=useCurrentTime();
  const id=route.params.clubId;const navigation=useNavigation();const {mode}=useWorkspace();
  const load=useCallback((signal?:AbortSignal)=>listFixtures(id,signal),[id]);
  const {state,reload}=useFocusedData(load,'Couldn’t load fixtures.',20_000);
  const [showPast,setShowPast]=useState(false);
  const data=state.status==='ready'?state.data:null;
  const managing=mode==='club';
  const canCreate=managing && !!data && (data.isAdmin || data.teams.some(t=>t.canManage));
  const groups=groupManagementFixtures(data?.fixtures ?? [],now);
  const filter=route.params.filter;
  const upcoming=groups.upcoming.filter(f=>!filter || f.canManage && (filter!=='pending' || (f.teamSummary?.awaiting ?? 0)>0));
  const create=()=>{if(data && !data.teams.some(t=>t.canManage))navigation.navigate('Teams',{clubId:id});else navigation.navigate('FixtureEdit',{clubId:id});};
  return <Screen header={header ?? <ScreenHeader/>} onRefresh={()=>{void reload();}}>
    <View style={{padding:layout.screenGutter,gap:16}}>
      <Text variant="screenTitle">Club fixtures</Text>
      {canCreate && <Button label="Create fixture" onPress={create}/>}
      {managing && data?.isAdmin && <Button label="Manage teams and captains" variant="secondary" multiline onPress={()=>navigation.navigate('Teams',{clubId:id})}/>}
      {state.status==='loading' && <LoadingState inset={false} variant={managing?'captainFixtures':'fixtures'}/>}
      {state.status==='error' && <ErrorState title="Couldn’t load fixtures" state={state} onRetry={reload}/>}
      {filter && <><Text variant="bodyStrong">{filter==='pending'?'Awaiting player confirmation':'Upcoming fixtures'}</Text><Button label="Show all fixtures" variant="link" onPress={()=>navigation.setParams({filter:undefined})}/></>}
      {data && !data.fixtures.length && <><Text variant="pageTitle">No fixtures scheduled yet</Text><Text tone="secondary">{canCreate?'Create your first fixture to start selecting players and tracking confirmations.':'Your club’s fixtures will appear here once they are scheduled.'}</Text></>}
      {data && <>
        {!filter && managing && groups.drafts.length>0 && <><Text variant="pageTitle">Draft fixtures</Text><Text tone="secondary">Only the team’s captains and club administrators can see drafts.</Text>{groups.drafts.map(f=><FixtureCard key={f.id} fixture={f} management onChanged={reload}/>)}</>}
        <Text variant="pageTitle">Upcoming fixtures</Text>
        {!upcoming.length && <Text tone="muted">{filter==='pending'?'No outstanding confirmation requests.':'No upcoming fixtures.'}</Text>}
        {upcoming.map(f=><FixtureCard key={f.id} fixture={f} management={managing} reply={!managing} onChanged={reload} pendingOnly={filter==='pending'}/>)}
        {!filter && groups.past.length>0 && <><Button label={showPast?'Hide past fixtures':'Show past fixtures'} variant="link" style={{alignSelf:'flex-start'}} onPress={()=>setShowPast(!showPast)}/>
          {showPast && groups.past.map(f=><FixtureCard key={f.id} fixture={f} management={managing} onChanged={reload}/>)}</>}
      </>}
    </View>
  </Screen>;
}
