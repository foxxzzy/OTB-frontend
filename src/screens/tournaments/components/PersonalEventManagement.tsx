import {useRef,useState} from 'react';
import {View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {DividedSection} from '@/components/layout/DividedSection';
import {BackButton} from '@/components/layout/BackButton';
import {BottomSheet} from '@/components/ui/BottomSheet';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {deletePersonalEvent} from '@/features/tournaments/personalEventRepository';
import type {Tournament} from '@/features/tournaments/tournamentTypes';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
export function PersonalEventManagement({event}:{event:Tournament}){
 const navigation=useNavigation();const [confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');const pending=useRef(false);
 if(!event.personal || !event.canManage)return null;
 return <DividedSection><View style={{gap:12}}>
  <Button label="Edit your event" variant="secondary" onPress={()=>navigation.navigate('PersonalEventEdit',{eventId:event.id})}/>
  <Button label="Delete your event" variant="link" onPress={()=>setConfirm(true)}/>
  {confirm && <BottomSheet visible title="Delete your event?" onClose={()=>{if(!busy)setConfirm(false);}} headerLeading={<BackButton onPress={()=>{if(!busy)setConfirm(false);}}/>}>
   <View style={{gap:14,paddingTop:12}}><Text>This removes your private event and releases its place in your schedule. Recorded games and their moves are kept.</Text>
   {!!error && <Text tone="loss" accessibilityRole="alert">{error}</Text>}
   <Button multiline label={busy?'Deleting…':'Delete event'} variant="destructive" disabled={busy} onPress={async()=>{
    if(pending.current)return;pending.current=true;setBusy(true);try{await deletePersonalEvent(event.id);if(navigation.canGoBack())navigation.goBack();else navigation.navigate('PersonalEvents');}catch(e){setError(getErrorMessage(e,'Couldn’t delete your event.'));}finally{pending.current=false;setBusy(false);}
   }}/></View>
  </BottomSheet>}
 </View></DividedSection>;
}
