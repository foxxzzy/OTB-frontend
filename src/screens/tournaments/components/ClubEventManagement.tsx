import {useRef,useState} from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {DividedSection} from '@/components/layout/DividedSection';
import {BackButton} from '@/components/layout/BackButton';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {useWorkspace} from '@/features/club/WorkspaceProvider';
import {deleteClubEvent,cancelClubEvent,restoreClubEvent} from '@/features/club/clubRepository';
import type {Tournament} from '@/features/tournaments/tournamentTypes';
import {OccurrenceSkipAction} from '@/screens/club/components/OccurrenceSkipAction';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
export function ClubEventManagement({tournament,onSaved}:{tournament:Tournament;onSaved:()=>void}) {
  const {mode}=useWorkspace();const navigation=useNavigation();const toast=useToast();
  const [panel,setPanel]=useState<'cancel'|'restore'|'delete'|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const pending=useRef(false);
  if(mode!=='club' || !tournament.clubId || !tournament.canManage)return null;
  const clubId=tournament.clubId;
  return <>
    <DividedSection><View style={{gap:12}}>
      {tournament.seriesId && tournament.occurrenceLocal && Date.parse(tournament.startsAt)>Date.now() && <OccurrenceSkipAction seriesId={tournament.seriesId} date={tournament.occurrenceLocal.slice(0,10)} skipped={tournament.skipped} onSaved={onSaved}/>}
      {tournament.seriesId && <Button label="Manage recurring series" variant="secondary" onPress={()=>navigation.navigate('ClubEventSeries',{seriesId:tournament.seriesId!})}/>}
      {!tournament.skipped && !tournament.seriesSuspended && (tournament.cancelled ? <Button label="Restore event" onPress={()=>{setError('');setPanel('restore');}}/> : <Button label="Cancel event" variant="secondary" onPress={()=>{setError('');setPanel('cancel');}}/>)}
      <Button label={tournament.seriesId?"Edit this date":"Edit event"} variant="secondary" onPress={()=>navigation.navigate('ClubEventEdit',{clubId,eventId:tournament.id})}/>
      {!tournament.seriesId && <Button label="Delete event" variant="link" onPress={()=>{setError('');setPanel('delete');}}/>}
    </View></DividedSection>
    {panel && <BottomSheet visible title={panel==='delete'?'Delete this event?':panel==='cancel'?'Cancel this event?':'Restore this event?'} headerLeading={<BackButton onPress={()=>{if(!busy)setPanel(null);}}/>} onClose={()=>{if(!busy)setPanel(null);}}>
      <View style={{gap:16,paddingTop:12}}>
        <Text>{panel==='delete'?`Delete ${tournament.name}? This removes the event, RSVPs and saved-event entries. Recorded games are kept.`:panel==='cancel'?'The event will disappear from upcoming lists. Its details and replies will be kept.':'Restore the same event. Previous attendance stays cleared and members must reconfirm. It will appear in upcoming lists if its date is still in the future.'}</Text>
        {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
        <Button multiline label={busy?'Updating…':panel==='delete'?'Delete event permanently':panel==='cancel'?'Confirm cancellation':'Confirm restoration'} variant={panel==='restore'?'primary':'destructive'} disabled={busy} onPress={async()=>{
          if(pending.current)return;pending.current=true;setBusy(true);setError('');
          try{
            if(panel==='delete'){
              await deleteClubEvent(clubId,tournament.id);setPanel(null);toast('Event deleted');
              if(navigation.canGoBack())navigation.goBack();else navigation.navigate('ClubEvents',{clubId});
            }else{
              await (panel==='cancel'?cancelClubEvent(clubId,tournament.id):restoreClubEvent(clubId,tournament.id));
              setPanel(null);onSaved();toast(panel==='cancel'?'Event cancelled':'Event restored');
            }
          }catch(failure){setError(getErrorMessage(failure,'Couldn’t update the event.'));}
          finally{pending.current=false;setBusy(false);}
        }}/>
        <Button label={panel==='delete'?'Keep event':'Back'} variant="secondary" disabled={busy} onPress={()=>setPanel(null)}/>
      </View>
    </BottomSheet>}
  </>;
}
