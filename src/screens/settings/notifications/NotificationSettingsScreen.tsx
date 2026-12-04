import {useEffect,useRef,useState} from 'react';
import {Linking,View,Platform} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {SwitchRow} from '@/components/ui/SwitchRow';
import {Button} from '@/components/ui/Button';
import {Text} from '@/components/ui/Text';
import {LoadingState} from '@/components/ui/LoadingState';
import {ErrorState} from '@/components/ui/RequestFeedback';
import {useToast} from '@/components/ui/toast/ToastProvider';
import {useFocusedData} from '@/hooks/useFocusedData';
import {getNotificationPreferences,saveNotificationPreferences} from '@/features/notifications/notificationRepository';
import type {NotificationPreferences} from '@/features/notifications/types';
import {deactivateThisDevice,pushPermission,registerThisDevice,type PermissionState} from '@/features/notifications/pushRegistration';
import {getErrorMessage} from '@/lib/supabase/dataErrors';
import {layout} from '@/styles';
import {SettingsGroup} from '../components/SettingsGroup';
import {SettingsPage} from '../components/SettingsPage';
export function NotificationSettingsScreen(){
 const navigation=useNavigation();const toast=useToast();const {state,reload}=useFocusedData(getNotificationPreferences,'Couldn’t load notification settings.');
 const [permission,setPermission]=useState<PermissionState|'unknown'>('unknown');const [busy,setBusy]=useState(false);const [registrationError,setRegistrationError]=useState('');const [errorAction,setErrorAction]=useState<'setup'|'reload'|'permission'>('permission');
 const pending=useRef(false);const mounted=useRef(true);
 useEffect(()=>{mounted.current=true;void pushPermission().then(value=>{if(mounted.current)setPermission(value);},()=>{if(mounted.current){setErrorAction('permission');setRegistrationError('Couldn’t check device permission.');}});return()=>{mounted.current=false;};},[]);
 const update=async(values:Partial<NotificationPreferences>)=>{
  if(pending.current)return;pending.current=true;setBusy(true);setRegistrationError('');setErrorAction(values.push_enabled===true?'setup':'reload');
  try{
   if(values.push_enabled===true&&Platform.OS!=='web'){const result=await registerThisDevice(true);if(mounted.current)setPermission(result);
    if(result!=='granted'){if(mounted.current)setRegistrationError(result==='unsupported'?'Push notifications aren’t available in this build. Your inbox still works.':'Notifications aren’t allowed on this device. You can enable them in system settings.');return;}}
   await saveNotificationPreferences(values);
   if(values.push_enabled===false)await deactivateThisDevice().catch(()=>{});
   await reload();
  }catch(error){const message=getErrorMessage(error,'Couldn’t update notifications.');if(mounted.current)setRegistrationError(message);}
  finally{pending.current=false;if(mounted.current)setBusy(false);}
 };
 return <SettingsPage title="Notifications" intro="Fixture requests and reminders, with a permanent inbox in OTB.">
  <View style={{paddingHorizontal:layout.screenGutter,marginTop:16}}><Button label="Open notification inbox" variant="secondary" onPress={()=>navigation.navigate('Notifications')}/></View>
  {state.status==='loading'&&<LoadingState variant="form" count={3} style={{marginTop:20}}/>}
  {state.status==='error'&&<ErrorState state={state} onRetry={reload}/>}
  {state.status==='ready'&&<SettingsGroup note="Push preferences never hide messages from your in-app inbox.">
   <SwitchRow label="Push notifications" description={Platform.OS==='web'?'Applies to your registered iOS and Android devices':permission==='denied'?'Blocked in device settings':permission==='granted'?'Allowed on this device':'Enable to choose permission on this device'} value={state.data.push_enabled} disabled={busy} onValueChange={value=>void update({push_enabled:value})}/>
   <SwitchRow label="Fixture requests and confirmations" description="Availability, selection, changes and withdrawals" value={state.data.requests_enabled} disabled={busy||!state.data.push_enabled} onValueChange={value=>void update({requests_enabled:value})}/>
   <SwitchRow label="Match reminders" description="About two hours before a confirmed fixture" value={state.data.reminders_enabled} disabled={busy||!state.data.push_enabled} onValueChange={value=>void update({reminders_enabled:value})}/>
   {state.data.push_enabled&&permission!=='granted'&&Platform.OS!=='web'&&<View style={{padding:layout.screenGutter,gap:8}}><Text variant="caption" tone="muted">Your preference is saved, but this device is not ready for push.</Text><Button label="Set up this device" variant="link" disabled={busy} onPress={()=>void update({push_enabled:true})}/></View>}
  </SettingsGroup>}
  {!!registrationError&&<View style={{padding:layout.screenGutter,gap:10}}><Text variant="caption" tone="warning" accessibilityRole="alert">{registrationError}</Text><Button label={errorAction==='setup'?'Retry setup':errorAction==='reload'?'Reload settings':'Check device permission'} variant="link" disabled={busy} onPress={()=>{if(errorAction==='setup')void update({push_enabled:true});else if(errorAction==='reload')void reload();else void pushPermission().then(value=>{if(mounted.current){setPermission(value);setRegistrationError('');}},()=>{});}}/></View>}
  {(permission==='denied'||permission==='undetermined')&&<View style={{paddingHorizontal:layout.screenGutter,marginTop:12}}><Button label="Open device settings" variant="link" onPress={()=>void Linking.openSettings().catch(()=>toast('Couldn’t open device settings.'))}/></View>}
 </SettingsPage>;
}
