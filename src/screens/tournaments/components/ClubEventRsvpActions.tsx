import {ErrorState} from '@/components/ui/RequestFeedback';
import {LoadingState} from '@/components/ui/LoadingState';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ScrollView,View} from 'react-native';
import {setMyPlan} from '@/features/tournaments/tournamentRepository';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {ToggleButton} from '@/components/ui/ToggleButton';
import {Text} from '@/components/ui/Text';
import {setClubRsvp} from '@/features/club/clubRepository';
import {getSchedulingContext,switchCommitment,type SchedulingContext} from '@/features/club/schedulingRepository';
import type {Tournament} from '@/features/tournaments/tournamentTypes';
import type {ClubRsvp} from '@/features/club/clubApiTypes';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

export function ClubEventRsvpActions({tournament,rsvp,onChanged,onRefresh}:{tournament:Tournament;rsvp:ClubRsvp|null;onChanged:(next:ClubRsvp|null)=>void;onRefresh:()=>void}) {
 const load=useCallback((signal?:AbortSignal)=>getSchedulingContext('event',tournament.id,signal),[tournament.id]);
 const {state,reload}=useFocusedData(load,'Couldn’t check your plans.',20_000);
 const [review,setReview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef(false),snapshot=useRef<SchedulingContext|null>(null);
 const context=state.status==='ready'?state.data:null;
 const checked=snapshot.current ?? context;
 const ownPlan=!tournament.clubId;
 const hasConflict=!!context?.conflicts.length && rsvp!=='going';
 useEffect(()=>{if(context && !context.conflicts.length){setReview(false);snapshot.current=null;}},[context?.conflicts.length]);
 const reply=async(response:ClubRsvp|null,switching=false)=>{
  if(pending.current || state.status!=='ready' || state.refreshError)return;pending.current=true;setBusy(true);setError('');
  try {
   if(switching && checked)await switchCommitment('event',tournament.id,checked,true);
   else if(ownPlan)await setMyPlan(tournament.id,{saved:true,going:response==='going'},tournament.attendanceVersion ?? 1);
   else await setClubRsvp(tournament.id,response,tournament.attendanceVersion ?? 1);
   onChanged(response);setReview(false);snapshot.current=null;onRefresh();await reload();
  } catch(e) {
   setReview(false);snapshot.current=null;setError(getErrorMessage(e,'Couldn’t update attendance.'));onRefresh();await reload();
  } finally {pending.current=false;setBusy(false);}
 };
 return <View style={{gap:12}}>
  {state.status==='loading' && <LoadingState inset={false} variant="actions" label="Checking your plans" count={1}/>}
  {state.status==='error' && <ErrorState state={state} onRetry={reload}/>}
  {context && (hasConflict ? <Button multiline label="Switch to this event" disabled={busy||!!(state.status==='ready' && state.refreshError)} onPress={()=>{if(!pending.current){snapshot.current=context;setError('');setReview(true);}}}/>
   : <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
    <ToggleButton label="Going" isActive={rsvp==='going'} onPress={()=>{if(!busy && !(state.status==='ready' && state.refreshError))void reply(rsvp==='going'?null:'going');}}/>
    {!ownPlan && <ToggleButton label="Maybe" isActive={rsvp==='maybe'} onPress={()=>{if(!busy && !(state.status==='ready' && state.refreshError))void reply(rsvp==='maybe'?null:'maybe');}}/>}
   </View>)}
  {review && checked && <BottomSheet visible title="Switch your plans?" onClose={()=>{if(!pending.current)setReview(false);}}>
   <ScrollView style={{flexShrink:1}} contentContainerStyle={{gap:14,paddingTop:12}}>
    <Text>You were going to {checked.conflicts.map(c=>c.name).join(', ')}. Switch to {tournament.name} instead?</Text>
    {checked.conflicts.some(c=>c.kind==='fixture') && <Text tone="warning">You’ll leave your fixture. Your captain will need to find a replacement.</Text>}
    <Text variant="caption" tone="muted">Bookings and payments are handled separately.</Text>
    {!checked.canSwitch && <Text tone="warning">{checked.reason ?? 'These plans cannot be switched safely. Refresh and try again.'}</Text>}
    <Button label={busy?'Switching…':'Confirm switch'} disabled={busy||!checked.canSwitch||!!(state.status==='ready' && state.refreshError)} onPress={()=>reply('going',true)}/>
    <Button label="Keep existing plans" variant="secondary" disabled={busy} onPress={()=>setReview(false)}/>
   </ScrollView>
  </BottomSheet>}
  {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
 </View>;
}
