import {useRef,useState} from 'react';
import {View} from 'react-native';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {BackButton} from '@/components/layout/BackButton';
import {previewClubOccurrence,skipClubOccurrence,type OccurrencePreview} from '@/features/club/clubRepository';
import {getErrorMessage} from '@/lib/supabase/dataErrors';

/** The server rechecks this attendee count under the same lock used by RSVPs. */
export function OccurrenceSkipAction({seriesId,date,skipped=false,onSaved}:{seriesId:string;date:string;skipped?:boolean;onSaved:()=>void}) {
 const [preview,setPreview]=useState<OccurrencePreview|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef(false);
 return <>
  <Button label={busy?'Checking…':skipped?'Restore this date':'Skip this date'} variant="secondary" disabled={busy} onPress={async()=>{
   if(pending.current)return;pending.current=true;setBusy(true);setError('');
   try{setPreview(await previewClubOccurrence(seriesId,date));}catch(e){setError(getErrorMessage(e,'Couldn’t check this date.'));}
   finally{pending.current=false;setBusy(false);}
  }}/>
  {!!error && !preview && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
  {preview && <BottomSheet visible title={preview.skipped?'Restore this date?':'Skip this date?'} onClose={()=>{if(!busy)setPreview(null);}} headerLeading={<BackButton onPress={()=>{if(!busy)setPreview(null);}}/>}>
   <View style={{gap:16,paddingTop:12}}>
    <Text>{preview.skipped?'This date will return to the schedule unless the series is paused or ended. Previous attendance will stay cleared. Members must confirm again.':`${preview.goingCount} confirmed attendee${preview.goingCount===1?'':'s'} will be affected. This date will disappear from Upcoming and attendance commitments will be released. Other dates stay unchanged.`}</Text>
    {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
    <Button label={busy?'Updating…':preview.skipped?'Restore this date':'Confirm skip'} variant={preview.skipped?'primary':'destructive'} disabled={busy} onPress={async()=>{
      if(pending.current)return;pending.current=true;setBusy(true);setError('');
      try{await skipClubOccurrence(seriesId,preview.originalLocal,!preview.skipped,preview.goingCount);setPreview(null);onSaved();}
      catch(e){setError(getErrorMessage(e,'Couldn’t update this date.'));try{setPreview(await previewClubOccurrence(seriesId,date));}catch{/* Keep the existing preview and error. */}}
      finally{pending.current=false;setBusy(false);}
    }}/>
    <Button label="Keep as it is" variant="secondary" disabled={busy} onPress={()=>setPreview(null)}/>
   </View>
  </BottomSheet>}
 </>;
}
