import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {EmptyState} from '@/components/ui/EmptyState';
import {LoadingState} from '@/components/ui/LoadingState';
import {getClub,saveClubEvent} from '@/features/club/clubRepository';
import {canManageClub} from '@/features/club/workspaceState';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {tournamentToClubEvent} from '@/features/club/clubEventForm';
import {getTournament} from '@/features/tournaments/tournamentRepository';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {layout} from '@/styles';
import {ClubEventEditor} from './components/ClubEventEditor';
export function ClubEventEditScreen({route,navigation}:RootScreenProps<'ClubEventEdit'>) {
  const {clubId,eventId}=route.params;const {mode}=useWorkspace();
  const [dirty,setDirty]=useState(false),[busy,setBusy]=useState(false);const leave=useUnsavedChanges(dirty,busy);
  const load=useCallback(async(signal?:AbortSignal)=>{
    const [overview,event]=await Promise.all([getClub(clubId,signal),eventId?getTournament(eventId,signal):Promise.resolve(null)]);
    return {overview,event};
  },[clubId,eventId]);
  const {state,reload}=useFocusedData(load,'Couldn’t load event details.');
  const data=state.status==='ready'?state.data:null;
  const allowed=mode==='club' && !!data && canManageClub(data.overview.club) && (!eventId || !!data.event && data.event.clubId===clubId && data.event.canManage);
  return <Screen header={<ScreenHeader/>}>
    <View style={{padding:layout.screenGutter,gap:18}}>
      {data && <Text variant="sectionLabel" tone="accent">{data.overview.club.name}</Text>}
      <Text variant="screenTitle">{eventId?'Edit event':'Post event'}</Text>
      {state.status==='loading' && <LoadingState inset={false} variant="form"/>}
      {state.status==='error' && <ErrorState title="Couldn’t load event" state={state} onRetry={reload}/>}
      {data && !allowed && <EmptyState title="Event unavailable" message="Only a club administrator can create or edit this event."/>}
      {data && allowed && <ClubEventEditor event={data.event?tournamentToClubEvent(data.event):null} onDirtyChange={setDirty} onBusyChange={setBusy}
        onCancel={()=>navigation.goBack()} onSave={async input=>{
          const id=await saveClubEvent(clubId,input,eventId);
          leave(()=>{if(eventId)navigation.goBack();else navigation.replace('Tournament',{tournamentId:id});});
        }}/>}
    </View>
  </Screen>;
}
