import {ErrorState} from '@/components/ui/RequestFeedback';
import {useState} from 'react';
import {Pressable,ScrollView,View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {BackButton} from '@/components/layout/BackButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {NavigationRow} from '@/components/ui/NavigationRow';
import {Text} from '@/components/ui/Text';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {listCaptainResponsibilities} from '@/features/club/fixtureRepository';
import {groupManagementFixtures} from './components/fixtureManagementSummary';
import {useCurrentTime} from '@/hooks/useCurrentTime';
import {useFocusedData} from '@/hooks/useFocusedData';
import {layout} from '@/styles';
import {CaptainFixtureCard} from './components/CaptainFixtureCard';

export function CaptainScreen({navigation}:RootScreenProps<'Captain'>) {
  const now=useCurrentTime();
  const {state,reload}=useFocusedData(listCaptainResponsibilities,'Couldn’t load your teams.',20_000);
  const [switching,setSwitching]=useState(false),[history,setHistory]=useState(false);
  const data=state.status==='ready'?state.data:null;
  const team=data?.teams[0];
  const fixtures=[...new Map((data?.fixtures.filter(f=>data.teams.some(t=>t.id===f.team_id) && f.status!=='cancelled') ?? []).map(f=>[f.id,f])).values()];
  const groups=groupManagementFixtures(fixtures,now);
  const upcoming=[...groups.upcoming,...groups.drafts].sort((a,b)=>Date.parse(a.starts_at ?? a.fixture_date)-Date.parse(b.starts_at ?? b.fixture_date));
  const past=groups.past;
  const create=()=>{if(data && data.teams.length>1)setSwitching(true);else if(team)navigation.navigate('FixtureEdit',{clubId:team.club_id,teamId:team.id});};
  return <Screen header={<ScreenHeader/>} onRefresh={()=>{void reload();}}>
    <View style={{padding:layout.screenGutter,gap:16}}>
      {state.status==='loading' && <LoadingState inset={false} variant="captainDashboard"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load your teams" state={state} onRetry={reload}/>}
      {data && !team && <EmptyState title="No captain responsibilities" message="Your club administrator can appoint a team captain."/>}
      {team && <>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:12}}>
          <Text variant="screenTitle">Your fixtures</Text>
          <Button label="Create fixture" size="small" multiline onPress={create}/>
        </View>
        {!upcoming.length && <EmptyState title="No upcoming fixtures" message="When you’re ready, create a fixture to start organising your team." action={{label:'Create fixture',onPress:create}}/>}
        {upcoming.map(f=><CaptainFixtureCard key={f.id} fixture={f}/>)}
        {!!past.length && <Button label={history?'Hide past fixtures':'Show past fixtures'} variant="link" style={{alignSelf:'flex-start'}} onPress={()=>setHistory(!history)}/>}
        {history && past.map(f=><CaptainFixtureCard key={f.id} fixture={f}/>)}
      </>}
    </View>
    {switching && data && <BottomSheet visible title="Choose your team" headerLeading={<BackButton onPress={()=>setSwitching(false)}/>} onClose={()=>setSwitching(false)}>
      <ScrollView style={{flexShrink:1}}>{data.teams.map(t=><NavigationRow key={t.id} label={t.name} detail={t.clubName}
        onPress={()=>{setSwitching(false);navigation.navigate('FixtureEdit',{clubId:t.club_id,teamId:t.id});}}/>)}</ScrollView>
    </BottomSheet>}
  </Screen>;
}
