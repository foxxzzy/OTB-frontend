import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {getFixture,listFixtures} from '@/features/club/fixtureRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {layout} from '@/styles';
import {FixtureEditor} from './components/FixtureEditor';

export function FixtureEditScreen({route,navigation}:RootScreenProps<'FixtureEdit'>) {
  const {clubId,fixtureId,teamId}=route.params;
  const {mode}=useWorkspace();const captainOnly=mode==='user';
  const [dirty,setDirty]=useState(false),[busy,setBusy]=useState(false);
  const leave=useUnsavedChanges(dirty,busy);
  const load=useCallback(async(signal?:AbortSignal)=>{
    const [list,detail]=await Promise.all([listFixtures(clubId,signal),fixtureId?getFixture(fixtureId,signal):Promise.resolve(null)]);
    return {list,detail};
  },[clubId,fixtureId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load fixture details.');
  const data=state.status==='ready'?state.data:null;
  const teams=data?.list.teams.filter(t=>captainOnly?t.canCaptain:t.canManage) ?? [];
  const permitted=data && (data.detail ? data.detail.fixture.club_id===clubId && teams.some(t=>t.id===data.detail!.fixture.team_id) : teams.length>0);
  return <Screen header={<ScreenHeader/>}>
    <View style={{padding:layout.screenGutter,gap:18}}>
      {data?.list.clubName && <Text variant="sectionLabel" tone="accent">{data.list.clubName}</Text>}
      <Text variant="screenTitle">{fixtureId?'Edit fixture':'Create fixture'}</Text>
      {state.status==='loading' && <LoadingState inset={false} variant="form"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load fixture" state={state} onRetry={reload}/>}
      {data && !permitted && <EmptyState title="Team permission required" message="Only this team’s captain or a club administrator can manage the fixture."/>}
      {data && permitted && <FixtureEditor clubId={clubId} teams={teams} captainOnly={captainOnly} fixtures={data.list.fixtures} fixture={data.detail?.fixture} initialTeamId={teamId}
        onDirtyChange={setDirty} onBusyChange={setBusy} onClose={()=>navigation.goBack()}
        onSaved={id=>leave(()=>{if(fixtureId)navigation.goBack();else navigation.replace('Fixture',{fixtureId:id,manage:true});})}
        onDeleted={()=>leave(()=>{if(navigation.getState().index>=2)navigation.pop(2);else navigation.replace('ClubFixtures',{clubId});})}/>
      }
    </View>
  </Screen>;
}
