import {ErrorState} from '@/components/ui/RequestFeedback';
import {useCallback,useState} from 'react';
import {View} from 'react-native';
import type {RootScreenProps} from '@/app/navigation/routes';
import {Screen} from '@/components/layout/Screen';
import {ScreenHeader} from '@/components/layout/ScreenHeader';
import {Text} from '@/components/ui/Text';
import {SegmentedControl} from '@/components/ui/SegmentedControl';
import {LoadingState} from '@/components/ui/LoadingState';
import {EmptyState} from '@/components/ui/EmptyState';
import {getMyPlan,getTournament} from '@/features/tournaments/tournamentRepository';
import {savePersonalEvent} from '@/features/tournaments/personalEventRepository';
import {tournamentToClubEvent} from '@/features/club/clubEventForm';
import {useFocusedData} from '@/hooks/useFocusedData';
import {useUnsavedChanges} from '@/hooks/useUnsavedChanges';
import {layout} from '@/styles';
import {ClubEventEditor} from '@/screens/club/components/ClubEventEditor';
export function PersonalEventEditScreen({route,navigation}:RootScreenProps<'PersonalEventEdit'>){
 const id=route.params?.eventId;
 const load=useCallback(async(signal?:AbortSignal)=>id?{event:await getTournament(id,signal),plan:await getMyPlan(id,signal)}:{event:null,plan:{saved:true,going:false}},[id]);
 const {state,reload}=useFocusedData(load,'Couldn’t load your event.');
 const [dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[attendance,setAttendance]=useState<'saved'|'going'|null>(null);
 const leave=useUnsavedChanges(dirty,busy);const data=state.status==='ready'?state.data:null;
 const allowed=!id || !!data?.event?.personal && !!data.event.canManage;
 return <Screen header={<ScreenHeader/>}><View style={{padding:layout.screenGutter,gap:16}}>
  <Text variant="screenTitle">{id?'Edit your event':'Add your own event'}</Text>
  <Text tone="secondary">Private to you. Track your plans even when the organiser doesn’t use OTB.</Text>
  {state.status==='loading' && <LoadingState inset={false} variant="form"/>}
  {state.status==='error' && <ErrorState title="Couldn’t load event" state={state} onRetry={reload}/>}
  {data && !allowed && <EmptyState title="Event unavailable" message="You can only edit personal events you created."/>}
  {data && allowed && <>
   <Text variant="sectionLabel">Your plans</Text>
   <SegmentedControl fill value={attendance ?? (data.plan.going?'going':'saved')} options={[{value:'saved',label:'Save for later'},{value:'going',label:'I’m going'}]} onChange={value=>{if(!busy){setAttendance(value);setDirty(true);}}}/>
   <Text variant="caption" tone="muted">Choose Going once you’ve arranged to attend. OTB tracks your plans; it doesn’t book or pay for entry. If you have a clash, save it for later and review your plans.</Text>
   <ClubEventEditor personal event={data.event?tournamentToClubEvent(data.event):null} onDirtyChange={changed=>setDirty(changed || attendance!==null)} onBusyChange={setBusy} onCancel={()=>navigation.goBack()} onSave={async input=>{
     const eventId=await savePersonalEvent(input,(attendance ?? (data.plan.going?'going':'saved'))==='going',id);
     leave(()=>{if(id)navigation.goBack();else navigation.replace('Tournament',{tournamentId:eventId});});
   }}/>
  </>}
 </View></Screen>;
}
